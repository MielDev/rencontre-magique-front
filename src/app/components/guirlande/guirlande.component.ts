import { AfterViewInit, ChangeDetectionStrategy, Component, ElementRef, NgZone, OnDestroy, ViewChild, inject } from '@angular/core';
import { prefersReducedMotion } from '../../directives/reveal.directive';

interface Hanging {
  element: HTMLElement;
  /** Point d'accroche sur le fil, dans la guirlande. */
  x: number;
  y: number;
  /** Angle de repos, puis angle et vitesse du balancement, en degrés. */
  rest: number;
  angle: number;
  speed: number;
}

/** Creux du fil au milieu d'une rangée. */
const SAG = 26;
/** Le fil dépasse de chaque côté de la rangée. */
const OVERHANG = 1200;
const STIFFNESS = 46;
const FRICTION = 2.4;
const MAX_ANGLE = 9;

/** Suspend ses enfants au fil d'or. Ils se balancent au passage de la souris, et quand on fait défiler. */
@Component({
  selector: 'app-guirlande',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<svg aria-hidden="true"><path #thread /></svg><ng-content />',
  styleUrl: './guirlande.component.css'
})
export class GuirlandeComponent implements AfterViewInit, OnDestroy {
  @ViewChild('thread') private thread!: ElementRef<SVGPathElement>;

  private readonly zone = inject(NgZone);
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  private hangings: Hanging[] = [];
  private resizeObserver?: ResizeObserver;
  private mutationObserver?: MutationObserver;
  private hasReducedMotion = false;
  private frame = 0;
  private lastTime = 0;
  private lastPointerX = 0;
  private lastPageScroll = 0;
  private lastOwnScroll = 0;

  ngAfterViewInit(): void {
    if (typeof window === 'undefined') {
      return;
    }
    this.hasReducedMotion = prefersReducedMotion();
    this.lastPageScroll = window.scrollY;
    this.zone.runOutsideAngular(() => {
      this.resizeObserver = new ResizeObserver(this.measure);
      this.resizeObserver.observe(this.host);
      this.mutationObserver = new MutationObserver(this.measure);
      this.mutationObserver.observe(this.host, { childList: true });
      this.host.addEventListener('pointermove', this.push, { passive: true });
      this.host.addEventListener('scroll', this.followOwnScroll, { passive: true });
      window.addEventListener('scroll', this.followPageScroll, { passive: true });
    });
    this.measure();
  }

  ngOnDestroy(): void {
    this.resizeObserver?.disconnect();
    this.mutationObserver?.disconnect();
    if (typeof window !== 'undefined') {
      cancelAnimationFrame(this.frame);
      window.removeEventListener('scroll', this.followPageScroll);
    }
  }

  private readonly measure = (): void => {
    const known = new Map(this.hangings.map(hanging => [hanging.element, hanging]));
    const elements = Array.from(this.host.children).filter((child): child is HTMLElement => child instanceof HTMLElement);
    const width = Math.max(...elements.map(element => element.offsetLeft + element.offsetWidth), 1);

    // Nouvelle page de profils : sur téléphone, on repart de la première photo.
    if (elements.length && !elements.some(element => known.has(element))) {
      this.host.scrollLeft = 0;
    }
    this.hangings = elements.map((element, i) => {
      const x = element.offsetLeft + element.offsetWidth / 2;
      const y = element.offsetTop + Math.sin((x / width) * Math.PI) * SAG;
      const rest = (((i * 37) % 5) - 2) * 0.55;
      element.style.translate = `0 ${(y - element.offsetTop).toFixed(1)}px`;
      // Une photo qu'on vient d'accrocher se balance avant de trouver sa place.
      const start = this.hasReducedMotion ? rest : rest + (i % 2 ? -8 : 8);
      return { speed: 0, angle: start, ...known.get(element), element, x, y, rest };
    });
    this.drawThread(width);
    this.wake();
  };

