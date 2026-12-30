import { afterNextRender, DestroyRef, Directive, ElementRef, inject } from '@angular/core';

const hidden = new WeakSet<Element>();
let observer: IntersectionObserver | undefined;

export const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function onIntersect(entries: IntersectionObserverEntry[]): void {
  let order = 0;

  for (const entry of entries) {
    const element = entry.target as HTMLElement;

    if (!entry.isIntersecting && entry.boundingClientRect.top > 0) {
      // Encore plus bas dans la page : caché jusqu'à ce qu'on y arrive.
      hidden.add(element);
      element.style.opacity = '0';
      continue;
    }

    observer?.unobserve(element);

    // Un bloc déjà visible à l'ouverture reste tel quel, pour ne pas clignoter.
    if (hidden.delete(element)) {
      element.style.opacity = '';
      element.animate(
        [{ opacity: 0, translate: '0 26px' }, { opacity: 1, translate: '0 0' }],
        { duration: 620, delay: order++ * 90, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'backwards' },
      );
    }
  }
}

/** Fait monter le bloc en fondu la première fois qu'on arrive dessus en défilant. */
@Directive({
  selector: '[appReveal]',
  standalone: true,
})
export class RevealDirective {
  constructor() {
    const element: HTMLElement = inject(ElementRef).nativeElement;

    afterNextRender(() => {
      if (!('IntersectionObserver' in window) || prefersReducedMotion()) {
        return;
      }

      observer ??= new IntersectionObserver(onIntersect, { rootMargin: '0px 0px -8% 0px' });
      observer.observe(element);
    });

    inject(DestroyRef).onDestroy(() => observer?.unobserve(element));
  }
}
