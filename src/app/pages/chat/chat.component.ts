import { Component, OnInit, ViewChild, ElementRef } from '@angular/core';
import { MessageService } from '../../services/messages.service';
import { ConversationService } from '../../services/conversations.service';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Client } from '../../interfaces/client';
import { AuthService } from '../../services/auth.service';
import { ClientService } from '../../services/client.service';

@Component({
  selector: 'app-chat',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './chat.component.html',
  styleUrls: ['./chat.component.css']
})
export class ChatComponent implements OnInit {
  @ViewChild('scrollContainer') scrollContainer!: ElementRef;

  // Chat configuration
  showSidebar: boolean = true;
  isMobileView: boolean = window.innerWidth <= 768;

  // Chat data
  chats: any[] = [];
  conversations!: any;
  selectedChat: any ;
  newMessage: string = '';
  currentClientId!: number; // Ajout de la déclaration de currentClientId
  clientInfo: any = {};  // Contient les infos de l'clientistrateur connecté
  clientLog: Client | null = null;  // Les informations détaillées de l'client
  clients: Client[] = [];  // Liste de tous les clientistrateurs

  constructor(
    private messageService: MessageService,
    private conversationService: ConversationService,
    private authService: AuthService,
    private clientService: ClientService,
  ) {
    window.addEventListener('resize', () => {
      this.isMobileView = window.innerWidth <= 768;
      console.log(`Vue mobile mise à jour : ${this.isMobileView}`);
    });
  }

  ngOnInit() {
    this.clientInfo = this.authService.getUserInfo();  // Récupère les infos de l'utilisateur connecté
    console.log("Récupère les infos de l'utilisateur connecté", this.clientInfo);

    // Récupère la liste de tous les clientistrateurs
    this.clientService.getAllClients().subscribe({
      next: (clients: Client[]) => {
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
        } else {
          console.error('Clientistrateur non trouvé.');
        }
      },
      error: (error) => {
        console.error('Erreur lors de la récupération des clientistrateurs:', error);
      }
    });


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

  loadConversations() {
    console.log(`Chargement des conversations pour le client ID: ${this.currentClientId}`);
    this.conversationService.getAllConversationByClt(this.currentClientId)
      .subscribe({
        next: (conversations) => {
          console.log(`Conversations chargées : ${conversations.length}`);
          this.conversations = conversations;
          console.log("cv", this.conversations);

        },
        error: (error) => {
          console.error('Erreur lors du chargement des conversations :', error);
        }
      });

  }
  
  loadMessagesForChat(chat: any) {
    console.log(`Chargement des messages pour la conversation ${chat.id}`);
    this.conversationService.getConversationAndMessagesById(chat.id)
      .subscribe({
        next: (response: any) => {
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
          console.error(`Erreur lors du chargement des messages pour la conversation ${chat.id}:`, error);
        }
      });
  }
  selectChat(chat: any) {
    console.log(`Conversation sélectionnée : ${chat.id}`);
    this.selectedChat = chat;

    console.log('Contenu de la conversation sélectionnée:', this.selectedChat);
    this.loadMessagesForChat(this.selectedChat);

    this.scrollToBottom();
  }

  sendMessage() {
    if (!this.newMessage.trim() || !this.selectedChat) {
      console.log('Envoi de message annulé : message vide ou aucune conversation sélectionnée');
      return;
    }

    const payload = {
      contenu: this.newMessage,
      expediteur_type: 'client',
      expediteur_id: this.currentClientId,
      client_id: this.currentClientId,
      profil_fictif_id: this.selectedChat.profil_fictif_id
    };

    console.log('Envoi du message :', payload);

    this.messageService.createMessage(
      payload.contenu,
      payload.expediteur_type,
      payload.expediteur_id,
      payload.client_id,
      payload.profil_fictif_id
    ).subscribe({
      next: (response) => {
        console.log('Message envoyé avec succès', response);
        // Ajouter le message à la liste des messages
        if (this.selectedChat?.messages) {
          this.selectedChat.messages.push({
            content: this.newMessage,
            type: 'sent',
            timestamp: this.formatTime(new Date().toISOString())
          });

          // Mettre à jour le dernier message de la conversation
          this.selectedChat.lastMessage = this.newMessage;
          this.selectedChat.timestamp = this.formatTime(new Date().toISOString());
        }

        this.newMessage = '';
        this.scrollToBottom();
      },
      error: (error) => {
        console.error('Erreur lors de l\'envoi du message :', error);
      }
    });
  }

  handleKeyPress(event: KeyboardEvent) {
    if (event.key === 'Enter') {
      console.log('Touche Entrée pressée, envoi du message');
      this.sendMessage();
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
  }

  scrollToBottom() {
    console.log('Scroll vers le bas du conteneur de messages');
    setTimeout(() => {
      if (this.scrollContainer) {
        this.scrollContainer.nativeElement.scrollTop =
          this.scrollContainer.nativeElement.scrollHeight;
        console.log('Scroll effectué');
      }
    }, 100);
  }

  refreshPage() {
    // Logique pour rafraîchir la page ou les données
    this.loadConversations(); // Exemple de méthode pour recharger les conversations
  }
}