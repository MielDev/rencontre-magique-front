import { AfterViewInit, ChangeDetectionStrategy, Component, ElementRef, Input, NgZone, OnDestroy, ViewChild, inject } from '@angular/core';
import { prefersReducedMotion } from '../../directives/reveal.directive';

interface Knot {
  x: number;
  y: number;
}

/** Écart entre un message et son nœud. */
const GAP = 6;

/**
 * Le fil de la conversation : il part de la photo du profil et va de message en message, d'une personne à l'autre.
 * À poser dans le bloc qui contient les messages ; les points de passage portent « data-noeud ».
 */
@Component({
  selector: 'app-fil-conversation',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<svg aria-hidden="true">
    <path #thread />
    <path #tail class="tail" pathLength="100" [class.lively]="isTyping" />
    <g #knots></g>
  </svg>`,
  styles: `
    :host { inset: 0; pointer-events: none; position: absolute; }
    svg { display: block; height: 100%; overflow: visible; width: 100%; }
    path { fill: none; stroke: #cfa15c; stroke-linecap: round; stroke-width: 2.25; }
    svg ::ng-deep circle { fill: #b98d4b; stroke: var(--el-ivoire); stroke-width: 2; }
    .tail { opacity: 0; stroke: #e2717c; stroke-dasharray: 22 78; stroke-width: 3; }
    /* L'autre personne écrit : une lueur descend le long du fil. */
    .tail.lively { animation: descend 1.5s linear infinite; opacity: 1; }
    @keyframes descend { from { stroke-dashoffset: 22; } to { stroke-dashoffset: -78; } }
    @media (prefers-reduced-motion: reduce) { .tail.lively { animation: none; stroke-dasharray: none; } }
  `
})
export class FilConversationComponent implements AfterViewInit, OnDestroy {
  @Input() isTyping = false;

  @ViewChild('thread') private thread!: ElementRef<SVGPathElement>;
  @ViewChild('tail') private tail!: ElementRef<SVGPathElement>;
  @ViewChild('knots') private knotGroup!: ElementRef<SVGGElement>;

  private readonly zone = inject(NgZone);
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  private mutationObserver?: MutationObserver;
  private resizeObserver?: ResizeObserver;
  private frame = 0;
  private count = 0;

  ngAfterViewInit(): void {
    if (typeof window === 'undefined') {
      return;
    }
    const area = this.host.parentElement!;
    this.zone.runOutsideAngular(() => {
      this.resizeObserver = new ResizeObserver(this.schedule);
      this.resizeObserver.observe(area);
      this.mutationObserver = new MutationObserver(changes => {
        // Ses propres nœuds ne comptent pas, sinon il se redessinerait sans fin.
        if (changes.some(({ target }) => !this.host.contains(target))) {
          this.schedule();
        }
      });
      this.mutationObserver.observe(area, { childList: true, subtree: true });
    });
    this.schedule();
  }

  ngOnDestroy(): void {
    this.mutationObserver?.disconnect();
    this.resizeObserver?.disconnect();
    if (typeof window !== 'undefined') {
      cancelAnimationFrame(this.frame);
    }
  }

  private readonly schedule = (): void => {
    cancelAnimationFrame(this.frame);
    this.frame = requestAnimationFrame(this.draw);
  };

  private readonly draw = (): void => {
    const area = this.host.parentElement!;
    const origin = area.getBoundingClientRect();
    const knots = Array.from(area.querySelectorAll<HTMLElement>('[data-noeud]')).map((element): Knot => {
      const side = element.dataset['noeud'];
      // Mesures sans les animations d'arrivée : offsetLeft ignore les déplacements en cours.
      let x = 0;
      let y = 0;
      for (let node: HTMLElement | null = element; node && node !== area; node = node.offsetParent as HTMLElement | null) {
        x += node.offsetLeft;
        y += node.offsetTop;
      }
      return {
        x: x + (side === 'droite' ? element.offsetWidth + GAP : side === 'bas' ? element.offsetWidth / 2 : -GAP),
        y: y + (side === 'bas' ? element.offsetHeight : Math.min(element.offsetHeight / 2, 24))
      };
    });
    if (!knots.length) {
      return;
    }

    const last = knots[knots.length - 1];
    const end = { x: origin.width / 2, y: area.offsetHeight };
    const line = this.thread.nativeElement;
    const before = line.getTotalLength();
    line.setAttribute('d', `M${knots[0].x} ${knots[0].y}${knots.slice(1).map((knot, i) => this.link(knots[i], knot)).join('')}${this.link(last, end)}`);
    this.tail.nativeElement.setAttribute('d', `M${last.x} ${last.y}${this.link(last, end)}`);
    this.knotGroup.nativeElement.replaceChildren(...knots.slice(1).map(({ x, y }) => {
      const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      circle.setAttribute('cx', x.toFixed(1));
      circle.setAttribute('cy', y.toFixed(1));
      circle.setAttribute('r', '4.5');
      return circle;
    }));

    this.grow(before, knots.length);
    this.count = knots.length;
  };

  private link(from: Knot, to: Knot): string {
    const reach = (to.y - from.y) * 0.5;
    return `C${[from.x, from.y + reach, to.x, to.y - reach, to.x, to.y].map(value => value.toFixed(1)).join(' ')}`;
  }

  /** Un message de plus : le fil s'allonge jusqu'à lui. */
  private grow(before: number, count: number): void {
    const line = this.thread.nativeElement;
    const length = line.getTotalLength();
    if (this.count && count === this.count + 1 && length > before && !prefersReducedMotion()) {
      line.animate([
        { strokeDasharray: `${before} ${length}` },
        { strokeDasharray: `${length} ${length}` }
      ], { duration: 420, easing: 'ease-out' });
    }
  }
}
