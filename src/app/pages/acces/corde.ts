import { Point } from './coeur';

interface Node extends Point {
  previousX: number;
  previousY: number;
}

const NODES = 22;
const GRAVITY = 1500;
const DRAG = 0.985;
const POINTER_REACH = 42;

/** Un fil souple tendu entre deux points. La souris le pousse. */
export class Rope {
  private nodes: Node[] = [];
  private pointer: (Point & { dx: number; dy: number }) | null = null;
  end: Point = { x: 0, y: 0 };

  /** @param slack longueur du fil par rapport à la distance entre ses deux bouts */
  constructor(private readonly slack = 1.1) {}

  get isPlaced(): boolean {
    return this.nodes.length > 0;
  }

  /** Renvoie vrai si la souris est assez près pour faire bouger le fil. */
  followPointer(point: Point): boolean {
    const last = this.pointer ?? point;
    this.pointer = { ...point, dx: point.x - last.x, dy: point.y - last.y };
    return this.nodes.some(node => Math.hypot(node.x - point.x, node.y - point.y) < POINTER_REACH * 1.6);
  }

  /** Pose le fil d'un coup, avec son creux naturel. */
  place(start: Point, end: Point): void {
    const sag = Math.hypot(end.x - start.x, end.y - start.y) * 0.16;
    this.end = { ...end };
    this.nodes = Array.from({ length: NODES }, (_, i) => {
      const part = i / (NODES - 1);
      const x = start.x + (end.x - start.x) * part;
      const y = start.y + (end.y - start.y) * part + Math.sin(part * Math.PI) * sag;
      return { x, y, previousX: x, previousY: y };
    });
  }

  /** Fait vibrer le fil. */
  pluck(speed: number): void {
    this.nodes.forEach((node, i) => (node.previousY -= (speed / 60) * Math.sin((i / (NODES - 1)) * Math.PI)));
  }

  /** Avance d'un pas. Renvoie l'agitation restante : proche de zéro, le fil est au repos. */
  step(start: Point, goal: Point, dt: number): number {
    if (!this.isPlaced) {
      this.place(start, start);
    }
    this.end.x += (goal.x - this.end.x) * Math.min(1, dt * 9);
    this.end.y += (goal.y - this.end.y) * Math.min(1, dt * 9);

    for (const node of this.nodes) {
      const speedX = (node.x - node.previousX) * DRAG;
      const speedY = (node.y - node.previousY) * DRAG;
      node.previousX = node.x;
      node.previousY = node.y;
      node.x += speedX;
      node.y += speedY + GRAVITY * dt * dt;
      this.push(node);
    }
    this.tighten(start);

    if (this.pointer) {
      this.pointer.dx *= 0.9;
      this.pointer.dy *= 0.9;
    }
    const fastest = Math.max(...this.nodes.map(node => Math.hypot(node.x - node.previousX, node.y - node.previousY)));
    return fastest * 8 + Math.hypot(goal.x - this.end.x, goal.y - this.end.y);
  }

  toPath(): string {
    const write = ({ x, y }: Point) => `${x.toFixed(1)} ${y.toFixed(1)}`;
    const middle = (a: Point, b: Point) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
    const curves = this.nodes.slice(1, -1).map((node, i) => `Q${write(node)} ${write(middle(node, this.nodes[i + 2]))}`);
    return `M${write(this.nodes[0])}${curves.join('')}L${write(this.end)}`;
  }

  private push(node: Node): void {
    if (!this.pointer) {
      return;
    }
    const distance = Math.hypot(node.x - this.pointer.x, node.y - this.pointer.y);
    if (distance < POINTER_REACH) {
      const force = (1 - distance / POINTER_REACH) * 0.06;
      node.x += this.pointer.dx * force;
      node.y += this.pointer.dy * force;
    }
  }

  /** Garde la longueur du fil et ses deux bouts attachés. */
  private tighten(start: Point): void {
    const nodes = this.nodes;
    const last = nodes[NODES - 1];
    const spacing = (Math.hypot(this.end.x - start.x, this.end.y - start.y) * this.slack) / (NODES - 1);

    for (let pass = 0; pass < 12; pass++) {
      Object.assign(nodes[0], start);
      Object.assign(last, this.end);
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
    Object.assign(nodes[0], start);
    Object.assign(last, this.end);
  }
}
