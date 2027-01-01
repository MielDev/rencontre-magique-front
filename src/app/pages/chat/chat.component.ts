import { PhotoFallbackDirective } from '../../directives/photo-fallback.directive';
import { Component, OnDestroy, OnInit, ViewChild, ElementRef, ChangeDetectorRef, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { Subscription, take } from 'rxjs';
import Swal from 'sweetalert2';

import { environment } from '../../environments/environment';
import { MessageService } from '../../services/messages.service';
import { ConversationService } from '../../services/conversations.service';
import { AuthService } from '../../services/auth.service';
import { ClientService } from '../../services/client.service';
import { ChatStateService } from '../../services/chat-state.service';
import { CompteFictifService } from '../../services/compte-fictif.service';
import { ChatRealtimeService, RealtimeMessageEvent, RealtimeTypingEvent } from '../../services/chat-realtime.service';
import { Client } from '../../interfaces/client';
import { NotificationService } from '../../services/notification.service';
import { PaymentService } from '../../services/payment.service';
import { SettingsService } from '../../services/settings.service';
import { ProfileBlockService } from '../../services/profile-block.service';
import { FilConversationComponent } from '../../components/fil-conversation/fil-conversation.component';

interface ApiMessage {
  id: number;
  contenu: string;
  expediteur_type: string;
  expediteur_id?: number;
  conversation_id: number;
  lu?: boolean;
  createdAt: string;
  updatedAt?: string;
}

interface UiMessage {
  id: number | string;
  content: string;
  type: 'sent' | 'received';
  timestamp: string;
  relativeDate: string;
  isRead: boolean;
  createdAt: string;
  pending?: boolean;
  /** Vient d'arriver pendant que la conversation est ouverte. */
  isNew?: boolean;
}

interface MessageGroup {
  date: string;
  messages: UiMessage[];
}

interface ChatConversation {
  id: number;
  client_id?: number;
  profil_fictif_id: number;
  ProfilFictif?: any;
  Client?: any;
  Messages?: ApiMessage[];
  messages?: UiMessage[];
  messageGroups?: MessageGroup[];
  lastMessage?: ApiMessage | UiMessage | string;
  otherParty?: any;
  isDraft?: boolean;
  isArchived?: boolean;
}

@Component({
  selector: 'app-chat',
  standalone: true,
  imports: [PhotoFallbackDirective, CommonModule, FormsModule, RouterModule, FilConversationComponent],
  templateUrl: './chat.component.html',
  styleUrls: ['./chat.component.css']
})
export class ChatComponent implements OnInit, OnDestroy {
  @ViewChild('scrollContainer') private scrollContainer?: ElementRef<HTMLDivElement>;
  @ViewChild('messageTextarea') private messageTextarea?: ElementRef<HTMLTextAreaElement>;

  showSidebar = true;
  isMobileView = false;
  isLoading = false;

  conversations: ChatConversation[] = [];
  selectedChat: ChatConversation | null = null;
  newMessage = '';
  /** Texte commencé pour chaque profil : il ne doit jamais partir à quelqu'un d'autre. */
  private readonly drafts = new Map<number, string>();
  /** Un message est arrivé plus bas pendant la relecture. */
  hasUnseenMessage = false;
  isEmojiPickerOpen = false;
  conversationSearchTerm = '';
  showArchived = false;
  private readonly settings = inject(SettingsService);
  /** null tant que la limite n'est pas connue : le serveur la vérifie de toute façon. */
  readonly maxMessageLength = computed(() => this.settings.settings()?.maxMessageLength ?? null);
  /** Prix d'un message en jetons, ou null tant qu'il n'est pas connu. */
  messageCost: number | null = null;
  readonly emojiOptions = [
    '\u{1F600}',
    '\u{1F60A}',
    '\u{1F609}',
    '\u{1F970}',
    '\u{1F60D}',
    '\u{1F618}',
    '\u{1F602}',
    '\u{1F914}',
    '\u{1F44B}',
    '\u{1F44D}',
    '\u{1F44C}',
    '\u{1F64F}',
    '\u{1F525}',
    '\u{1F339}',
    '\u{1F49D}',
    '\u2764\uFE0F',
    '\u2728',
    '\u{1F31F}'
  ];

  currentClientId = 0;
  clientInfo: any = {};
  clientLog: Client | null = null;
  profilFictifId: number | null = null;
  conversationId: number | null = null;

  unreadMessageCounts: Record<number, number> = {};
  typingConversationIds: Record<number, boolean> = {};
  typingProfileIds: Record<number, boolean> = {};

  private autoRefreshInterval?: ReturnType<typeof setInterval>;
  private notificationSound = new Audio('assets/sounds/notif.wav');
  private subscriptions = new Subscription();
  private realtimeDisconnect?: () => void;
  private readonly resizeHandler = () => this.checkScreenSize();
  private readonly typingResetDelay = 5200;
  private typingTimeouts = new Map<string, ReturnType<typeof setTimeout>>();

  constructor(
    private messageService: MessageService,
    private conversationService: ConversationService,
    private authService: AuthService,
    private clientService: ClientService,
    private route: ActivatedRoute,
    private router: Router,
    private chatStateService: ChatStateService,
    private compteFictifService: CompteFictifService,
    private chatRealtimeService: ChatRealtimeService,
    private cdr: ChangeDetectorRef,
    private profileBlockService: ProfileBlockService,
    private paymentService: PaymentService,
    private notificationService: NotificationService
  ) {}

  ngOnInit(): void {
    this.checkScreenSize();
    window.addEventListener('resize', this.resizeHandler);
    this.clientInfo = this.authService.getUserInfo();

    this.subscriptions.add(
      this.route.queryParams.subscribe(params => {
        const profileId = Number(params['profilFictifId']);
        const conversationId = Number(params['conversationId']);

        this.profilFictifId = Number.isFinite(profileId) && profileId > 0 ? profileId : null;
        this.conversationId = Number.isFinite(conversationId) && conversationId > 0 ? conversationId : null;
        this.selectInitialConversation();
      })
    );

    this.subscriptions.add(
      this.chatStateService.getProfilFictifId().subscribe(id => {
        if (id) {
          this.profilFictifId = Number(id);
          this.selectInitialConversation();
        }
      })
    );

    this.subscriptions.add(
      this.chatStateService.getConversationId().subscribe(id => {
        if (id) {
          this.conversationId = Number(id);
          this.selectInitialConversation();
        }
      })
    );

    this.loadMessageCost();
    this.loadCurrentClient();
  }

  ngOnDestroy(): void {
    window.removeEventListener('resize', this.resizeHandler);

    if (this.autoRefreshInterval) {
      clearInterval(this.autoRefreshInterval);
    }

    this.realtimeDisconnect?.();
    this.subscriptions.unsubscribe();
    this.clearTypingTimeouts();
    this.chatStateService.clearIds();
  }

  private loadMessageCost(): void {
    this.paymentService.getPacks().pipe(take(1)).subscribe({
      next: ({ messageCost }) => (this.messageCost = messageCost ?? null),
      error: error => console.error('Coût par message indisponible:', error)
    });
  }

  getCostLabel(): string {
    const cost = this.messageCost;
    if (cost === null) {
      return 'Chaque message envoyé utilise des jetons.';
    }
    if (cost === 0) {
      return 'L’envoi de messages est gratuit.';
    }

    const balance = Number(this.clientLog?.jeton || 0);
    const price = `Ce message coûte ${this.formatTokens(cost)}.`;
    return balance >= cost
      ? `${price} Il vous en restera ${balance - cost}.`
      : `${price} Il vous en manque ${cost - balance}.`;
  }

  get lacksTokens(): boolean {
    return this.messageCost !== null && Number(this.clientLog?.jeton || 0) < this.messageCost;
  }

  private formatTokens(count: number): string {
    return `${count} jeton${count > 1 ? 's' : ''}`;
  }

  private loadCurrentClient(): void {
    this.isLoading = true;
    this.clientService.getCurrentClient().subscribe({
      next: (client: Client) => {
        this.isLoading = false;
        this.clientLog = client;
        this.currentClientId = client.id;
        this.loadConversations(true);
        this.startAutoRefresh();
        this.connectRealtime();
      },
      error: error => {
        this.isLoading = false;
        if (this.authService.handleInvalidSession(error)) {
          return;
        }
        console.error('Erreur lors de la recuperation du client:', error);
      }
    });
  }

  private connectRealtime(): void {
    this.realtimeDisconnect?.();
    this.realtimeDisconnect = this.chatRealtimeService.connect(
      event => this.handleRealtimeMessage(event),
      () => undefined,
      event => this.handleRealtimeTyping(event)
    );
  }

  private handleRealtimeMessage(event: RealtimeMessageEvent): void {
    if (Number(event.clientId) !== Number(this.currentClientId)) {
      return;
    }

    const isOpenConversation = this.selectedChat?.id === Number(event.conversationId);
    this.loadConversations(false);

    if (isOpenConversation && this.selectedChat) {
      this.loadMessagesForChat(this.selectedChat, false);
    }

    if (event.message?.expediteur_type !== 'client') {
      this.playNotification();
      void this.notificationService.refresh();
    }
  }

  private handleRealtimeTyping(event: RealtimeTypingEvent): void {
    if (Number(event.clientId) !== Number(this.currentClientId) || event.senderType === 'client') {
      return;
    }

    const conversationId = Number(event.conversationId);
    const profilFictifId = Number(event.profilFictifId);

    if (!conversationId && !profilFictifId) {
      return;
    }

    this.setTypingState(conversationId, profilFictifId, Boolean(event.isTyping));

    if (event.isTyping && this.isTypingForSelectedChat()) {
      this.scrollToBottom();
    }

    this.cdr.detectChanges();
  }

  private startAutoRefresh(): void {
    if (this.autoRefreshInterval) {
      clearInterval(this.autoRefreshInterval);
    }

    this.autoRefreshInterval = setInterval(() => {
      this.loadConversations(false);
      if (this.selectedChat?.id) {
        this.loadMessagesForChat(this.selectedChat, false);
      }
    }, 12000);
  }

  private checkScreenSize(): void {
    this.isMobileView = window.innerWidth <= 820;
    if (!this.isMobileView) {
      this.showSidebar = true;
    }
  }

  updateCoins(): void {
    if (!this.clientLog) {
      return;
    }

    this.clientService.getCurrentClient().subscribe({
      next: (updatedClient: Client) => {
        this.clientLog = updatedClient;
      },
      error: error => {
        if (this.authService.handleInvalidSession(error)) {
          return;
        }
        console.error('Erreur lors de la mise a jour des jetons:', error);
      }
    });
  }

  loadConversations(showLoader = false): void {
    if (!this.currentClientId) {
      return;
    }

    if (showLoader) {
      this.isLoading = true;
    }

    this.conversationService.getAllConversationByClt(this.currentClientId).subscribe({
      next: (conversations: ChatConversation[]) => {
        this.isLoading = false;
        this.unreadMessageCounts = {};
        this.conversations = conversations
          .map(conversation => this.normalizeConversation(conversation))
          .sort((a, b) => this.getLastMessageDate(b).getTime() - this.getLastMessageDate(a).getTime());

        this.selectInitialConversation();

        if (this.selectedChat?.id) {
          const refreshed = this.conversations.find(conversation => conversation.id === this.selectedChat?.id);
          if (refreshed) {
            this.selectedChat = {
              ...refreshed,
              messages: this.selectedChat.messages,
              messageGroups: this.selectedChat.messageGroups
            };
          }
        }
      },
      error: error => {
        this.isLoading = false;
        console.error('Erreur lors du chargement des conversations:', error);
      }
    });
  }

  loadMessagesForChat(chat: ChatConversation, showLoader = true): void {
    if (!chat?.id) {
      return;
    }

    if (showLoader) {
      this.isLoading = true;
    }

    this.conversationService.getConversationAndMessagesById(chat.id).subscribe({
      next: (response: ChatConversation) => {
        this.isLoading = false;
        // Réponse arrivée trop tard : la personne a ouvert une autre conversation ou est revenue à la liste.
        if (this.selectedChat?.id !== chat.id) {
          return;
        }
        const previous = this.selectedChat.messages;
        const rawMessages = response.Messages || [];
        const hasUnreadMessages = rawMessages.some(message =>
          message.expediteur_type === 'moderateur' && !message.lu
        );
        const messages = rawMessages
          .filter(message => Number(message.conversation_id) === Number(chat.id))
          .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
          .map(message => this.mapApiMessage(message));
        if (previous) {
          const known = new Set(previous.map(message => message.id));
          messages.forEach(message => (message.isNew = message.type === 'received' && !known.has(message.id)));
          messages.push(...previous.filter(message => message.pending));
        }
        const hasNews = !previous || messages.length > previous.length;
        const isAtBottom = this.isNearBottom();

        const hydratedChat: ChatConversation = {
          ...chat,
          ...response,
          messages,
          messageGroups: this.buildMessageGroups(messages),
          otherParty: response.ProfilFictif || response.Client
        };

        this.selectedChat = hydratedChat;
        this.syncConversationPreview(hydratedChat);
        if (hasUnreadMessages) {
          this.markConversationAsRead(chat.id);
        }
        // Quelqu'un qui relit d'anciens messages garde sa place.
        if (!previous || (hasNews && isAtBottom)) {
          this.scrollToBottom();
        } else if (messages.some(message => message.isNew && !message.pending)) {
          this.hasUnseenMessage = true;
        }
      },
      error: error => {
        this.isLoading = false;
        console.error(`Erreur lors du chargement de la conversation ${chat.id}:`, error);
      }
    });
  }

  selectChat(chat: ChatConversation): void {
    if (chat.id !== this.selectedChat?.id || !chat.id) {
      this.keepDraft();
      this.selectedChat = chat;
      this.newMessage = this.drafts.get(Number(chat.profil_fictif_id)) ?? '';
      this.hasUnseenMessage = false;
      this.fitTextarea();
    }
    this.isEmojiPickerOpen = false;
    this.conversationId = chat.id || null;
    this.profilFictifId = chat.profil_fictif_id || null;

    if (this.isMobileView) {
      this.showSidebar = false;
    }

    if (chat.id) {
      this.loadMessagesForChat(chat);
    }
  }

  sendMessage(): void {
    const content = this.newMessage.trim();
    const profilId = this.selectedChat?.profil_fictif_id || this.profilFictifId;

    if (!content) {
      return;
    }

    if (!profilId || !this.currentClientId) {
      Swal.fire({
        icon: 'warning',
        title: 'Conversation introuvable',
        text: "Sélectionnez un profil avant d'envoyer un message.",
        confirmButtonText: 'OK'
      });
      return;
    }

    const optimisticMessage: UiMessage = {
      id: `pending-${Date.now()}`,
      content,
      type: 'sent',
      timestamp: this.formatTime(new Date().toISOString()),
      relativeDate: this.formatRelativeDate(new Date()),
      isRead: false,
      createdAt: new Date().toISOString(),
      pending: true,
      isNew: true
    };

    this.newMessage = '';
    this.fitTextarea();
    this.isEmojiPickerOpen = false;
    this.appendLocalMessage(optimisticMessage);

    this.messageService.createMessage(
      content,
      'client',
      this.currentClientId,
      this.currentClientId,
      profilId,
      this.messageCost ?? undefined
    ).subscribe({
      next: () => {
        // Enregistré : la version du serveur va le remplacer.
        optimisticMessage.pending = false;
        this.loadConversations(false);
        this.reloadSelectedConversationAfterSend(profilId);
        this.updateCoins();
        this.clientService.balanceChanged$.next();
      },
      error: error => {
        this.removePendingMessage(optimisticMessage.id);
        if (Number(this.selectedChat?.profil_fictif_id) === Number(profilId)) {
          this.newMessage = content;
          this.fitTextarea();
        } else {
          // La personne est déjà dans une autre conversation : le texte l'attendra dans la bonne.
          this.drafts.set(Number(profilId), content);
        }
        if (error.status === 409) {
          this.loadMessageCost();
        }
        this.showSendMessageError(error);
      }
    });
  }

  async blockSelectedProfile(): Promise<void> {
    const chat = this.selectedChat;
    const profileId = Number(chat?.profil_fictif_id);
    if (!chat || !profileId) {
      return;
    }

    if (!await this.profileBlockService.confirmAndBlock(profileId, this.getConversationName(chat))) {
      return;
    }

    this.conversations = this.conversations.filter(item => Number(item.profil_fictif_id) !== profileId);
    this.closeSelectedChat();
    void this.notificationService.refresh();
  }

  /** Une conversation archivée revient d'elle-même à son prochain message. */
  toggleArchive(): void {
    const chat = this.selectedChat;
    if (!chat?.id) {
      return;
    }

    const archived = !chat.isArchived;
    this.conversationService.setArchived(chat.id, archived).pipe(take(1)).subscribe({
      next: () => {
        this.conversations = this.conversations.map(item =>
          item.id === chat.id ? { ...item, isArchived: archived } : item
        );
        if (this.selectedChat?.id !== chat.id) {
          return;
        }
        if (archived) {
          this.closeSelectedChat();
        } else {
          this.selectedChat.isArchived = false;
          this.showArchived = false;
        }
      },
      error: () => {
        Swal.fire({
          icon: 'error',
          title: archived ? 'Archivage impossible' : 'Désarchivage impossible',
          text: 'Une erreur est survenue. Réessayez plus tard.',
          confirmButtonColor: 'var(--el-bordeaux)'
        });
      }
    });
  }

  getArchivedCount(): number {
    return this.conversations.filter(conversation => conversation.isArchived).length;
  }

  private closeSelectedChat(): void {
    this.selectedChat = null;
    this.profilFictifId = null;
    this.conversationId = null;
    this.newMessage = '';
    this.showSidebar = true;
    this.chatStateService.clearIds();
    this.router.navigate(['/dashboard/chat'], { replaceUrl: true });
  }

  handleKeyPress(event: KeyboardEvent): void {
    if (event.key === 'Escape' && this.isEmojiPickerOpen) {
      event.preventDefault();
      this.isEmojiPickerOpen = false;
      return;
    }

    // Sur téléphone, « Entrée » va à la ligne : un message payant ne doit pas partir par accident.
    const isTouch = window.matchMedia('(pointer: coarse)').matches;
    if (event.key !== 'Enter' || event.shiftKey || event.isComposing || isTouch) {
      return;
    }

    event.preventDefault();
    this.sendMessage();
  }

  private keepDraft(): void {
    if (this.selectedChat) {
      this.drafts.set(Number(this.selectedChat.profil_fictif_id), this.newMessage);
    }
  }

  onMessagesScroll(): void {
    if (this.hasUnseenMessage && this.isNearBottom()) {
      this.hasUnseenMessage = false;
    }
  }

  /** Le champ grandit avec le texte. */
  fitTextarea(): void {
    setTimeout(() => {
      const textarea = this.messageTextarea?.nativeElement;
      if (textarea) {
        textarea.style.height = '';
        textarea.style.height = `${textarea.scrollHeight + 2}px`;
      }
    }, 0);
  }

  toggleEmojiPicker(): void {
    this.isEmojiPickerOpen = !this.isEmojiPickerOpen;
    setTimeout(() => this.messageTextarea?.nativeElement.focus(), 0);
  }

  insertEmoji(emoji: string): void {
    const textarea = this.messageTextarea?.nativeElement;

    if (!textarea) {
      this.newMessage = `${this.newMessage}${emoji}`;
      return;
    }

    const start = textarea.selectionStart ?? this.newMessage.length;
    const end = textarea.selectionEnd ?? start;
    this.newMessage = `${this.newMessage.slice(0, start)}${emoji}${this.newMessage.slice(end)}`;

    setTimeout(() => {
      const cursorPosition = start + emoji.length;
      textarea.focus();
      textarea.setSelectionRange(cursorPosition, cursorPosition);
    }, 0);
  }

  backToList(): void {
    if (this.isMobileView) {
      this.keepDraft();
      this.showSidebar = true;
      this.selectedChat = null;
      this.isEmojiPickerOpen = false;
      this.conversationId = null;
      this.profilFictifId = null;
    }
  }

  trackById(_: number, item: { id: number | string }): number | string {
    return item.id;
  }

  trackByDate(_: number, group: MessageGroup): string {
    return group.date;
  }

  getFilteredConversations(): ChatConversation[] {
    const term = this.conversationSearchTerm.trim().toLowerCase();
    const listed = this.conversations.filter(conversation => Boolean(conversation.isArchived) === this.showArchived);
    if (!term) {
      return listed;
    }

    return listed.filter(conversation => {
      const searchable = [
        this.getConversationName(conversation),
        this.getLastMessagePreview(conversation),
        conversation.ProfilFictif?.ville,
        conversation.ProfilFictif?.pays
      ].join(' ').toLowerCase();

      return searchable.includes(term);
    });
  }

  getConversationName(chat: ChatConversation | null): string {
    const profile = chat?.ProfilFictif || chat?.otherParty || {};
    return profile.username || [profile.prenom, profile.nom].filter(Boolean).join(' ') || 'Profil EasyLova';
  }

  getConversationMeta(chat: ChatConversation | null): string {
    const profile = chat?.ProfilFictif || chat?.otherParty || {};
    const details = [profile.age ? `${profile.age} ans` : null, profile.ville, profile.pays].filter(Boolean);
    return details.join(', ');
  }

  getConversationPhoto(chat: ChatConversation | null): string {
    const profile = chat?.ProfilFictif || chat?.otherParty || {};
    return this.resolvePhoto(profile.photo_profil, profile.sexe || profile.genre);
  }

  getLastMessagePreview(chat: ChatConversation): string {
    if (this.isTypingForChat(chat)) {
      return 'Écrit…';
    }

    const lastMessage = this.getLastMessage(chat);
    if (!lastMessage) {
      return 'Envoyez le premier message';
    }

    const content = typeof lastMessage === 'string' ? lastMessage : lastMessage.contenu || lastMessage.content;
    const isMine = typeof lastMessage !== 'string' && (lastMessage.expediteur_type === 'client' || lastMessage.type === 'sent');
    return `${isMine ? 'Vous : ' : ''}${content || 'Message'}`;
  }

  getLastMessageTime(chat: ChatConversation): string {
    const lastMessage = this.getLastMessage(chat);
    const createdAt = typeof lastMessage === 'string' ? null : lastMessage?.createdAt;
    if (!createdAt) {
      return '';
    }
    const day = this.formatRelativeDate(createdAt);
    if (day === "Aujourd'hui") {
      return this.formatTime(createdAt);
    }
    return day === 'Hier' ? day : new Date(createdAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
  }

  getUnreadCount(chat: ChatConversation): number {
    return this.unreadMessageCounts[chat.id] || 0;
  }

  getUnreadTotal(): number {
    return Object.values(this.unreadMessageCounts).reduce((total, count) => total + count, 0);
  }

  isTypingForChat(chat: ChatConversation | null): boolean {
    if (!chat) {
      return false;
    }

    const conversationId = Number(chat.id);
    const profilFictifId = Number(chat.profil_fictif_id);

    return Boolean(
      (conversationId && this.typingConversationIds[conversationId]) ||
      (profilFictifId && this.typingProfileIds[profilFictifId])
    );
  }

  isTypingForSelectedChat(): boolean {
    return this.isTypingForChat(this.selectedChat);
  }

  formatRelativeDate(date: Date | string): string {
    const inputDate = new Date(date);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);

    today.setHours(0, 0, 0, 0);
    yesterday.setHours(0, 0, 0, 0);
    inputDate.setHours(0, 0, 0, 0);

    if (inputDate.toDateString() === today.toDateString()) {
      return "Aujourd'hui";
    }

    if (inputDate.toDateString() === yesterday.toDateString()) {
      return 'Hier';
    }

    return inputDate.toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  }

  formatTime(dateString: string): string {
    const date = new Date(dateString);
    if (Number.isNaN(date.getTime())) {
      return '';
    }

    return date.toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  private isNearBottom(): boolean {
    const container = this.scrollContainer?.nativeElement;
    return !container || container.scrollHeight - container.scrollTop - container.clientHeight < 140;
  }

  scrollToBottom(): void {
    setTimeout(() => {
      const container = this.scrollContainer?.nativeElement;
      if (container) {
        container.scrollTop = container.scrollHeight;
      }
    }, 80);
  }

  private normalizeConversation(conversation: ChatConversation): ChatConversation {
    const messages = conversation.Messages || [];
    const lastMessage = messages.length > 0
      ? [...messages].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0]
      : undefined;

    this.unreadMessageCounts[conversation.id] = messages.filter(message =>
      message.expediteur_type === 'moderateur' && !message.lu
    ).length;

    return {
      ...conversation,
      lastMessage
    };
  }

  private selectInitialConversation(): void {
    if (!this.conversations.length && !this.profilFictifId) {
      return;
    }

    if (this.conversationId) {
      const conversation = this.conversations.find(item => Number(item.id) === Number(this.conversationId));
      if (conversation && this.selectedChat?.id !== conversation.id) {
        this.selectChat(conversation);
        return;
      }
    }

    if (this.profilFictifId) {
      const conversation = this.conversations.find(item => Number(item.profil_fictif_id) === Number(this.profilFictifId));
      if (conversation && this.selectedChat?.id !== conversation.id) {
        this.selectChat(conversation);
        return;
      }

      if (!this.selectedChat && this.profilFictifId) {
        this.loadDraftProfile(this.profilFictifId);
      }
    }
  }

  private loadDraftProfile(profileId: number): void {
    this.compteFictifService.getCompte_fictif(profileId).pipe(take(1)).subscribe({
      next: profile => {
        if (this.selectedChat || !profile) {
          return;
        }

        this.selectedChat = {
          id: 0,
          profil_fictif_id: profileId,
          ProfilFictif: profile,
          Messages: [],
          messages: [],
          messageGroups: [],
          isDraft: true
        };

        if (this.isMobileView) {
          this.showSidebar = false;
        }
      },
      error: error => {
        console.error('Erreur lors du chargement du profil:', error);
      }
    });
  }

  private mapApiMessage(message: ApiMessage): UiMessage {
    return {
      id: message.id,
      content: message.contenu,
      type: message.expediteur_type === 'client' ? 'sent' : 'received',
      timestamp: this.formatTime(message.createdAt),
      relativeDate: this.formatRelativeDate(message.createdAt),
      isRead: Boolean(message.lu),
      createdAt: message.createdAt
    };
  }

  private buildMessageGroups(messages: UiMessage[]): MessageGroup[] {
    const groups = new Map<string, UiMessage[]>();

    for (const message of messages) {
      const existing = groups.get(message.relativeDate) || [];
      existing.push(message);
      groups.set(message.relativeDate, existing);
    }

    return Array.from(groups.entries()).map(([date, groupMessages]) => ({
      date,
      messages: groupMessages
    }));
  }

  private appendLocalMessage(message: UiMessage): void {
    if (!this.selectedChat) {
      this.selectedChat = {
        id: 0,
        profil_fictif_id: Number(this.profilFictifId),
        messages: [],
        messageGroups: [],
        Messages: [],
        isDraft: true
      };
    }

    const messages = [...(this.selectedChat.messages || []), message];
    this.selectedChat.messages = messages;
    this.selectedChat.messageGroups = this.buildMessageGroups(messages);
    this.selectedChat.lastMessage = message;
    this.scrollToBottom();
  }

  private removePendingMessage(id: string | number): void {
    if (!this.selectedChat?.messages) {
      return;
    }

    const messages = this.selectedChat.messages.filter(message => message.id !== id);
    this.selectedChat.messages = messages;
    this.selectedChat.messageGroups = this.buildMessageGroups(messages);
  }

  private showSendMessageError(error: any): void {
    const errorMessage = this.getSendErrorMessage(error);

    if (this.isInsufficientTokensError(errorMessage)) {
      this.showInsufficientTokensAlert();
      return;
    }

    Swal.fire({
      icon: 'error',
      title: 'Message non envoyé',
      text: errorMessage || 'Une erreur est survenue pendant l’envoi du message.',
      confirmButtonText: 'OK',
      confirmButtonColor: 'var(--el-bordeaux)',
      background: 'var(--el-perle)',
      color: 'var(--el-encre)',
    });
  }

  private showInsufficientTokensAlert(): void {
    const tokens = Number(this.clientLog?.jeton || 0);
    const tokenLabel = `${tokens} jeton${tokens > 1 ? 's' : ''}`;

    Swal.fire({
      icon: 'warning',
      title: 'Solde de jetons insuffisant',
      html: `
        <div style="display:grid;gap:14px;text-align:left;">
          <p style="margin:0;color:var(--el-gris);line-height:1.6;">
            Votre message est conservé, mais il ne peut pas encore être envoyé avec votre solde actuel.
          </p>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px;border-radius:8px;background:var(--el-ivoire);border:1px solid rgba(198, 164, 106, 0.36);">
            <span style="color:var(--el-prune);font-weight:850;">Solde disponible</span>
            <strong style="color:var(--el-prune);font-size:1.1rem;">${tokenLabel}</strong>
          </div>
          <p style="margin:0;color:var(--el-prune);line-height:1.55;">
            Rechargez vos jetons pour continuer la conversation sans perdre votre texte.
          </p>
        </div>
      `,
      showCancelButton: true,
      confirmButtonText: 'Acheter des jetons',
      cancelButtonText: 'Plus tard',
      confirmButtonColor: 'var(--el-bordeaux)',
      cancelButtonColor: 'var(--el-gris)',
      background: 'var(--el-perle)',
      color: 'var(--el-encre)',
      reverseButtons: true,
      focusConfirm: false,
    }).then(result => {
      if (result.isConfirmed) {
        this.router.navigate(['/dashboard/buy-coins']);
      } else {
        setTimeout(() => this.messageTextarea?.nativeElement.focus(), 0);
      }
    });
  }

  private getSendErrorMessage(error: any): string {
    return error?.error?.error ||
      error?.error?.message ||
      error?.message ||
      'Une erreur est survenue pendant l’envoi du message.';
  }

  private isInsufficientTokensError(message: string): boolean {
    const normalizedMessage = message.toLowerCase();
    const mentionsBalance = ['jeton', 'pièce', 'piece', 'coin', 'solde'].some(keyword => normalizedMessage.includes(keyword));
    const mentionsLimit = ['assez', 'insuffisant', 'epuise', 'épuisé', 'terminé'].some(keyword => normalizedMessage.includes(keyword));

    return mentionsBalance && mentionsLimit;
  }

  private reloadSelectedConversationAfterSend(profileId: number): void {
    if (this.selectedChat?.id) {
      this.loadMessagesForChat(this.selectedChat, false);
      return;
    }

    this.conversationService.getAllConversationByClt(this.currentClientId).pipe(take(1)).subscribe({
      next: conversations => {
        const conversation = (conversations || []).find((item: ChatConversation) => Number(item.profil_fictif_id) === Number(profileId));
        if (conversation) {
          this.conversations = conversations.map((item: ChatConversation) => this.normalizeConversation(item));
          this.selectChat(conversation);
        }
      }
    });
  }

  private markConversationAsRead(conversationId: number): void {
    this.clearUnreadForConversation(conversationId);

    this.messageService.markConversationAsRead(conversationId).pipe(take(1)).subscribe({
      next: () => void this.notificationService.refresh(),
      error: error => {
        console.error('Erreur lors du marquage des messages comme lus:', error);
      }
    });
  }

  private clearUnreadForConversation(conversationId: number): void {
    this.unreadMessageCounts[conversationId] = 0;

    const conversation = this.conversations.find(item => Number(item.id) === Number(conversationId));
    if (conversation?.Messages?.length) {
      conversation.Messages = conversation.Messages.map(message => (
        message.expediteur_type === 'moderateur'
          ? { ...message, lu: true }
          : message
      ));
    }
  }

  private setTypingState(conversationId: number, profilFictifId: number, isTyping: boolean): void {
    const keys: string[] = [];

    if (conversationId) {
      this.typingConversationIds[conversationId] = isTyping;
      keys.push(`conversation-${conversationId}`);
    }

    if (profilFictifId) {
      this.typingProfileIds[profilFictifId] = isTyping;
      keys.push(`profile-${profilFictifId}`);
    }

    for (const key of keys) {
      const existingTimeout = this.typingTimeouts.get(key);
      if (existingTimeout) {
        clearTimeout(existingTimeout);
        this.typingTimeouts.delete(key);
      }

      if (isTyping) {
        this.typingTimeouts.set(key, setTimeout(() => {
          if (key.startsWith('conversation-')) {
            this.typingConversationIds[conversationId] = false;
          }

          if (key.startsWith('profile-')) {
            this.typingProfileIds[profilFictifId] = false;
          }

          this.typingTimeouts.delete(key);
          this.cdr.detectChanges();
        }, this.typingResetDelay));
      }
    }
  }

  private clearTypingTimeouts(): void {
    this.typingTimeouts.forEach(timeout => clearTimeout(timeout));
    this.typingTimeouts.clear();
  }

  private syncConversationPreview(chat: ChatConversation): void {
    const index = this.conversations.findIndex(conversation => conversation.id === chat.id);
    if (index === -1) {
      return;
    }

    const lastMessage = chat.messages?.length ? chat.messages[chat.messages.length - 1] : undefined;
    this.conversations[index] = {
      ...this.conversations[index],
      lastMessage: lastMessage || this.conversations[index].lastMessage,
      ProfilFictif: chat.ProfilFictif || this.conversations[index].ProfilFictif
    };
  }

  private getLastMessage(chat: ChatConversation): any {
    if (chat.lastMessage) {
      return chat.lastMessage;
    }

    if (chat.Messages?.length) {
      return [...chat.Messages].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];
    }

    return null;
  }

  private getLastMessageDate(chat: ChatConversation): Date {
    const lastMessage = this.getLastMessage(chat);
    const createdAt = typeof lastMessage === 'string' ? null : lastMessage?.createdAt;
    return createdAt ? new Date(createdAt) : new Date(chat.id || 0);
  }

  private resolvePhoto(photo: string | null | undefined, gender: string | null | undefined): string {
    // « Homme », « homme » ou « Masculin », selon le formulaire d'origine.
    const fallback = /^[hm]/i.test(gender ?? '') ? '/img/homme.com.png' : '/img/femme.png';
    if (!photo) {
      return fallback;
    }

    if (/^(https?:|data:|blob:|\/)/i.test(photo)) {
      return photo;
    }

    return `${environment.urlDocBackend}/${photo.replace(/\\/g, '/')}`;
  }

  private playNotification(): void {
    this.notificationSound.play().catch(() => undefined);
  }
}
