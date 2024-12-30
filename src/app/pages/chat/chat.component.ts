import { Component, OnInit, ViewChild, ElementRef } from '@angular/core';
import { MessageService } from '../../services/messages.service';
import { ConversationService } from '../../services/conversations.service';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Client } from '../../interfaces/client';
import { AuthService } from '../../services/auth.service';
import { ClientService } from '../../services/client.service';
import { ActivatedRoute, RouterModule, Router } from '@angular/router';
import { CompteFictifService } from '../../services/compte-fictif.service';
import { HeartLoaderComponent } from "../heart-loader/heart-loader.component";
import { OrderByPipe } from '../../pipes/order-by.pipe';

interface Conversation {
  id: number;
  Messages: Array<{
    createdAt: string;
    contenu: string;
    // ... autres propriétés des messages
  }>;
  // ... autres propriétés de la conversation
}

@Component({
  selector: 'app-chat',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, HeartLoaderComponent, OrderByPipe],
  templateUrl: './chat.component.html',
  styleUrls: ['./chat.component.css']
})
export class ChatComponent implements OnInit {
  
  @ViewChild('scrollContainer') private scrollContainer!: ElementRef;

  // Chat configuration
  showSidebar: boolean = true;
  // isMobileView: boolean = window.innerWidth <= 768;
 isMobileView: boolean = false;
  // Chat data
  chats: any[] = [];
  conversations!: any;
  selectedChat: any = null; // Assurez-vous qu'il est initialisé à null
  newMessage: string = '';
  currentClientId!: number; // Ajout de la déclaration de currentClientId
  clientInfo: any = {};  // Contient les infos de l'clientistrateur connecté
  clientLog: Client | null = null;  // Les informations détaillées de l'client
  clients: Client[] = [];  // Liste de tous les clientistrateurs
  profilFictifId!: any;
  menuVisible: boolean = false;
  compte_fictifs: any = null;

  isDarkMode: boolean = false;
  isLoading = false;
  
  constructor(
    private messageService: MessageService,
    private conversationService: ConversationService,
    private authService: AuthService,
    private clientService: ClientService,
    private route: ActivatedRoute,
    private compteFictifService: CompteFictifService,
    private router: Router,
  ) {
    // window.addEventListener('resize', () => {
    //   this.isMobileView = window.innerWidth <= 768;
    //   console.log(`Vue mobile mise à jour : ${this.isMobileView}`);
    // });
    this.checkScreenSize();
    window.addEventListener('resize', () => this.checkScreenSize());
  }
  private checkScreenSize() {
    this.isMobileView = window.innerWidth <= 768;
    this.showSidebar = !this.isMobileView;
  }
  ngOnInit() {
    this.isLoading = true; // Démarrer le chargement
    this.clientInfo = this.authService.getUserInfo();  // Récupère les infos de l'utilisateur connecté
    console.log("Récupère les infos de l'utilisateur connecté", this.clientInfo);

    // Récupère la liste de tous les clientistrateurs
    this.clientService.getAllClients().subscribe({
      next: (clients: Client[]) => {
        this.isLoading = false; // Fin du chargement
        this.clients = clients;
        console.log('Liste des clientistrateurs:', this.clients);

        // Trouve l'clientistrateur connecté en comparant les IDs
        this.clientLog = this.clients.find(client => client.id === this.clientInfo?.userId) || null;

        if (this.clientLog) {
          console.log('Client trouvé:', this.clientLog);
          this.currentClientId = this.clientLog.id; // Assigner l'ID du client connecté
          console.log('id du client', this.currentClientId)

          console.log('Initialisation du composant Chat');
          this.loadConversations();

          // Ajout de l'intervalle pour actualiser les conversations et les messages
          this.startAutoRefresh();
        } else {
          console.error('Clientistrateur non trouvé.');
        }
      },
      error: (error) => {
        this.isLoading = false; // Fin du chargement en cas d'erreur
        console.error('Erreur lors de la récupération des clientistrateurs:', error);
      }
    });

 

    this.route.queryParams.subscribe(params => {
      this.profilFictifId = params['profilFictifId'];
      console.log('id du profil fictif envoyé', this.profilFictifId)
      
    });


  }

  private autoRefreshInterval: any;

  private startAutoRefresh() {
    this.autoRefreshInterval = setInterval(() => {
      this.loadConversations();
      if (this.selectedChat) {
        this.loadMessagesForChat(this.selectedChat);
      }
    }, 20000); // 20 secondes
  }

  ngOnDestroy() {
    // Nettoyer l'intervalle pour éviter les fuites de mémoire
    if (this.autoRefreshInterval) {
      clearInterval(this.autoRefreshInterval);
    }
  }

