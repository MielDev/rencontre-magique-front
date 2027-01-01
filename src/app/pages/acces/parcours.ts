import { Point } from './coeur';

/** Endroit où passe le fil. « at » : hauteur de lecture à laquelle il y arrive. */
export interface Stop extends Point {
  at: number;
  isFlat?: boolean;
  /** Rayon de la boucle faite autour d'un numéro. */
  ring?: number;
}

/** Longueur de fil déroulée quand la lecture atteint un arrêt. */
export interface Mark {
  at: number;
  length: number;
}

/** Le fil avance jusqu'à cette hauteur de l'écran. */
const READING_LINE = 0.7;

/** Relie les arrêts en courbes douces. Le dernier remonte dans un cœur : on y arrive par en dessous. */
export function traceStops(line: SVGPathElement, stops: Stop[]): Mark[] {
  const marks: Mark[] = [{ at: stops[0].at, length: 0 }];
  let path = `M${stops[0].x} ${stops[0].y}`;

  stops.slice(1).forEach((stop, i) => {
    const from = stops[i];
    const dx = stop.x - from.x;
    const dy = stop.y - from.y;
    const isLast = i === stops.length - 2;
    const leave = from.isFlat ? { x: from.x + dx * 0.5, y: from.y } : { x: from.x, y: from.y + dy * 0.5 };
    const reach = isLast ? { x: stop.x - 60, y: stop.y + 70 }
      : stop.isFlat ? { x: stop.x - Math.abs(dx) * 0.5, y: stop.y } : { x: stop.x, y: stop.y - dy * 0.5 };
    path += `C${leave.x} ${leave.y} ${reach.x} ${reach.y} ${stop.x} ${stop.y}`;
    if (stop.ring) {
      const far = stop.isFlat ? { x: stop.x, y: stop.y - stop.ring * 2 } : { x: stop.x + stop.ring * 2, y: stop.y };
      const arc = `A${stop.ring} ${stop.ring} 0 0 0`;
      path += `${arc} ${far.x} ${far.y}${arc} ${stop.x} ${stop.y}`;
    }
    line.setAttribute('d', path);
    marks.push({ at: stop.at, length: line.getTotalLength() });
  });
  return marks;
}

/** Longueur de fil à montrer pour la position de défilement actuelle. */
export function getReadLength(marks: Mark[], host: HTMLElement): number {
  const reading = window.innerHeight * READING_LINE - host.getBoundingClientRect().top;
  const next = marks.findIndex(mark => mark.at > reading);
  if (next === -1) {
    return marks[marks.length - 1].length;
  }
  if (next === 0) {
    return 0;
  }
  const from = marks[next - 1];
  const to = marks[next];
  return from.length + ((to.length - from.length) * (reading - from.at)) / (to.at - from.at);
}
