import { AfterViewInit, ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, OnDestroy, ViewChild, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Subscription } from 'rxjs';
import { FilEvent, FilService } from './fil.service';

interface Point {
  x: number;
  y: number;
}

interface Node extends Point {
  previousX: number;
  previousY: number;
}

// Mesures de couple.webp, et milieu des deux visages : le cœur les entoure à toutes les tailles d'écran.
const IMAGE = { width: 1672, height: 941 };
const FACES: Point = { x: 885, y: 330 };
/** Un brin du cœur, dans un carré de 100 : il part du nœud, sous la pointe, et monte par la droite jusqu'au creux. */
const STRAND: [string, ...number[]][] = [
  ['M', 35, 111], ['C', 40, 105, 45, 100, 50, 95],
  ['C', 80, 70, 100, 53, 100, 29], ['C', 100, 11, 87, 0, 73, 0], ['C', 62, 0, 53, 7, 50, 19]
];
const NODES = 22;
const SLACK = 1.1;
const GRAVITY = 1500;
const DRAG = 0.985;
const POINTER_REACH = 42;
const REFUSED_MS = 900;
const COMPLETE_MS = 950;

/**
 * Scène commune à la connexion et à l'inscription : la photo, et le fil d'or.
 * Deux brins montent autour des visages à chaque champ juste, et se rejoignent quand c'est accepté.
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
  @ViewChild('guide') private guide!: ElementRef<SVGPathElement>;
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
  private goal = 0;
  private drawn = 0;
  private held: HTMLElement | null = null;
  private end: Point = { x: 0, y: 0 };
  private nodes: Node[] = [];
  private pointer: (Point & { dx: number; dy: number }) | null = null;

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
    this.scene.nativeElement.style.setProperty('--progress', String(this.goal));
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
        this.goal = event.value;
        break;
      case 'hold':
        this.held = event.element;
        break;
      case 'wait':
        this.isWaiting = event.isWaiting;
        break;
      case 'refuse':
        this.isRefused = true;
        this.pluck(-900);
        this.later(() => (this.isRefused = false), REFUSED_MS);
        break;
      case 'complete':
        this.goal = 1;
        this.held = null;
        this.isComplete = true;
        this.later(event.done, this.hasReducedMotion ? 0 : COMPLETE_MS);
        break;
    }
    this.scene?.nativeElement.style.setProperty('--progress', String(this.goal));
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
    const width = image.clientWidth;
    const height = image.clientHeight;
    const scale = Math.max(width / IMAGE.width, height / IMAGE.height);
    const [alignX, alignY] = getComputedStyle(image).objectPosition.split(' ').map(value => parseFloat(value) / 100);
    const size = Math.min(width * 0.8, height * 0.76, IMAGE.width * 0.42 * scale);
    const half = size * 0.55;
    const left = (width - IMAGE.width * scale) * alignX + FACES.x * scale - size / 2;
    const middle = (height - IMAGE.height * scale) * alignY + FACES.y * scale;
    const top = image.offsetTop + Math.min(Math.max(middle - half, 18), height - size * 1.14);

    const trace = (isMirrored: boolean) => STRAND.map(([command, ...values]) =>
      command + values.map((value, i) => {
        const share = i % 2 || !isMirrored ? value : 100 - value;
        return ((i % 2 ? top : left) + (share * size) / 100).toFixed(1);
      }).join(' ')).join('');
    const right = trace(false);
    const other = trace(true);
    this.strand.nativeElement.setAttribute('d', right);
    this.mirror.nativeElement.setAttribute('d', other);
    this.guide.nativeElement.setAttribute('d', right + other);
    this.light.nativeElement.setAttribute('d', right + other);
    this.strandLength = this.strand.nativeElement.getTotalLength();
    this.wake();
  }

  private getPhotoShift(): number {
    // La photo reste collée en haut pendant le défilement : le cœur la suit.
    return this.photo.nativeElement.offsetTop;
  }

  private getTip(): Point {
    const { x, y } = this.strand.nativeElement.getPointAtLength(this.strandLength * this.drawn);
    return { x, y: y + this.getPhotoShift() };
  }

  /** Bord gauche du champ tenu. Sur téléphone, le haut du formulaire : le fil ne doit pas barrer les textes. */
  private getHold(tip: Point): Point {
    if (!this.held?.isConnected) {
      return tip;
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
    const point = this.toScene(clientX, clientY);
    const last = this.pointer ?? { ...point, dx: 0, dy: 0 };
    this.pointer = { ...point, dx: point.x - last.x, dy: point.y - last.y };
    if (this.nodes.some(node => Math.hypot(node.x - point.x, node.y - point.y) < POINTER_REACH * 1.6)) {
      this.wake();
    }
  };

  /** Fait vibrer le fil. */
  private pluck(speed: number): void {
    this.nodes.forEach((node, i) => (node.previousY -= (speed / 60) * Math.sin((i / (NODES - 1)) * Math.PI)));
  }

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
    if (this.isComplete && this.drawn > 0.95 && !this.sparks.nativeElement.childElementCount) {
      this.scatter();
    }
    if (isMoving) {
      this.frame = requestAnimationFrame(this.draw);
    }
  };

  /** Sans animation : le fil est posé à sa place, avec son creux naturel. */
  private settle(): boolean {
    this.drawn = this.goal;
    const tip = this.getTip();
    this.end = this.getHold(tip);
    this.nodes = Array.from({ length: NODES }, (_, i) => this.createNode(tip, i / (NODES - 1)));
    return false;
  }

  private createNode(tip: Point, part: number): Node {
    const sag = Math.sin(part * Math.PI) * Math.hypot(this.end.x - tip.x, this.end.y - tip.y) * 0.16;
    const x = tip.x + (this.end.x - tip.x) * part;
    const y = tip.y + (this.end.y - tip.y) * part + sag;
    return { x, y, previousX: x, previousY: y };
  }

  private move(elapsed: number): boolean {
    const steps = Math.max(1, Math.round(elapsed * 120));
    const dt = elapsed / steps;
    let energy = 0;

    for (let step = 0; step < steps; step++) {
      this.drawn += (this.goal - this.drawn) * Math.min(1, dt * 5);
      const tip = this.getTip();
      const hold = this.getHold(tip);

      if (!this.nodes.length) {
        // Première image : le fil part de la photo et vient se nouer au premier champ.
        this.end = { ...tip };
        this.nodes = Array.from({ length: NODES }, () => ({ ...tip, previousX: tip.x, previousY: tip.y }));
      }
      this.end.x += (hold.x - this.end.x) * Math.min(1, dt * 9);
      this.end.y += (hold.y - this.end.y) * Math.min(1, dt * 9);

      energy = this.moveNodes(tip, dt) + Math.hypot(hold.x - this.end.x, hold.y - this.end.y) + Math.abs(this.goal - this.drawn) * 400;
    }
    return energy > 0.6;
  }

  private moveNodes(tip: Point, dt: number): number {
    const nodes = this.nodes;
    const spacing = (Math.hypot(this.end.x - tip.x, this.end.y - tip.y) * SLACK) / (NODES - 1);
    let fastest = 0;

    for (const node of nodes) {
      const speedX = (node.x - node.previousX) * DRAG;
      const speedY = (node.y - node.previousY) * DRAG;
      node.previousX = node.x;
      node.previousY = node.y;
      node.x += speedX;
      node.y += speedY + GRAVITY * dt * dt;
      if (this.pointer) {
        const distance = Math.hypot(node.x - this.pointer.x, node.y - this.pointer.y);
        if (distance < POINTER_REACH) {
          const push = (1 - distance / POINTER_REACH) * 0.06;
          node.x += this.pointer.dx * push;
          node.y += this.pointer.dy * push;
        }
      }
    }

    for (let pass = 0; pass < 12; pass++) {
      Object.assign(nodes[0], tip);
      Object.assign(nodes[NODES - 1], this.end);
      for (let i = 1; i < NODES; i++) {
        const a = nodes[i - 1];
        const b = nodes[i];
        const length = Math.hypot(b.x - a.x, b.y - a.y) || 1;
        const pull = (length - spacing) / length / 2;
        const x = (b.x - a.x) * pull;
        const y = (b.y - a.y) * pull;
        a.x += x;
        a.y += y;
        b.x -= x;
        b.y -= y;
      }
    }
    Object.assign(nodes[0], tip);
    Object.assign(nodes[NODES - 1], this.end);

    for (const node of nodes) {
      fastest = Math.max(fastest, Math.hypot(node.x - node.previousX, node.y - node.previousY));
    }
    if (this.pointer) {
      this.pointer.dx *= 0.9;
      this.pointer.dy *= 0.9;
    }
    return fastest * 8;
  }

  private render(): void {
    this.heart.nativeElement.setAttribute('transform', `translate(0 ${this.getPhotoShift()})`);
    for (const { nativeElement } of [this.strand, this.mirror]) {
      nativeElement.style.strokeDasharray = `${this.strandLength * this.drawn} ${this.strandLength * 2}`;
      // Un trait de longueur nulle laisserait un point rond au départ.
      nativeElement.style.opacity = this.drawn < 0.002 ? '0' : '1';
    }

    const nodes = this.nodes;
    let path = `M${nodes[0].x.toFixed(1)} ${nodes[0].y.toFixed(1)}`;
    for (let i = 1; i < NODES - 1; i++) {
      const next = nodes[i + 1];
      path += `Q${nodes[i].x.toFixed(1)} ${nodes[i].y.toFixed(1)} ${((nodes[i].x + next.x) / 2).toFixed(1)} ${((nodes[i].y + next.y) / 2).toFixed(1)}`;
    }
    const last = nodes[NODES - 1];
    this.thread.nativeElement.setAttribute('d', `${path}L${last.x.toFixed(1)} ${last.y.toFixed(1)}`);
    this.knot.nativeElement.setAttribute('transform', `translate(${last.x.toFixed(1)} ${last.y.toFixed(1)})`);
  }

  /** Poussière d'or quand le cœur se ferme. */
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
