import { AfterViewInit, ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, OnDestroy, ViewChild, inject } from '@angular/core';
import { Subscription } from 'rxjs';

import { HeartBox, Point, placeHeart, traceStrand } from '../../pages/acces/coeur';
import { Rope } from '../../pages/acces/corde';
import { FilEvent, FilService } from '../../pages/acces/fil.service';

/** Endroit où passe le fil. « at » : position de défilement à laquelle il y arrive. */
interface Stop extends Point {
  at: number;
  isFlat?: boolean;
  /** Rayon de la boucle faite autour d'un numéro. */
  ring?: number;
}

const COMPACT = '(max-width: 860px)';
/** Le fil avance jusqu'à cette hauteur de l'écran. */
const READING_LINE = 0.7;
const HERO_MS = 1900;
const REFUSED_MS = 900;
const COMPLETE_MS = 950;

/**
 * Le fil d'or de l'accueil. Il dessine le cœur autour du couple, descend la page au rythme du défilement
 * en entourant les trois étapes, puis forme un second cœur à mesure que l'inscription se remplit.
 * Les éléments à suivre portent « data-fil ».
 */
@Component({
  selector: 'app-fil-accueil',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './fil-accueil.component.html',
  styleUrl: './fil-accueil.component.css'
})
export class FilAccueilComponent implements AfterViewInit, OnDestroy {
  @ViewChild('thread') private thread!: ElementRef<SVGPathElement>;
  @ViewChild('rope') private ropeLine!: ElementRef<SVGPathElement>;
  @ViewChild('heroStrand') private heroStrand!: ElementRef<SVGPathElement>;
  @ViewChild('heroMirror') private heroMirror!: ElementRef<SVGPathElement>;
  @ViewChild('guide') private guide!: ElementRef<SVGPathElement>;
  @ViewChild('formStrand') private formStrand!: ElementRef<SVGPathElement>;
  @ViewChild('formMirror') private formMirror!: ElementRef<SVGPathElement>;
  @ViewChild('light') private light!: ElementRef<SVGPathElement>;
  @ViewChild('formRope') private formRopeLine!: ElementRef<SVGPathElement>;
  @ViewChild('knot') private knot!: ElementRef<SVGCircleElement>;

  isWaiting = false;
  isRefused = false;
  isComplete = false;

  private readonly zone = inject(NgZone);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  private readonly events: Subscription;
  private resizeObserver?: ResizeObserver;
  private timer?: ReturnType<typeof setTimeout>;

  private frame = 0;
  private lastTime = 0;
  private startTime = 0;
  private hasReducedMotion = false;
  private isCompact = false;
  /** Pour chaque arrêt : le défilement auquel il est atteint, et la longueur de fil qui y mène. */
  private marks: { at: number; length: number }[] = [];
  private drawn = 0;
  private formGoal = 0;
  private formDrawn = 0;
  private held: HTMLElement | null = null;
  private heroEnd: Point = { x: 0, y: 0 };
  private button: Point = { x: 0, y: 0 };
  /** Assez tendu pour passer au-dessus des textes placés sous le bouton. */
  private readonly heroRope = new Rope(1.02);
  private readonly formRope = new Rope();

  constructor() {
    this.events = inject(FilService).events$.subscribe(event => this.react(event));
  }

  ngAfterViewInit(): void {
    // Page préparée par le serveur : rien à mesurer.
    if (typeof window === 'undefined') {
      return;
    }
    this.hasReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.startTime = performance.now();
    this.zone.runOutsideAngular(() => {
      this.resizeObserver = new ResizeObserver(() => this.measure());
      this.resizeObserver.observe(this.host);
      // Les textes montent à l'ouverture : on remesure une fois qu'ils sont en place.
      this.host.parentElement!.addEventListener('animationend', this.measure);
      window.addEventListener('scroll', this.wake, { passive: true });
      window.addEventListener('pointermove', this.followPointer, { passive: true });
    });
    this.measure();
  }

