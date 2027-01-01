export interface Point {
  x: number;
  y: number;
}

/** Carré dans lequel le cœur est dessiné. Le nœud dépasse de 11 % en dessous. */
export interface HeartBox {
  left: number;
  top: number;
  size: number;
}

// Mesures de couple.webp, et milieu des deux visages : le cœur les entoure à toutes les tailles d'écran.
const IMAGE = { width: 1672, height: 941 };
const FACES: Point = { x: 885, y: 330 };
/** Un brin du cœur, dans un carré de 100 : il part du nœud, sous la pointe, et monte par la droite jusqu'au creux. */
const STRAND: [string, ...number[]][] = [
  ['M', 35, 111], ['C', 40, 105, 45, 100, 50, 95],
  ['C', 80, 70, 100, 53, 100, 29], ['C', 100, 11, 87, 0, 73, 0], ['C', 62, 0, 53, 7, 50, 19]
];

/** Temps que met le fil à dessiner le cœur tout seul, en secondes. */
export const DRAW_SECONDS = 2.4;

/** Part du cœur dessinée après ce temps : départ et arrivée en douceur. */
export function getDrawnPart(seconds: number): number {
  const t = Math.min(1, seconds / DRAW_SECONDS);
  return t * t * (3 - 2 * t);
}

/** Tracé SVG d'un des deux brins. L'autre est son reflet. */
export function traceStrand({ left, top, size }: HeartBox, isMirrored = false): string {
  return STRAND.map(([command, ...values]) =>
    command + values.map((value, i) => {
      const share = i % 2 || !isMirrored ? value : 100 - value;
      return ((i % 2 ? top : left) + (share * size) / 100).toFixed(1);
    }).join(' ')).join('');
}

/** Place le cœur autour des visages, là où « object-fit: cover » les a mis, dans le repère de l'image. */
export function placeHeart(image: HTMLImageElement): HeartBox {
  const width = image.clientWidth;
  const height = image.clientHeight;
  const scale = Math.max(width / IMAGE.width, height / IMAGE.height);
  const [alignX, alignY] = getComputedStyle(image).objectPosition.split(' ').map(value => parseFloat(value) / 100);
  const size = Math.min(width * 0.8, height * 0.76, IMAGE.width * 0.42 * scale);
  const middle = (height - IMAGE.height * scale) * alignY + FACES.y * scale;
  return {
    left: (width - IMAGE.width * scale) * alignX + FACES.x * scale - size / 2,
    top: Math.min(Math.max(middle - size * 0.55, 18), height - size * 1.14),
    size
  };
}
