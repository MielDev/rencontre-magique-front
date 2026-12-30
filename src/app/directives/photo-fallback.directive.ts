import { Directive, HostListener } from '@angular/core';

const NEUTRAL_PHOTO = '/icons/icon-192.png';

/** Affiche l'emblème du site quand une photo est introuvable. */
@Directive({
  selector: 'img[appPhotoFallback]',
  standalone: true,
})
export class PhotoFallbackDirective {
  @HostListener('error', ['$event'])
  useNeutralPhoto(event: Event): void {
    const image = event.target as HTMLImageElement;

    if (!image.src.endsWith(NEUTRAL_PHOTO)) {
      image.src = NEUTRAL_PHOTO;
    }
  }
}
