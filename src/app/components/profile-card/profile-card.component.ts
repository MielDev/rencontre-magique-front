import { Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HeartBeatDirective } from '../../directives/heart-beat.directive';
import { FavoriteService } from '../../services/favorite.service';
import { NoeudComponent } from '../noeud/noeud.component';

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
  imports: [RouterLink, HeartBeatDirective, NoeudComponent],
  templateUrl: './profile-card.component.html',
  styleUrl: './profile-card.component.css',
})
export class ProfileCardComponent {
  @Input({ required: true }) profile!: ProfileCardData;

  constructor(readonly favorites: FavoriteService) {}

  get details(): string {
    const place = [this.profile.ville, this.profile.pays].filter(Boolean).join(', ') || 'Lieu non précisé';
    return [place, this.profile.profession].filter(Boolean).join(' · ');
  }

  get defaultPhoto(): string {
    // Selon le formulaire d'origine : « Homme », « homme » ou « Masculin ».
    return /^[hm]/i.test(this.profile.sexe ?? '') ? '/img/homme.com.png' : '/img/femme.png';
  }

  /** Remplace une photo introuvable par l'image neutre. */
  useDefaultPhoto(event: Event): void {
    const image = event.target as HTMLImageElement;
    if (!image.src.endsWith(this.defaultPhoto)) {
      image.src = this.defaultPhoto;
    }
  }
}
