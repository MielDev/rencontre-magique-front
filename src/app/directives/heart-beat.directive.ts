import { Directive, ElementRef, inject } from '@angular/core';
import { prefersReducedMotion } from './reveal.directive';

/** Fait battre l'icône du bouton quand on clique dessus. */
@Directive({
  selector: 'button[appHeartBeat]',
  standalone: true,
  host: { '(click)': 'beat()' },
})
export class HeartBeatDirective {
  private readonly button: HTMLElement = inject(ElementRef).nativeElement;

  beat(): void {
    if (!prefersReducedMotion()) {
      this.button.querySelector('i')?.animate(
        { scale: [1, 1.45, 0.92, 1.18, 1] },
        { duration: 520, easing: 'ease-out' },
      );
    }
  }
}
