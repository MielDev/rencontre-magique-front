import { AfterViewInit, ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, OnDestroy, ViewChild, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Subscription } from 'rxjs';
import { DRAW_SECONDS, getDrawnPart, Point, placeHeart, traceStrand } from './coeur';
import { Rope } from './corde';
import { FilEvent, FilService } from './fil.service';

const REFUSED_MS = 900;
const COMPLETE_MS = 950;

/**
 * Scène commune à la connexion et à l'inscription : la photo, et le fil d'or.
 * À l'arrivée, le fil dessine tout seul un cœur autour des visages, puis vient se nouer au champ en cours.
 * La photo s'éclaire à mesure que les champs sont justes, et le cœur brille quand c'est accepté.
 */
@Component({
  selector: 'app-acces',
  standalone: true,
  imports: [RouterOutlet],
  providers: [FilService],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './acces.component.html',
  styleUrl: './acces.component.css'
})
export class AccesComponent implements AfterViewInit, OnDestroy {
  @ViewChild('scene') private scene!: ElementRef<HTMLElement>;
  @ViewChild('photo') private photo!: ElementRef<HTMLElement>;
  @ViewChild('heart') private heart!: ElementRef<SVGGElement>;
  @ViewChild('strand') private strand!: ElementRef<SVGPathElement>;
  @ViewChild('mirror') private mirror!: ElementRef<SVGPathElement>;
  @ViewChild('light') private light!: ElementRef<SVGPathElement>;
  @ViewChild('thread') private thread!: ElementRef<SVGPathElement>;
  @ViewChild('knot') private knot!: ElementRef<SVGCircleElement>;
  @ViewChild('sparks') private sparks!: ElementRef<SVGGElement>;

  isWaiting = false;
  isRefused = false;
  isComplete = false;

  private readonly zone = inject(NgZone);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly events: Subscription;
  private resizeObserver?: ResizeObserver;
  private timer?: ReturnType<typeof setTimeout>;

  private frame = 0;
  private lastTime = 0;
  private hasReducedMotion = false;
  private strandLength = 0;
  /** Part des champs justes, qui éclaire la photo. */
  private progress = 0;
  /** Temps passé à dessiner le cœur, en secondes. */
  private drawTime = 0;
  private held: HTMLElement | null = null;
  private readonly rope = new Rope();

  constructor() {
    this.events = inject(FilService).events$.subscribe(event => this.react(event));
  }

  ngAfterViewInit(): void {
    // Page préparée par le serveur : rien à mesurer.
    if (typeof window === 'undefined') {
      return;
    }
    this.hasReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.zone.runOutsideAngular(() => {
      this.resizeObserver = new ResizeObserver(() => this.measure());
      this.resizeObserver.observe(this.scene.nativeElement);
      window.addEventListener('scroll', this.wake, { passive: true });
      window.addEventListener('pointermove', this.followPointer, { passive: true });
    });
    this.scene.nativeElement.style.setProperty('--progress', String(this.progress));
    this.measure();
  }

  ngOnDestroy(): void {
    this.events.unsubscribe();
    clearTimeout(this.timer);
    this.resizeObserver?.disconnect();
    if (typeof window !== 'undefined') {
      cancelAnimationFrame(this.frame);
      window.removeEventListener('scroll', this.wake);
      window.removeEventListener('pointermove', this.followPointer);
    }
  }

