import { ChangeDetectionStrategy, Component, ElementRef, Input, NgZone, OnChanges, OnDestroy, AfterViewInit, ViewChild, inject, signal } from '@angular/core';
import { prefersReducedMotion } from '../../directives/reveal.directive';

/** Une perle peut valoir plusieurs messages, pour rester assez grosse à l'écran. */
const UNITS = [1, 2, 5, 10, 20, 50, 100];
const SMALLEST_BEAD = 8;
const BIGGEST_BEAD = 17;
/** En dessous de cette largeur, le collier se fait en plusieurs rangs. */
const NARROW = 620;

/** Les messages qu'on peut envoyer, enfilés sur le fil d'or : ceux du solde, puis ceux du pack choisi. */
@Component({
  selector: 'app-perles',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg aria-hidden="true" [attr.height]="height()"><path #thread /><g #beads></g></svg>
    <p>{{ unit() === 1 ? 'Une perle, un message.' : 'Une perle, ' + unit() + ' messages.' }}</p>
  `,
  styles: `
    :host { display: block; }
    svg { display: block; overflow: visible; width: 100%; }
    path { fill: none; stroke: #cfa15c; stroke-linecap: round; stroke-width: 2; }
    svg ::ng-deep circle { fill: #b98d4b; }
    svg ::ng-deep .added { fill: #a22c46; }
    p { color: var(--el-gris); font-size: 0.93rem; margin: 10px 0 0; }
  `
})
export class PerlesComponent implements AfterViewInit, OnChanges, OnDestroy {
  /** Messages permis par le solde actuel. */
  @Input() owned = 0;
  /** Messages apportés par le pack choisi. */
  @Input() added = 0;
  /** Messages du plus gros pack : fixe l'échelle, pour que les packs se comparent à l'œil. */
  @Input() largest = 0;

  @ViewChild('thread') private thread!: ElementRef<SVGPathElement>;
  @ViewChild('beads') private beads!: ElementRef<SVGGElement>;

  readonly unit = signal(1);
  readonly height = signal(70);

  private readonly zone = inject(NgZone);
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  private resizeObserver?: ResizeObserver;
  private width = 0;

  ngAfterViewInit(): void {
    if (typeof window === 'undefined') {
      return;
    }
    this.zone.runOutsideAngular(() => {
      this.resizeObserver = new ResizeObserver(() => {
        if (this.host.clientWidth !== this.width) {
          this.draw(false);
        }
      });
      this.resizeObserver.observe(this.host);
    });
  }

  ngOnChanges(): void {
    if (this.width) {
      this.draw(true);
    }
  }

  ngOnDestroy(): void {
    this.resizeObserver?.disconnect();
  }

  private draw(hasChanged: boolean): void {
    this.width = this.host.clientWidth;
    const rows = this.width < NARROW ? 3 : 1;
    const total = Math.max(1, this.owned + Math.max(this.largest, this.added));
    const room = this.width * rows;
    const unit = UNITS.find(value => room / Math.ceil(total / value) >= SMALLEST_BEAD) ?? UNITS[UNITS.length - 1];
    const size = Math.min(BIGGEST_BEAD, room / Math.ceil(total / unit));
    const sag = rows > 1 ? 16 : 34;
    const rowHeight = sag + size + 14;
    this.unit.set(unit);
    this.height.set(rowHeight * rows);

    // Chaque rang est une courbe qui pend entre les deux bords.
    const curve = (row: number) => `M0 ${row * rowHeight + size / 2}Q${this.width / 2} ${row * rowHeight + size / 2 + sag * 2} ${this.width} ${row * rowHeight + size / 2}`;
    this.thread.nativeElement.setAttribute('d', Array.from({ length: rows }, (_, row) => curve(row)).join(''));

    const ownedBeads = Math.ceil(this.owned / unit);
    const count = ownedBeads + Math.ceil(this.added / unit);
    const perRow = Math.ceil(Math.ceil(total / unit) / rows);
    const circles = Array.from({ length: count }, (_, i) => {
      const t = ((i % perRow) + 0.5) / Math.max(perRow, this.width / size);
      const row = Math.floor(i / perRow);
      const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      circle.setAttribute('cx', (t * this.width).toFixed(1));
      circle.setAttribute('cy', (row * rowHeight + size / 2 + 4 * sag * t * (1 - t)).toFixed(1));
      circle.setAttribute('r', (size * 0.44).toFixed(1));
      circle.classList.toggle('added', i >= ownedBeads);
      return circle;
    });
    this.beads.nativeElement.replaceChildren(...circles);
    if (hasChanged && !prefersReducedMotion()) {
      this.slideIn(circles.slice(ownedBeads));
    }
  }

  /** Les nouvelles perles glissent le long du fil, l'une après l'autre. */
  private slideIn(circles: SVGCircleElement[]): void {
    circles.forEach((circle, i) => circle.animate([
      { opacity: 0, transform: 'translate(70px, -26px)' },
      { opacity: 1, transform: 'none' }
    ], { duration: 380, delay: (i / circles.length) * 520, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'backwards' }));
  }
}
