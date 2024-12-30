import { Component } from '@angular/core';
import { AuthService } from '../../../services/auth.service';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { Client } from '../../../interfaces/client';
import { ClientService } from '../../../services/client.service';

@Component({
  selector: 'app-header-dash',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './header-dash.component.html',
  styleUrl: './header-dash.component.css'
})
export class HeaderDashComponent {
  isMobileMenuOpen = false;
  clientInfo: any = {};  // Contient les infos de l'clientistrateur connecté
  clientLog: Client | null = null;  // Les informations détaillées de l'client
  clients: Client[] = [];  // Liste de tous les clientistrateurs
  isLoading = false;

  constructor(private authService: AuthService,
    private clientService: ClientService,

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
  }

  onLogout(): void {
    this.authService.logout();
  }

  toggleMobileMenu() {
    this.isMobileMenuOpen = !this.isMobileMenuOpen;
  }

}