  /** Un fil par rangée, qui passe par toutes ses accroches. */
  private drawThread(width: number): void {
    const rows = new Map<number, Hanging[]>();
    for (const hanging of this.hangings) {
      const row = hanging.element.offsetTop;
      rows.set(row, [...(rows.get(row) ?? []), hanging]);
    }
    const path = [...rows].map(([top, row]) => {
      const points = [{ x: -OVERHANG, y: top - 90 }, { x: 0, y: top }, ...row, { x: width, y: top }, { x: width + OVERHANG, y: top - 90 }];
      return points.reduce((line, point, i) => {
        if (!i) {
          return `M${point.x} ${point.y}`;
        }
        // Courbe de Catmull-Rom : le fil reste lisse d'une accroche à l'autre.
        const [before, from, after] = [points[i - 2] ?? points[i - 1], points[i - 1], points[i + 1] ?? point];
        return `${line}C${[
          from.x + (point.x - before.x) / 6, from.y + (point.y - before.y) / 6,
          point.x - (after.x - from.x) / 6, point.y - (after.y - from.y) / 6,
          point.x, point.y
        ].map(value => value.toFixed(1)).join(' ')}`;
      }, '');
    });
    this.thread.nativeElement.setAttribute('d', path.join(''));
  }

  // ── Balancement ──────────────────────────────────────────
  private readonly push = (event: PointerEvent): void => {
    const shift = Math.max(-40, Math.min(40, event.clientX - this.lastPointerX));
    this.lastPointerX = event.clientX;
    const hanging = this.hangings.find(({ element }) => element.contains(event.target as Node));
    if (hanging && event.pointerType === 'mouse') {
      // Le bas de la photo suit la souris : elle tourne dans l'autre sens autour de son accroche.
      hanging.speed -= shift * 0.55;
      this.wake();
    }
  };

  private readonly followOwnScroll = (): void => {
    const shift = this.host.scrollLeft - this.lastOwnScroll;
    this.lastOwnScroll = this.host.scrollLeft;
    this.swingAll(() => -shift * 0.35);
  };

  private readonly followPageScroll = (): void => {
    const shift = Math.max(-60, Math.min(60, window.scrollY - this.lastPageScroll));
    this.lastPageScroll = window.scrollY;
    this.swingAll(i => (i % 2 ? shift : -shift) * 0.1);
  };

  private swingAll(getSpeed: (index: number) => number): void {
    this.hangings.forEach((hanging, i) => (hanging.speed += getSpeed(i)));
    this.wake();
  }

  private readonly wake = (): void => {
    if (!this.frame) {
      this.lastTime = 0;
      this.zone.runOutsideAngular(() => (this.frame = requestAnimationFrame(this.swing)));
    }
  };

  private readonly swing = (time: number): void => {
    this.frame = 0;
    const elapsed = this.lastTime ? Math.min((time - this.lastTime) / 1000, 0.1) : 1 / 60;
    this.lastTime = time;
    let isMoving = false;

    for (const hanging of this.hangings) {
      if (this.hasReducedMotion) {
        hanging.angle = hanging.rest;
      } else {
        const steps = Math.ceil(elapsed * 120);
        for (let step = 0; step < steps; step++) {
          const dt = elapsed / steps;
          hanging.speed += ((hanging.rest - hanging.angle) * STIFFNESS - hanging.speed * FRICTION) * dt;
          hanging.angle += hanging.speed * dt;
          if (Math.abs(hanging.angle) > MAX_ANGLE) {
            hanging.angle = Math.sign(hanging.angle) * MAX_ANGLE;
            hanging.speed *= -0.2;
          }
        }
        isMoving ||= Math.abs(hanging.speed) + Math.abs(hanging.angle - hanging.rest) > 0.08;
      }
      hanging.element.style.rotate = `${hanging.angle.toFixed(2)}deg`;
    }
    if (isMoving) {
      this.frame = requestAnimationFrame(this.swing);
    }
  };
}