  ngOnDestroy(): void {
    this.events.unsubscribe();
    clearTimeout(this.timer);
    this.resizeObserver?.disconnect();
    if (typeof window !== 'undefined') {
      this.host.parentElement?.removeEventListener('animationend', this.measure);
      cancelAnimationFrame(this.frame);
      window.removeEventListener('scroll', this.wake);
      window.removeEventListener('pointermove', this.followPointer);
    }
  }

  private react(event: FilEvent): void {
    switch (event.type) {
      case 'progress':
        this.formGoal = event.value;
        break;
      case 'hold':
        this.held = event.element;
        break;
      case 'wait':
        this.isWaiting = event.isWaiting;
        break;
      case 'refuse':
        this.isRefused = true;
        this.formRope.pluck(-900);
        this.later(() => (this.isRefused = false), REFUSED_MS);
        break;
      case 'complete':
        this.formGoal = 1;
        this.held = null;
        this.isComplete = true;
        this.later(event.done, this.hasReducedMotion ? 0 : COMPLETE_MS);
        break;
    }
    this.cdr.markForCheck();
    this.wake();
  }

  private later(action: () => void, delay: number): void {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      action();
      this.cdr.markForCheck();
    }, delay);
  }

  // ── Mesures ──────────────────────────────────────────────
  private getBox(element: Element) {
    const origin = this.host.getBoundingClientRect();
    const { left, top, width, height } = element.getBoundingClientRect();
    return { left: left - origin.left, top: top - origin.top, width, height };
  }

  private find(name: string): HTMLElement[] {
    return Array.from(this.host.parentElement!.querySelectorAll<HTMLElement>(`[data-fil='${name}']`));
  }

  private readonly measure = (): void => {
    this.isCompact = window.matchMedia(COMPACT).matches;
    const photo = this.find('photo')[0] as HTMLImageElement;
    const photoBox = this.getBox(photo);
    const hero = placeHeart(photo);
    hero.left += photoBox.left;
    hero.top += photoBox.top;
    this.heroStrand.nativeElement.setAttribute('d', traceStrand(hero));
    this.heroMirror.nativeElement.setAttribute('d', traceStrand(hero, true));
    this.heroEnd = { x: hero.left + hero.size * 0.35, y: hero.top + hero.size * 1.11 };

    const button = this.getBox(this.find('bouton')[0]);
    this.button = { x: button.left + button.width, y: button.top + button.height / 2 };

    const place = this.getBox(this.find('coeur')[0]);
    const size = Math.min(place.width, place.height / 1.14);
    const form: HeartBox = { left: place.left + (place.width - size) / 2, top: place.top, size };
    const right = traceStrand(form);
    const left = traceStrand(form, true);
    this.formStrand.nativeElement.setAttribute('d', right);
    this.formMirror.nativeElement.setAttribute('d', left);
    this.guide.nativeElement.setAttribute('d', right + left);
    this.light.nativeElement.setAttribute('d', right + left);

    this.trace(this.getStops(button, form));
    this.wake();
  };

  private getStops(button: { left: number; top: number; height: number }, form: HeartBox): Stop[] {
    const stops: Stop[] = [];
    const add = (x: number, y: number, extra: Partial<Stop> = {}) => stops.push({ x, y, at: y, ...extra });
    const margin = 9;

    if (this.isCompact) {
      add(this.heroEnd.x, this.heroEnd.y, { at: 0 });
      add(margin, this.heroEnd.y + 34);
    } else {
      add(button.left, button.top + button.height / 2, { at: 0, isFlat: true });
      add(button.left - 46, button.top + button.height / 2 + 70);
    }

    // Entre les deux colonnes de chaque bloc, ou dans la marge sur téléphone.
    const getLane = (name: string) => {
      const [first, second] = Array.from(this.find(name)[0].children).map(child => this.getBox(child));
      return {
        x: this.isCompact ? margin : (first.left + first.width + second.left) / 2,
        top: Math.min(first.top, second.top),
        bottom: Math.max(first.top + first.height, second.top + second.height)
      };
    };
    const follow = (name: string) => {
      const { x, top, bottom } = getLane(name);
      const sway = this.isCompact ? 0 : 16;
      add(x - sway, top);
      add(x + sway, (top + bottom) / 2);
      add(x - sway, bottom);
    };

    follow('prix');
    const title = this.getBox(this.find('titre-etapes')[0]);
    // Le fil contourne le titre par la marge pour arriver à la première étape.
    add(this.isCompact ? margin : Math.max(margin, title.left - 46), title.top + title.height * (this.isCompact ? 1 : 0.5));
    this.find('etape').forEach((number, i) => {
      const { left, top, width, height } = this.getBox(number);
      const ring = width / 2;
      if (this.isCompact) {
        add(left, top + height / 2, { ring });
      } else {
        // Les trois étapes sont côte à côte : le fil avance d'une à l'autre en continuant de défiler.
        add(left + ring, top + height, { ring, isFlat: true, at: top + height + i * 130 });
      }
    });
    if (!this.isCompact) {
      const { y, at } = stops[stops.length - 1];
      add(Math.min(this.host.clientWidth - margin, title.left + title.width + 34), y + 120, { at: at + 90 });
    }
    follow('signaler');
    const join = getLane('inscription');
    add(join.x, form.top + form.size * 0.45);
    add(form.left + form.size * 0.35, form.top + form.size * 1.11, { at: Math.max(stops[stops.length - 1].at + 60, form.top + form.size * 0.6) });
    return stops;
  }

  /** Relie les arrêts en courbes douces, et note la longueur de fil à chacun. */
  private trace(stops: Stop[]): void {
    const line = this.thread.nativeElement;
    const isLast = (i: number) => i === stops.length - 1;
    let path = `M${stops[0].x} ${stops[0].y}`;
    this.marks = [{ at: stops[0].at, length: 0 }];

    stops.slice(1).forEach((stop, i) => {
      const from = stops[i];
      const dx = stop.x - from.x;
      const dy = stop.y - from.y;
      const leave = from.isFlat ? { x: from.x + dx * 0.5, y: from.y } : { x: from.x, y: from.y + dy * 0.5 };
      // Le dernier arrêt remonte dans le cœur : on y arrive par en dessous.
      const reach = isLast(i + 1) ? { x: stop.x - 60, y: stop.y + 70 }
        : stop.isFlat ? { x: stop.x - Math.abs(dx) * 0.5, y: stop.y } : { x: stop.x, y: stop.y - dy * 0.5 };
      path += `C${leave.x} ${leave.y} ${reach.x} ${reach.y} ${stop.x} ${stop.y}`;
      if (stop.ring) {
        const far = stop.isFlat ? { x: stop.x, y: stop.y - stop.ring * 2 } : { x: stop.x + stop.ring * 2, y: stop.y };
        const arc = `A${stop.ring} ${stop.ring} 0 0 0`;
        path += `${arc} ${far.x} ${far.y}${arc} ${stop.x} ${stop.y}`;
      }
      line.setAttribute('d', path);
      this.marks.push({ at: stop.at, length: line.getTotalLength() });
    });
  }

  private getGoal(): number {
    const reading = this.hasReducedMotion ? Infinity : window.innerHeight * READING_LINE - this.host.getBoundingClientRect().top;
    const next = this.marks.findIndex(mark => mark.at > reading);
    if (next === -1) {
      return this.marks[this.marks.length - 1].length;
    }
    if (next === 0) {
      return 0;
    }
    const from = this.marks[next - 1];
    const to = this.marks[next];
    return from.length + ((to.length - from.length) * (reading - from.at)) / (to.at - from.at);
  }

  // ── Mouvement ────────────────────────────────────────────
  private readonly followPointer = ({ clientX, clientY }: PointerEvent): void => {
    const { left, top } = this.host.getBoundingClientRect();
    const point = { x: clientX - left, y: clientY - top };
    const isNearHero = this.heroRope.followPointer(point);
    if (this.formRope.followPointer(point) || isNearHero) {
      this.wake();
    }
  };

  private readonly wake = (): void => {
    if (this.frame || typeof window === 'undefined' || !this.marks.length) {
      return;
    }
    this.lastTime = 0;
    this.zone.runOutsideAngular(() => (this.frame = requestAnimationFrame(this.draw)));
  };

  private readonly draw = (time: number): void => {
    this.frame = 0;
    const elapsed = this.lastTime ? Math.min((time - this.lastTime) / 1000, 0.1) : 1 / 60;
    this.lastTime = time;

    const opening = this.hasReducedMotion ? 1 : Math.min(1, Math.max(0, (time - this.startTime) / HERO_MS));
    const goal = this.getGoal();
    let energy = this.hasReducedMotion ? this.settle(goal) : this.move(goal, opening, elapsed);

    this.show(this.heroStrand, 1 - (1 - opening) ** 3);
    this.show(this.heroMirror, 1 - (1 - opening) ** 3);
    this.show(this.formStrand, this.formDrawn);
    this.show(this.formMirror, this.formDrawn);
    this.thread.nativeElement.style.strokeDasharray = `${this.drawn} 99999`;
    this.thread.nativeElement.style.opacity = this.drawn < 1 ? '0' : '1';
    energy += opening < 1 ? 1 : 0;

    if (energy > 0.6) {
      this.frame = requestAnimationFrame(this.draw);
    }
  };

  private show({ nativeElement: line }: ElementRef<SVGPathElement>, part: number): void {
    const length = line.getTotalLength();
    line.style.strokeDasharray = `${length * part} ${length * 2}`;
    // Un trait de longueur nulle laisserait un point rond au départ.
    line.style.opacity = part < 0.002 ? '0' : '1';
  }

  /** Sans animation : tout est dessiné, les fils sont posés à leur place. */
  private settle(goal: number): number {
    this.drawn = goal;
    this.formDrawn = this.formGoal;
    if (!this.isCompact) {
      this.heroRope.place(this.heroEnd, this.button);
      this.ropeLine.nativeElement.setAttribute('d', this.heroRope.toPath());
      this.formRope.place(this.getFormTip(), this.getHold());
      this.renderFormRope(true);
    }
    return 0;
  }

  private move(goal: number, opening: number, elapsed: number): number {
    const steps = Math.max(1, Math.round(elapsed * 120));
    const dt = elapsed / steps;
    const hasHeroRope = !this.isCompact && opening > 0.15;
    // Le second cœur n'accroche le formulaire qu'une fois le fil arrivé jusqu'à lui.
    const hasFormRope = !this.isCompact && this.drawn > this.marks[this.marks.length - 1].length - 4;
    let energy = 0;

    for (let step = 0; step < steps; step++) {
      this.drawn += (goal - this.drawn) * Math.min(1, dt * 7);
      this.formDrawn += (this.formGoal - this.formDrawn) * Math.min(1, dt * 5);
      energy = Math.abs(goal - this.drawn) * 0.5 + Math.abs(this.formGoal - this.formDrawn) * 400;
      if (hasHeroRope) {
        energy += this.heroRope.step(this.heroEnd, this.button, dt);
      }
      if (hasFormRope) {
        energy += this.formRope.step(this.getFormTip(), this.getHold(), dt);
      }
    }

    this.ropeLine.nativeElement.setAttribute('d', hasHeroRope ? this.heroRope.toPath() : '');
    this.renderFormRope(hasFormRope);
    return energy;
  }

  private renderFormRope(isVisible: boolean): void {
    this.formRopeLine.nativeElement.setAttribute('d', isVisible ? this.formRope.toPath() : '');
    this.knot.nativeElement.style.visibility = isVisible ? 'visible' : 'hidden';
    this.knot.nativeElement.setAttribute('transform', `translate(${this.formRope.end.x.toFixed(1)} ${this.formRope.end.y.toFixed(1)})`);
  }

  private getFormTip(): Point {
    const line = this.formStrand.nativeElement;
    const { x, y } = line.getPointAtLength(line.getTotalLength() * this.formDrawn);
    return { x, y };
  }

  private getHold(): Point {
    if (!this.held?.isConnected) {
      return this.getFormTip();
    }
    // Le nœud se pose sur le bord du formulaire, à la hauteur du champ.
    const { top, height } = this.getBox(this.held);
    return { x: this.getBox(this.held.closest('app-registration-form')!).left, y: top + Math.min(height / 2, 27) };
  }
}