  private react(event: FilEvent): void {
    switch (event.type) {
      case 'progress':
        this.progress = event.value;
        break;
      case 'hold':
        this.held = event.element;
        break;
      case 'wait':
        this.isWaiting = event.isWaiting;
        break;
      case 'refuse':
        this.isRefused = true;
        this.rope.pluck(-900);
        this.later(() => (this.isRefused = false), REFUSED_MS);
        break;
      case 'complete':
        this.progress = 1;
        this.held = null;
        this.isComplete = true;
        this.later(event.done, this.hasReducedMotion ? 0 : COMPLETE_MS);
        break;
    }
    this.scene?.nativeElement.style.setProperty('--progress', String(this.progress));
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
  private toScene(x: number, y: number): Point {
    const { left, top } = this.scene.nativeElement.getBoundingClientRect();
    return { x: x - left, y: y - top };
  }

  /** Dessine le cœur autour des visages, là où « object-fit: cover » les a placés. */
  private measure(): void {
    const image = this.photo.nativeElement.querySelector('img')!;
    const box = placeHeart(image);
    box.top += image.offsetTop;
    const right = traceStrand(box);
    const other = traceStrand(box, true);
    this.strand.nativeElement.setAttribute('d', right);
    this.mirror.nativeElement.setAttribute('d', other);
    this.light.nativeElement.setAttribute('d', right + other);
    this.strandLength = this.strand.nativeElement.getTotalLength();
    this.wake();
  }

  private getPhotoShift(): number {
    // La photo reste collée en haut pendant le défilement : le cœur la suit.
    return this.photo.nativeElement.offsetTop;
  }

  /** Bout du nœud, sous le cœur, du côté du formulaire : c'est de là que part le fil. */
  private getTail(): Point {
    const { x, y } = this.mirror.nativeElement.getPointAtLength(0);
    return { x, y: y + this.getPhotoShift() };
  }

  /** Bord gauche du champ tenu. Sur téléphone, le haut du formulaire : le fil ne doit pas barrer les textes. */
  private getHold(tail: Point): Point {
    if (!this.held?.isConnected) {
      return tail;
    }
    const isStacked = window.matchMedia('(max-width: 900px)').matches;
    const box = this.held.getBoundingClientRect();
    if (isStacked) {
      const photo = this.photo.nativeElement.getBoundingClientRect();
      return this.toScene(box.left + 16, photo.bottom);
    }
    return this.toScene(box.left, box.top + Math.min(box.height / 2, 27));
  }

  // ── Mouvement ────────────────────────────────────────────
  private readonly followPointer = ({ clientX, clientY }: PointerEvent): void => {
    if (this.rope.followPointer(this.toScene(clientX, clientY))) {
      this.wake();
    }
  };

  private readonly wake = (): void => {
    if (this.frame || typeof window === 'undefined' || !this.strandLength) {
      return;
    }
    this.lastTime = 0;
    this.zone.runOutsideAngular(() => (this.frame = requestAnimationFrame(this.draw)));
  };

  private readonly draw = (time: number): void => {
    this.frame = 0;
    const elapsed = this.lastTime ? Math.min((time - this.lastTime) / 1000, 0.1) : 1 / 60;
    this.lastTime = time;

    const isMoving = this.hasReducedMotion ? this.settle() : this.move(elapsed);
    this.render();
    if (this.isComplete && !this.sparks.nativeElement.childElementCount) {
      this.scatter();
    }
    if (isMoving) {
      this.frame = requestAnimationFrame(this.draw);
    }
  };

  /** Sans animation : le fil est posé à sa place, avec son creux naturel. */
  private settle(): boolean {
    this.drawTime = DRAW_SECONDS;
    const tail = this.getTail();
    this.rope.place(tail, this.getHold(tail));
    return false;
  }

  private move(elapsed: number): boolean {
    const steps = Math.max(1, Math.round(elapsed * 120));
    const dt = elapsed / steps;
    let energy = 0;

    for (let step = 0; step < steps; step++) {
      this.drawTime = Math.min(DRAW_SECONDS, this.drawTime + dt);
      const tail = this.getTail();
      energy = this.rope.step(tail, this.getHold(tail), dt) + (this.drawTime < DRAW_SECONDS ? 1 : 0);
    }
    return energy > 0.6;
  }

  private render(): void {
    this.heart.nativeElement.setAttribute('transform', `translate(0 ${this.getPhotoShift()})`);
    const drawn = getDrawnPart(this.drawTime);
    for (const { nativeElement } of [this.strand, this.mirror]) {
      nativeElement.style.strokeDasharray = `${this.strandLength * drawn} ${this.strandLength * 2}`;
      // Un trait de longueur nulle laisserait un point rond au départ.
      nativeElement.style.opacity = drawn < 0.002 ? '0' : '1';
    }

    this.thread.nativeElement.setAttribute('d', this.rope.toPath());
    this.knot.nativeElement.setAttribute('transform', `translate(${this.rope.end.x.toFixed(1)} ${this.rope.end.y.toFixed(1)})`);
  }

  /** Poussière d'or quand la demande est acceptée. */
  private scatter(): void {
    if (this.hasReducedMotion) {
      return;
    }
    const shift = this.getPhotoShift();
    for (let i = 0; i < 26; i++) {
      const strand = i % 2 ? this.strand : this.mirror;
      const { x, y } = strand.nativeElement.getPointAtLength((this.strandLength * (i + 0.5)) / 26);
      const spark = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      spark.setAttribute('cx', String(x));
      spark.setAttribute('cy', String(y + shift));
      spark.setAttribute('r', String(1.5 + (i % 3)));
      this.sparks.nativeElement.append(spark);
      const angle = i * 2.4;
      spark.animate([
        { opacity: 1, transform: 'none' },
        { opacity: 0, transform: `translate(${Math.cos(angle) * 46}px, ${Math.sin(angle) * 46 - 30}px)` }
      ], { duration: 800 + (i % 5) * 120, easing: 'ease-out', fill: 'forwards' });
    }
  }
}
