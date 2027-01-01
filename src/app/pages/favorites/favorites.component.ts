import { Component, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { GuirlandeComponent } from '../../components/guirlande/guirlande.component';
import { ProfileCardComponent, ProfileCardData } from '../../components/profile-card/profile-card.component';
import { AuthService } from '../../services/auth.service';
import { FavoriteService } from '../../services/favorite.service';

@Component({
  selector: 'app-favorites',
  standalone: true,
  imports: [RouterLink, GuirlandeComponent, ProfileCardComponent],
  templateUrl: './favorites.component.html',
  styleUrls: ['../dashboard/dashboard.component.css', './favorites.component.css'],
})
export class FavoritesComponent implements OnInit {
  /** Un profil retiré reste affiché, cœur vide, jusqu'à la prochaine visite : le geste s'annule. */
  profiles: ProfileCardData[] | null = null;
  hasError = false;

  constructor(private favoriteService: FavoriteService, private authService: AuthService) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.hasError = false;
    this.favoriteService.load().subscribe({
      next: profiles => (this.profiles = profiles),
      error: error => {
        if (error?.status === 401) {
          this.authService.handleInvalidSession(error);
          return;
        }
        this.hasError = true;
      },
    });
  }
}
