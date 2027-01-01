import { Injectable } from '@angular/core';
import { Subject } from 'rxjs';

export type FilEvent =
  | { type: 'progress'; value: number }
  | { type: 'hold'; element: HTMLElement }
  | { type: 'wait'; isWaiting: boolean }
  | { type: 'refuse' }
  | { type: 'complete'; done: () => void };

/**
 * Le fil d'or de la connexion et de l'inscription : les formulaires disent ce qui se passe,
 * AccesComponent le dessine. Fourni par AccesComponent, donc absent quand l'inscription
 * s'affiche sur l'accueil.
 */
@Injectable()
export class FilService {
  private readonly events = new Subject<FilEvent>();
  readonly events$ = this.events.asObservable();

  /** Part du cœur déjà dessinée, de 0 à 1. Il ne se ferme qu'avec complete(). */
  progress(value: number): void {
    this.events.next({ type: 'progress', value });
  }

  /** Attache le fil au champ en cours. */
  hold(element: HTMLElement | null | undefined): void {
    if (element) {
      this.events.next({ type: 'hold', element });
    }
  }

  wait(isWaiting: boolean): void {
    this.events.next({ type: 'wait', isWaiting });
  }

  refuse(): void {
    this.events.next({ type: 'refuse' });
  }

  /** Ferme le cœur, puis rend la main. */
  complete(): Promise<void> {
    return new Promise(done => this.events.next({ type: 'complete', done }));
  }
}
