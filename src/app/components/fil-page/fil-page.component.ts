import { AfterViewInit, ChangeDetectionStrategy, Component, ElementRef, NgZone, OnDestroy, ViewChild, inject } from '@angular/core';
import { prefersReducedMotion } from '../../directives/reveal.directive';
import { traceStrand } from '../../pages/acces/coeur';
import { getReadLength, Mark, Stop, traceStops } from '../../pages/acces/parcours';

const COMPACT = '(max-width: 860px)';
const MARGIN = 9;

/**
 * Le fil d'or des pages publiques : il part du titre, descend au rythme de la lecture et se noue en cœur à la fin.
 * Il suit les éléments marqués « data-fil », dans l'ordre de la page :
 * « titre », « anneau » (il l'entoure), « milieu » (entre deux colonnes), « bord » (dans la marge),
 * « photo » (elle y est accrochée par le haut), « coeur » (l'arrivée).
 */
@Component({
  selector: 'app-fil-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<svg aria-hidden="true"><path #thread /><g #heart class="heart"><path #strand pathLength="100" /><path #mirror pathLength="100" /></g></svg>',
  styles: `
    /* Au-dessus des fonds, en dessous des textes. */
    :host { inset: 0; pointer-events: none; position: absolute; z-index: 1; }
    svg { display: block; height: 100%; overflow: visible; width: 100%; }
    path { fill: none; stroke: #cfa15c; stroke-linecap: round; stroke-width: 3; }
    .heart path { opacity: 0; stroke-dasharray: 0 200; transition: stroke-dasharray 900ms ease, opacity 120ms; }
    .heart.tied path { opacity: 1; stroke-dasharray: 100 200; }
    @media (max-width: 860px) { path { stroke-width: 2.5; } }
    @media (prefers-reduced-motion: reduce) { .heart path { transition: none; } }
  `
})
export class FilPageComponent implements AfterViewInit, OnDestroy {
  @ViewChild('thread') private thread!: ElementRef<SVGPathElement>;
  @ViewChild('heart') private heart!: ElementRef<SVGGElement>;
  @ViewChild('strand') private strand!: ElementRef<SVGPathElement>;
  @ViewChild('mirror') private mirror!: ElementRef<SVGPathElement>;

  private readonly zone = inject(NgZone);
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  private resizeObserver?: ResizeObserver;
  private marks: Mark[] = [];
  private drawn = 0;
  private frame = 0;
  private lastTime = 0;
  private hasReducedMotion = false;

  ngAfterViewInit(): void {
    // Page préparée par le serveur : rien à mesurer.
    if (typeof window === 'undefined') {
      return;
    }
    this.hasReducedMotion = prefersReducedMotion();
    this.zone.runOutsideAngular(() => {
      this.resizeObserver = new ResizeObserver(() => this.measure());
      this.resizeObserver.observe(this.host);
      window.addEventListener('scroll', this.wake, { passive: true });
    });
    this.measure();
  }

  ngOnDestroy(): void {
    this.resizeObserver?.disconnect();
    if (typeof window !== 'undefined') {
      cancelAnimationFrame(this.frame);
      window.removeEventListener('scroll', this.wake);
    }
  }

  private getBox(element: Element) {
    const origin = this.host.getBoundingClientRect();
    const { left, top, width, height } = element.getBoundingClientRect();
    return { left: left - origin.left, top: top - origin.top, width, height };
  }

  private measure(): void {
    const isCompact = window.matchMedia(COMPACT).matches;
    const width = this.host.clientWidth;
    const stops: Stop[] = [];
    const add = (x: number, y: number, extra: Partial<Stop> = {}) => stops.push({ x, y, at: y, ...extra });

    for (const element of Array.from(this.host.parentElement!.querySelectorAll<HTMLElement>('[data-fil]'))) {
      const box = this.getBox(element);
      const bottom = box.top + box.height;
      switch (element.dataset['fil']) {
        case 'titre':
          // À droite du titre, où il n'y a pas de texte.
          add(isCompact ? width - MARGIN : width * 0.86, 0, { at: 0 });
          add(isCompact ? width - MARGIN : width * 0.8, isCompact ? bottom - 24 : box.top + box.height * 0.62);
          break;
        case 'anneau':
          add(box.left, box.top + box.height / 2, { ring: box.width / 2 });
          break;
        case 'photo':
          add(box.left + box.width / 2, box.top - 12);
          add(box.left + box.width / 2, bottom);
          break;
        case 'milieu': {
          const [first, second] = Array.from(element.children).map(child => this.getBox(child));
          const x = isCompact ? MARGIN : (first.left + first.width + second.left) / 2;
          const sway = isCompact ? 0 : 16;
          add(x - sway, box.top);
          add(x + sway, (box.top + bottom) / 2);
          add(x - sway, bottom);
          break;
        }
        case 'bord': {
          const x = isCompact ? MARGIN : Math.max(MARGIN, box.left - 40);
          add(x, box.top + 10);
          add(x, bottom);
          break;
        }
        case 'coeur': {
          const heart = { left: box.left, top: box.top, size: box.width };
          this.strand.nativeElement.setAttribute('d', traceStrand(heart));
          this.mirror.nativeElement.setAttribute('d', traceStrand(heart, true));
          add(heart.left + heart.size * 0.35, heart.top + heart.size * 1.11);
          break;
        }
      }
    }
    // Le défilement ne fait qu'avancer le fil : chaque arrêt est atteint après le précédent.
    stops.forEach((stop, i) => (stop.at = Math.max(stop.at, i ? stops[i - 1].at + 1 : 0)));
    this.marks = traceStops(this.thread.nativeElement, stops);
    this.wake();
  }

  private readonly wake = (): void => {
    if (!this.frame && this.marks.length) {
      this.lastTime = 0;
      this.zone.runOutsideAngular(() => (this.frame = requestAnimationFrame(this.draw)));
    }
  };

  private readonly draw = (time: number): void => {
    this.frame = 0;
    const elapsed = this.lastTime ? Math.min((time - this.lastTime) / 1000, 0.1) : 1 / 60;
    this.lastTime = time;

    const full = this.marks[this.marks.length - 1].length;
    const goal = this.hasReducedMotion ? full : getReadLength(this.marks, this.host);
    this.drawn = this.hasReducedMotion ? goal : this.drawn + (goal - this.drawn) * (1 - Math.exp(-elapsed * 6));
    this.thread.nativeElement.style.strokeDasharray = `${this.drawn} 99999`;
    this.thread.nativeElement.style.opacity = this.drawn < 1 ? '0' : '1';
    this.heart.nativeElement.classList.toggle('tied', this.drawn > full - 6);

    if (Math.abs(goal - this.drawn) > 0.8) {
      this.frame = requestAnimationFrame(this.draw);
    }
  };
}
