import { Component, OnInit, ViewChild, ElementRef, ChangeDetectorRef, Renderer2, OnDestroy } from '@angular/core';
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
import { take } from 'rxjs/internal/operators/take';
import { Subscription } from 'rxjs';
import { ChatStateService } from '../../services/chat-state.service';
import Swal from 'sweetalert2';

interface Conversation {
  id: number;
  Messages: Array<{
    createdAt: string;
    contenu: string;
    expediteur_type: string;  // Ajout de cette propriété
    lu: boolean;

    // ... autres propriétés des messages
  }>;
  lu: boolean;
  // ... autres propriétés de la conversation
}

@Component({
  selector: 'app-chat',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, HeartLoaderComponent, OrderByPipe],
  templateUrl: './chat.component.html',
  styleUrls: ['./chat.component.css']
})
export class ChatComponent implements OnInit, OnDestroy {

  @ViewChild('scrollContainer') private scrollContainer!: ElementRef;

  // Chat configuration
  showSidebar = true;
  // isMobileView: boolean = window.innerWidth <= 768;
  isMobileView = false;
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
  unreadMessageCounts: { [conversationId: number]: number } = {};
  isDarkMode: boolean = false;
  isLoading = false;
  isInputEnabled: boolean = false;
  conversation: any;
  conversationId: any;
  private lastMessageCount: { [conversationId: number]: number } = {};
  private notificationSound: HTMLAudioElement;

  constructor(
    private messageService: MessageService,
    private conversationService: ConversationService,
    private authService: AuthService,
    private clientService: ClientService,
    private route: ActivatedRoute,
    private compteFictifService: CompteFictifService,
    private router: Router,
    private cdr: ChangeDetectorRef,
    private renderer: Renderer2,
    private chatStateService: ChatStateService
  ) {
    // window.addEventListener('resize', () => {
    //   this.isMobileView = window.innerWidth <= 768;
    //   console.log(`Vue mobile mise à jour : ${this.isMobileView}`);
    // });
    this.notificationSound = new Audio('assets/sounds/notif.wav'); // Ajoutez un fichier son dans assets

  }


  private checkScreenSize() {
    const screenWidth = window.innerWidth;
    this.isMobileView = screenWidth <= 768;
    this.showSidebar = !this.isMobileView;
  }

  private onResize(): void {
    this.checkScreenSize();
  }

  private subscriptions = new Subscription();
  // profilFictifId: number | null = null;
  // conversationId: number | null = null;

