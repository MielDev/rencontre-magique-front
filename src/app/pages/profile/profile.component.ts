import { Component } from '@angular/core';
import { AuthService } from '../../services/auth.service';
import { CompteFictifService } from '../../services/compte-fictif.service';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { HeartLoaderComponent } from "../heart-loader/heart-loader.component";

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, HeartLoaderComponent],
  templateUrl: './profile.component.html',
  styleUrl: './profile.component.css'
})
export class ProfileComponent {

  compte_fictifs: any = null;

  isDarkMode: boolean = false;
  isLoading = false;
  // Filtres

  constructor(
    private authService: AuthService,
    private compteFictifService: CompteFictifService,
    private route: ActivatedRoute,
    private router: Router
  ) {}

    ngOnInit(): void {
      this.fetchCompte_fictifs();
    }

    private fetchCompte_fictifs(): void {
      const id = this.route.snapshot.params['id'];
      console.log('Début de fetchCompte_fictifs');
      this.isLoading = true;
      
      this.compteFictifService.getCompte_fictif(id).subscribe({
        next: (data) => {
          console.log('Données reçues:', data);
          this.compte_fictifs = data;
          console.log('this.compte_fictifs', this.compte_fictifs);
          this.isLoading = false;
        },
        error: (error) => {
          console.error('Erreur lors de la récupération des compte_fictifs', error);
          this.isLoading = false;
        }
      });
    }
  navigateToChat(profilFictifId: number) {
    this.isLoading = true;
    this.router.navigate(['/dashboard/chat'], {
      queryParams: { profilFictifId: profilFictifId }
    }).then(() => {
      this.isLoading = false;
    });
  }

}
