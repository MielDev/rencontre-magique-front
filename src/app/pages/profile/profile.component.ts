import { Component } from '@angular/core';
import { AuthService } from '../../services/auth.service';
import { CompteFictifService } from '../../services/compte-fictif.service';
import { ActivatedRoute } from '@angular/router';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './profile.component.html',
  styleUrl: './profile.component.css'
})
export class ProfileComponent {

  compte_fictifs: any = null;

  constructor(
    private authService: AuthService,
    private compteFictifService: CompteFictifService,
    private route: ActivatedRoute
  ) {}

    ngOnInit(): void {
      this.fetchCompte_fictifs();
    }

    private fetchCompte_fictifs(): void {
      const id = this.route.snapshot.params['id'];
      console.log('Début de fetchCompte_fictifs');
      this.compteFictifService.getCompte_fictif(id).subscribe({
        next: (data) => {
          console.log('Données reçues:', data);
          this.compte_fictifs = data;
          console.log('this.compte_fictifs', this.compte_fictifs)
        },
        error: (error) => {
          console.error('Erreur lors de la récupération des compte_fictifs', error)
        }
      });
    }

}