  ngOnInit() {
    // this.checkScreenSize();
    console.log("isMobileView", this.isMobileView);
    window.addEventListener('resize', this.onResize.bind(this));
    this.updateCoins();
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
      const conversationId = params['conversationId'];
      this.loadConversationById(conversationId);

      console.log('id du profil fictif envoyé', this.profilFictifId)

    });

    this.subscriptions.add(
      this.chatStateService.getProfilFictifId().subscribe(id => {
        if (id) {
          this.profilFictifId = id;
          // Utilisez l'ID comme nécessaire
        }
      })
    );

    this.subscriptions.add(
      this.chatStateService.getConversationId().subscribe(id => {
        if (id) {
          this.conversationId = id;
          // Utilisez l'ID comme nécessaire
        }
      })
    );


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

  private autoRefreshInterval: any;

  private startAutoRefresh() {
    this.autoRefreshInterval = setInterval(() => {
      this.loadConversations();
      if (this.selectedChat) {
        this.loadMessagesForChat(this.selectedChat);
      }
    }, 30000); // 10 secondes
  }

  ngOnDestroy() {
    window.removeEventListener('resize', this.onResize.bind(this));

    // Nettoyer l'intervalle pour éviter les fuites de mémoire
    if (this.autoRefreshInterval) {
      clearInterval(this.autoRefreshInterval);
    }

    // Nettoyez les souscriptions
    this.subscriptions.unsubscribe();
    // Optionnel : effacez les IDs du service
    this.chatStateService.clearIds();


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
    // Vérifier si le message n'est pas vide
    if (!this.newMessage.trim()) {
      Swal.fire({
        icon: 'warning',
        title: 'Message vide',
        text: 'Veuillez saisir un message',
        confirmButtonText: 'OK'
      });
      console.log('Envoi de message annulé : message vide');
      return; // Sortir de la fonction si le message est vide
    }

    // Récupérer les paramètres de la requête, en prenant seulement la première émission
    this.route.queryParams.pipe(
      take(1) // Prend seulement la première émission pour éviter les souscriptions multiples
    ).subscribe(params => {
      // Récupérer l'ID du profil fictif à partir des paramètres ou de la conversation sélectionnée
      const profilFictifId = params['profilFictifId'] || (this.selectedChat?.profil_fictif_id);

      // Vérifier si l'ID du profil fictif est disponible
      if (!profilFictifId) {
        console.error('Aucun profil fictif trouvé pour créer la conversation');
      } else {
        // Continuer le traitement si l'ID du profil fictif est trouvé
        // Initialiser selectedChat si ce n'est pas déjà fait
        if (!this.selectedChat) {
          this.selectedChat = {
            profil_fictif_id: profilFictifId, // ID du profil fictif
            messages: [], // Initialiser la liste des messages
            lastMessage: '', // Dernier message envoyé
            timestamp: '' // Horodatage du dernier message
          };
        } else {
          // Si selectedChat existe déjà, vérifier si l'ID du profil fictif correspond
          if (this.selectedChat.profil_fictif_id !== profilFictifId) {
            console.error('L\'ID du profil fictif ne correspond pas à la conversation sélectionnée.');
            return; // Sortir si l'ID ne correspond pas
          }
        }

        // Vérifier si en mode mobile et activer le main tout en cachant le aside
        if (this.isMobileView) {
          this.showSidebar = false; // Cacher le aside
          // this.activateMainChat(); // Activer le main
        }

        // Préparer le payload pour l'envoi du message
        const payload = {
          contenu: this.newMessage, // Contenu du message
          expediteur_type: 'client', // Type d'expéditeur
          expediteur_id: this.currentClientId, // ID de l'expéditeur
          client_id: this.currentClientId, // ID du client
          profil_fictif_id: profilFictifId // ID du profil fictif
        };

        // Appeler le service pour créer le message
        this.messageService.createMessage(
          payload.contenu,
          payload.expediteur_type,
          payload.expediteur_id,
          payload.client_id,
          payload.profil_fictif_id
        ).subscribe({
          next: (response) => {
            console.log('Message envoyé avec succès', response);

            // Mise à jour des messages dans la conversation sélectionnée
            if (this.selectedChat?.messages) {
              this.selectedChat.messages.push({
                content: this.newMessage, // Ajouter le nouveau message
                type: 'sent', // Indiquer que le message est envoyé
                timestamp: this.formatTime(new Date().toISOString()) // Horodatage du message
              });

              // Mettre à jour le dernier message et son horodatage
              this.selectedChat.lastMessage = this.newMessage;
              this.selectedChat.timestamp = this.formatTime(new Date().toISOString());
            }

            // Nettoyage et mise à jour de l'interface
            this.newMessage = ''; // Réinitialiser le champ de saisie
            this.scrollToBottom(); // Faire défiler vers le bas pour afficher le dernier message
            this.loadConversations(); // Recharger la liste des conversations
            this.loadMessagesForChat(this.selectedChat); // Charger les messages pour le chat sélectionné
            this.updateCoins(); // Mettre à jour les informations du client
          },
          error: (error) => {
            console.error('Erreur lors de l\'envoi du message :', error); // Gérer les erreurs d'envoi
            Swal.fire({
              icon: 'error',
              title: 'Erreur d\'envoi',
              text: error.error?.message || 'Une erreur est survenue lors de l\'envoi du message',
              confirmButtonText: 'OK',
              footer: '<a href="/dashboard/buy-coins">Acheter des coins</a>'
            });
          }
        });
      }
    });
  }


  loadConversations() {
    console.log(`Chargement des conversations pour le client ID: ${this.currentClientId}`);

    this.conversationService.getAllConversationByClt(this.currentClientId)
      .subscribe({
        next: (conversations: Conversation[]) => {
          console.log(`Conversations chargées : ${conversations.length}`);

          // Calculer les badges pour chaque conversation
          conversations.forEach(conv => {
            // Calculer le nombre de messages non lus du modérateur
            const unreadModeratorMessages = conv.Messages.filter(msg =>
              msg.expediteur_type === 'moderateur' && !msg.lu
            ).length;

            // Mettre à jour le compteur pour cette conversation
            this.unreadMessageCounts[conv.id] = unreadModeratorMessages;

            const currentMessageCount = conv.Messages.length;
            const previousMessageCount = this.lastMessageCount[conv.id] || 0;

            if (previousMessageCount > 0 && currentMessageCount > previousMessageCount) {
              const lastMessage = conv.Messages[0];
              if (lastMessage.expediteur_type !== 'client') {
                this.playNotification();
              }
            }

            this.lastMessageCount[conv.id] = currentMessageCount;
          });

          this.conversations = conversations.map((conv: Conversation) => ({
            ...conv,
            lastMessage: conv.Messages[0]
          }));

          console.log("cv", this.conversations);
          this.searchConversation();

          if (this.selectedChat) {
            this.loadMessagesForChat(this.selectedChat);
          }
        },
        error: (error) => {
          console.error('Erreur lors du chargement des conversations :', error);
        }
      });
    this.scrollToBottom();

  }







  loadMessagesForChat(chat: any) {
    this.scrollToBottom();
    // this.isLoading = true; // Démarrer le chargement
    console.log(`Chargement des messages pour la conversation ${chat.id}`);
    this.conversationService.getConversationAndMessagesById(chat.id)
      .subscribe({
        next: (response: any) => {
          this.isLoading = false; // Fin du chargement
          const messages = response.Messages;
          console.log("message de la conversation sélectionner", messages)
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
          this.scrollToBottom();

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
          this.scrollToBottom();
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
    this.scrollToBottom(); // Faire défiler vers le bas pour afficher le dernier message
    this.isLoading = true; // Indiquer que le chargement est en cours
    console.log(`Conversation sélectionnée : ${chat.id}`); // Afficher l'ID de la conversation sélectionnée
    this.selectedChat = chat; // Définir la conversation sélectionnée

    // Si l'affichage est en mode mobile, masquer la barre latérale
    console.log("coco", this.isMobileView)
    this.checkScreenSize()
    // if (this.isMobileView) {
    //   this.isMobileView = true;  
    //   this.scrollToBottom(); // Faire défiler vers le bas pour afficher le dernier message
    // }

    console.log('Contenu de la conversation sélectionnée:', this.selectedChat); // Afficher le contenu de la conversation sélectionnée

    this.loadMessagesForChat(this.selectedChat); // Charger les messages pour la conversation sélectionnée
    this.scrollToBottom(); // Faire défiler vers le bas après le chargement des messages

    // Marquer les messages comme lus
    // this.messageService.updateMessage(chat.id, { lu: true }).subscribe({
    //   next: () => {
    //     // Mettre à jour l'état des messages dans le composant
    //     if (this.selectedChat.messages) {
    //       this.selectedChat.messages = this.selectedChat.messages.map((message: any) => ({
    //         ...message,
    //         lu: true
    //       }));
    //     }
    //   },
    //   error: (error) => {
    //     console.error('Erreur lors du marquage des messages comme lus:', error);
    //   }
    // });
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


  // Méthode pour charger une conversation par ID
  loadConversationById(id: number): void {
    this.conversationService.getConversationById(id).subscribe({
      next: (data) => {
        console.log('Conversation récupérée avec succès:', data);
        this.conversation = data;
        this.selectChat(this.conversation)
        this.scrollToBottom();

      },
      error: (error) => {
        console.error('Erreur lors de la récupération de la conversation:', error);
      },
    });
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
    if (this.isMobileView) {
      this.showSidebar = true;
      this.selectedChat = null;
    }
  }

  scrollToBottom(): void {
    this.cdr.detectChanges(); // Forcer la détection des changements
    setTimeout(() => {
      if (this.scrollContainer && this.scrollContainer.nativeElement) {
        this.scrollContainer.nativeElement.scrollTop = this.scrollContainer.nativeElement.scrollHeight;
      }
    }, 100);
  }
  refreshPage() {
    // Logique pour rafraîchir la page ou les données
    this.loadConversations(); // Exemple de méthode pour recharger les conversations
  }
  toggleMenu() {
    this.menuVisible = !this.menuVisible;
  }

  checkMobileView() {
    this.isMobileView = window.innerWidth < 768; // Ajustez la largeur selon vos besoins
  }

  // Ajouter cette nouvelle méthode
  private playNotification(): void {
    this.notificationSound.play().catch(error => {
      console.error('Erreur lors de la lecture du son:', error);
    });
  }

}