import { Component, OnInit, OnDestroy } from '@angular/core';
import { AuthService } from '../../../services/auth.service';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { Client } from '../../../interfaces/client';
import { ClientService } from '../../../services/client.service';

@Component({
  selector: 'app-header-dash',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './header-dash.component.html',
  styleUrl: './header-dash.component.css'
})
export class HeaderDashComponent implements OnInit, OnDestroy {
  isMobileMenuOpen = false;
  clientInfo: any = {};  // Contient les infos de l'clientistrateur connecté
  clientLog: Client | null = null;  // Les informations détaillées de l'client
  clients: Client[] = [];  // Liste de tous les clientistrateurs
  isLoading = false;
  private intervalId: any;

  constructor(private authService: AuthService,
    private clientService: ClientService,
    private router: Router
  ) { }

  ngOnInit() {
    this.isLoading = true; // Début du chargement
    this.clientInfo = this.authService.getUserInfo();

    this.clientService.getAllClients().subscribe({
      next: (clients: Client[]) => {
        this.clients = clients;
        this.clientLog = this.clients.find(client => client.id === this.clientInfo?.userId) || null;
        this.isLoading = false; // Fin du chargement
      },
      error: (error) => {
        console.error('Erreur lors de la récupération des clientistrateurs:', error);
        this.isLoading = false; // Fin du chargement en cas d'erreur
      }
    });

    this.updateCoins();
    this.intervalId = setInterval(() => this.updateCoins(), 5000); // Actualise toutes les 10 secondes
  }

  ngOnDestroy() {
    clearInterval(this.intervalId); // Nettoie l'intervalle lors de la destruction du composant
  }

  updateCoins() {
    if (this.clientLog) { // Vérifie si clientLog est défini
      this.clientService.getClientById(this.clientLog.id.toString()).subscribe({
        next: (updatedClient: Client) => {
          this.clientLog = updatedClient; // Met à jour clientLog avec les données les plus récentes
          console.log('Client log mis à jour:', this.clientLog); // Affiche les informations mises à jour du client
        },
        error: (error) => {
          console.error('Erreur lors de la mise à jour du client log:', error);
        }
      });
    } else {
      console.error('Aucun client log disponible pour afficher les coins.');
    }
  }

  onLogout(): void {
    // Retire le token du local storage et du session storage
    localStorage.removeItem('token');  // Retire le token du local storage
    sessionStorage.removeItem('token'); // {{ edit_1 }} Retire le token du session storage

    // Redirige vers la racine
    this.router.navigate(['/']);  // Assurez-vous d'importer Router dans le constructeur
  }

  toggleMobileMenu() {
    this.isMobileMenuOpen = !this.isMobileMenuOpen;
  }

}
