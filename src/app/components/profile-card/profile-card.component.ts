import { Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HeartBeatDirective } from '../../directives/heart-beat.directive';
import { FavoriteService } from '../../services/favorite.service';

export interface ProfileCardData {
  id: number;
  username: string;
  photo_profil: string | null;
  age: number | null;
  sexe: string | null;
  ville: string | null;
  pays: string | null;
  profession: string | null;
}

@Component({
  selector: 'app-profile-card',
  standalone: true,
  imports: [RouterLink, HeartBeatDirective],
  templateUrl: './profile-card.component.html',
  styleUrl: './profile-card.component.css',
})
export class ProfileCardComponent {
  @Input({ required: true }) profile!: ProfileCardData;

  constructor(readonly favorites: FavoriteService) {}

  get location(): string {
    return [this.profile.ville, this.profile.pays].filter(Boolean).join(', ') || 'Lieu non précisé';
  }

  get defaultPhoto(): string {
    return this.profile.sexe === 'Homme' ? '/img/homme.com.png' : '/img/femme.png';
  }

  /** Remplace une photo introuvable par l'image neutre. */
  useDefaultPhoto(event: Event): void {
    const image = event.target as HTMLImageElement;
    if (!image.src.endsWith(this.defaultPhoto)) {
      image.src = this.defaultPhoto;
    }
  }
}
