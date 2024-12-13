import { Component, OnInit, ViewChild, ElementRef } from '@angular/core';
import { MessageService } from '../../services/messages.service';
import { ConversationService } from '../../services/conversations.service';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';


interface ChatItem {
  id: number;
  name: string;
  timestamp: string;
  lastMessage: string;
  unread: number;
  profilFictifId: number;
  isOnline?: boolean;
  messages?: Message[];
}

interface Message {
  id?: number;
  content: string;
  type: 'sent' | 'received';
  timestamp: string;
}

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
  chats: ChatItem[] = [];
  selectedChat: ChatItem | null = null;
  newMessage: string = '';
  currentClientId: number = 1; // Remplacer par l'ID du client connecté

  constructor(
    private messageService: MessageService,
    private conversationService: ConversationService
  ) {
    window.addEventListener('resize', () => {
      this.isMobileView = window.innerWidth <= 768;
      console.log(`Vue mobile mise à jour : ${this.isMobileView}`);
    });
  }

  ngOnInit() {
    console.log('Initialisation du composant Chat');
    this.loadConversations();
  }

  loadConversations() {
    console.log(`Chargement des conversations pour le client ID: ${this.currentClientId}`);
    this.conversationService.getAllConversationByClt(this.currentClientId)
      .subscribe({
        next: (conversations) => {
          console.log(`Conversations chargées : ${conversations.length}`);
          this.chats = conversations.map((conv: any) => ({
            id: conv.id,
            name: `Profil ${conv.profil_fictif_id}`,
            profilFictifId: conv.profil_fictif_id,
            lastMessage: '',
            unread: 0,
            timestamp: conv.updatedAt,
            isOnline: conv.status === 'active',
            messages: []
          }));

          // Charger les messages pour chaque conversation
          this.chats.forEach(chat => this.loadMessagesForChat(chat));
        },
        error: (error) => {
          console.error('Erreur lors du chargement des conversations :', error);
        }
      });
  }

  loadMessagesForChat(chat: ChatItem) {
    console.log(`Chargement des messages pour la conversation ${chat.id}`);
    this.messageService.getAllMessageByClient(this.currentClientId)
      .subscribe({
        next: (messages) => {
          chat.messages = messages
            .filter((msg: any) => msg.conversation_id === chat.id)
            .map((msg: any) => ({
              id: msg.id,
              content: msg.contenu,
              type: msg.expediteur_type === 'client' ? 'sent' : 'received',
              timestamp: msg.createdAt
            }));


          // Mettre à jour le dernier message
          if (chat.messages && chat.messages.length > 0) {

            console.log(`Messages chargés pour la conversation ${chat.id} : ${chat.messages.length}`);

            const lastMsg = chat.messages[chat.messages.length - 1];
            chat.lastMessage = lastMsg.content;
            chat.timestamp = lastMsg.timestamp;
            console.log(`Dernier message mis à jour : ${lastMsg.content}`);
          }
        },
        error: (error) => {
          console.error(`Erreur lors du chargement des messages pour la conversation ${chat.id}:`, error);
        }
      });
  }

  selectChat(chat: ChatItem) {
    console.log(`Conversation sélectionnée : ${chat.id}`);
    this.selectedChat = chat;
    // Marquer tous les messages comme lus
    if (this.selectedChat.messages) {
      this.selectedChat.messages.forEach(msg => {
        if (msg.id) {
          this.messageService.updateMessage(msg.id, { lu: true })
            .subscribe({
              next: () => console.log(`Message ${msg.id} marqué comme lu`),
              error: (error) => console.error(`Erreur lors du marquage du message ${msg.id}:`, error)
            });
        }
      });
    }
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
      profil_fictif_id: this.selectedChat.profilFictifId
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
            timestamp: new Date().toISOString()
          });

          // Mettre à jour le dernier message de la conversation
          this.selectedChat.lastMessage = this.newMessage;
          this.selectedChat.timestamp = new Date().toISOString();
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
}