  formatRelativeDate(date: Date | string): string {
    const inputDate = new Date(date);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);
    const beforeYesterday = new Date(today);
    beforeYesterday.setDate(today.getDate() - 2);

    // Réinitialiser les heures pour une comparaison précise des dates
    today.setHours(0, 0, 0, 0);
    yesterday.setHours(0, 0, 0, 0);
    beforeYesterday.setHours(0, 0, 0, 0);
    inputDate.setHours(0, 0, 0, 0);

    if (inputDate.toDateString() === today.toDateString()) {
      return 'Aujourd\'hui';
    } else if (inputDate.toDateString() === yesterday.toDateString()) {
      return 'Hier';
    } else if (inputDate.toDateString() === beforeYesterday.toDateString()) {
      return 'Avant-hier';
    } else {
      // Pour les dates plus anciennes, utiliser un format de date standard
      return this.formatDate(inputDate);
    }
  }

  formatDate(date: Date): string {
    return date.toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  }

  formatTime(dateString: string): string {
    const date = new Date(dateString);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
  }

  sendMessage() {
    // Si aucune conversation n'est sélectionnée
    if (!this.selectedChat) {
      // Vérifiez si le message n'est pas vide
      if (!this.newMessage.trim()) {
        console.log('Envoi de message annulé : message vide');
        return;
      }

      // Récupérez profilFictifId depuis les paramètres de route
      this.route.queryParams.subscribe(params => {
        const profilFictifId = params['profilFictifId'];
        console.log('ID du profil fictif récupéré', profilFictifId);

        if (profilFictifId) {
          const payload = {
            contenu: this.newMessage,
            expediteur_type: 'client',
            expediteur_id: this.currentClientId,
            client_id: this.currentClientId,
            profil_fictif_id: Number(profilFictifId)
          };

          this.messageService.createMessage(
            payload.contenu,
            payload.expediteur_type,
            payload.expediteur_id,
            payload.client_id,
            payload.profil_fictif_id
          ).subscribe({
            next: (newConversation) => {
              console.log('Nouvelle conversation créée et message envoyé', newConversation);

              // Ajoutez la nouvelle conversation à la liste
              if (!this.conversations) {
                this.conversations = [];
              }
              this.conversations.push(newConversation);

              // Sélectionnez automatiquement la nouvelle conversation
              this.selectChat(newConversation);

              // Réinitialisez le message
              this.newMessage = '';
              this.scrollToBottom();
              // Appeler loadConversations après la création du message
              this.loadConversations();
              this.loadMessagesForChat(this.selectedChat);
            },
            error: (error) => {
              console.error('Erreur lors de la création de la conversation:', error);
            }
          });
        } else {
          console.error('Aucun profil fictif trouvé pour créer la conversation');
        }
      });
    } else {
      // Logique existante pour envoyer un message dans une conversation existante
      const payload = {
        contenu: this.newMessage,
        expediteur_type: 'client',
        expediteur_id: this.currentClientId,
        client_id: this.currentClientId,
        profil_fictif_id: this.selectedChat.profil_fictif_id
      };

      this.messageService.createMessage(
        payload.contenu,
        payload.expediteur_type,
        payload.expediteur_id,
        payload.client_id,
        payload.profil_fictif_id
      ).subscribe({
        next: (response) => {
          console.log('Message envoyé avec succès', response);

          if (this.selectedChat?.messages) {
            this.selectedChat.messages.push({
              content: this.newMessage,
              type: 'sent',
              timestamp: this.formatTime(new Date().toISOString())
            });

            this.selectedChat.lastMessage = this.newMessage;
            this.selectedChat.timestamp = this.formatTime(new Date().toISOString());
          }

          this.newMessage = '';
          this.scrollToBottom();
          this.loadConversations(); 
        },
        error: (error) => {
          console.error('Erreur lors de l\'envoi du message :', error);
        }
      });
    }
    this.scrollToBottom();
  }

  
  loadConversations() {
    console.log(`Chargement des conversations pour le client ID: ${this.currentClientId}`);
    this.conversationService.getAllConversationByClt(this.currentClientId)
      .subscribe({
        next: (conversations: Conversation[]) => {
          console.log(`Conversations chargées : ${conversations.length}`);
          this.conversations = conversations.map((conv: Conversation) => ({
            ...conv,
            lastMessage: conv.Messages[0]
          }));
          console.log("cv", this.conversations);
          this.searchConversation();
          this.loadMessagesForChat(this.selectedChat);

        },
        error: (error) => {
          console.error('Erreur lors du chargement des conversations :', error);
        }
      });

  }

  searchConversation() {
    for (let index = 0; index < this.conversations.length; index++) {
      const element = this.conversations[index];
      if (element.profil_fictif_id == this.profilFictifId) {
        this.selectChat(element);
        console.log("elemelmuy", element)
      } else {
        
      }

    } 
  }
  
  loadMessagesForChat(chat: any) {
    // this.isLoading = true; // Démarrer le chargement
    console.log(`Chargement des messages pour la conversation ${chat.id}`);
    this.conversationService.getConversationAndMessagesById(chat.id)
      .subscribe({
        next: (response: any) => {
          this.isLoading = false; // Fin du chargement
          const messages = response.Messages;
          const otherParty = response.ProfilFictif || response.Client;

          // Grouper les messages par date
          const groupedMessages: { [key: string]: { id: number; content: string; type: string; timestamp: string; relativeDate: string; isRead: boolean; }[] } = {};

          chat.messages = messages
            .filter((msg: any) => msg.conversation_id === chat.id)
            .map((msg: any) => {
              const messageDate = new Date(msg.createdAt);
              const relativeDateKey = this.formatRelativeDate(messageDate);

              if (!groupedMessages[relativeDateKey]) {
                groupedMessages[relativeDateKey] = [];
              }

              const formattedMessage = {
                id: msg.id,
                content: msg.contenu,
                type: msg.expediteur_type === 'client' ? 'sent' : 'received',
                timestamp: this.formatTime(msg.createdAt),
                relativeDate: relativeDateKey,
                isRead: msg.lu
              };

              groupedMessages[relativeDateKey].push(formattedMessage);

              return formattedMessage;
            });

          // Trier les messages par horodatage
          chat.messages.sort((a: any, b: any) =>
            new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
          );

          // Transformer les messages groupés en format utilisable
          chat.messageGroups = Object.entries(groupedMessages).map(([date, messages]) => ({
            date,
            messages
          }));

          // Mettre à jour le dernier message
          if (chat.messages && chat.messages.length > 0) {
            const lastMsg = chat.messages[chat.messages.length - 1];
            chat.lastMessage = lastMsg.content;
            chat.timestamp = lastMsg.relativeDate;
          }

          // Attacher les informations de l'autre partie
          chat.otherParty = otherParty;
        },
        error: (error) => {
          this.isLoading = false; // Fin du chargement en cas d'erreur
          console.error(`Erreur lors du chargement des messages pour la conversation ${chat.id}:`, error);
        }
      });
    this.scrollToBottom();
  }
  selectChat(chat: any) {
    this.scrollToBottom();
    this.isLoading = true;
    console.log(`Conversation sélectionnée : ${chat.id}`);
    this.selectedChat = chat;
    if (this.isMobileView) {
      this.showSidebar = false;
      this.scrollToBottom();
    }
    console.log('Contenu de la conversation sélectionnée:', this.selectedChat);
    
    this.loadMessagesForChat(this.selectedChat);
    this.scrollToBottom();
  }


  

  // Fonction pour gérer l'appui sur les touches
  handleKeyPress(event: KeyboardEvent): void {
    const textarea = event.target as HTMLTextAreaElement;

    if (event.key === 'Enter') {
      if (event.shiftKey) {
        // Permettre les sauts de ligne avec Shift+Enter
        return;
      } else {
        // Envoyer le message seulement s'il n'est pas vide
        if (textarea.value.trim().length > 0) {
          event.preventDefault();
          this.sendMessage();
        } else {
          event.preventDefault(); // Empêcher les lignes vides
        }
      }
    }
  }

  searchChats(event: Event) {
    const searchTerm = (event.target as HTMLInputElement).value.toLowerCase();
    console.log(`Recherche de conversations : ${searchTerm}`);
    // Filtrer les conversations basées sur le terme de recherche
    // Implémentation à ajuster selon vos besoins
  }

  backToList() {
    console.log('Retour à la liste des conversations');
    this.selectedChat = null;
    this.showSidebar = true;
  }

  scrollToBottom(): void {
    setTimeout(() => {
      this.scrollContainer.nativeElement.scrollTop = this.scrollContainer.nativeElement.scrollHeight;
    }, 100); // Délai pour s'assurer que le DOM est mis à jour
  }

  refreshPage() {
    // Logique pour rafraîchir la page ou les données
    this.loadConversations(); // Exemple de méthode pour recharger les conversations
  }
  toggleMenu() {
    this.menuVisible = !this.menuVisible;
  }
 
}