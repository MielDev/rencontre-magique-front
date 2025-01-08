import { Component } from '@angular/core';
import { AuthService } from '../../services/auth.service';
import { CompteFictifService } from '../../services/compte-fictif.service';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { HeartLoaderComponent } from "../heart-loader/heart-loader.component";
import { ChatStateService } from '../../services/chat-state.service';
import { ConversationService } from '../../services/conversations.service';
import { Client } from '../../interfaces/client';
import { ClientService } from '../../services/client.service';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, HeartLoaderComponent],
  templateUrl: './profile.component.html',
  styleUrl: './profile.component.css'
})
export class ProfileComponent {

  compte_fictifs: any = null;
  conversation: any;
  clientInfo: any = {};  // Contient les infos de l'clientistrateur connecté
  clientLog: Client | null = null;  // Les informations détaillées de l'client
  clients: Client[] = [];  // Liste de tous les clientistrateurs
  isDarkMode: boolean = false;
  isLoading = false;
  // Filtres

  constructor(
    private authService: AuthService,
    private compteFictifService: CompteFictifService,
    private conversationService: ConversationService,
    private chatStateService: ChatStateService,
    private clientService: ClientService,
    private route: ActivatedRoute,
    private router: Router
  ) {}

    ngOnInit(): void {
      this.fetchCompte_fictifs();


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
  // navigateToChat(profilFictifId: number) {
  //   this.isLoading = true;
  //   this.router.navigate(['/dashboard/chat'], {
  //     queryParams: { profilFictifId: profilFictifId }
  //   }).then(() => {
  //     this.isLoading = false;
  //   });
  // }

  navigateToChat(profilFictifId: number): void {
    this.isLoading = true;

    this.conversationService.createConversation(this.clientLog!.id, profilFictifId).subscribe({
      next: (conversation) => {
        this.conversation = conversation;

        // Stockez les IDs dans le service
        this.chatStateService.setIds(profilFictifId, this.conversation.id);

        // Navigation simple sans queryParams
        this.router.navigate(['/dashboard/chat']);

        this.isLoading = false;
      },
      error: (error) => {
        console.error('Erreur lors de la récupération de la conversation:', error);
        this.isLoading = false;
      },
    });
  }

}
