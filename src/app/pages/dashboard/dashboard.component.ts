import { Component, OnDestroy, OnInit } from '@angular/core';
import { AuthService } from '../../services/auth.service';
import { CompteFictifService } from '../../services/compte-fictif.service';
import { RouterModule, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { HeartLoaderComponent } from '../heart-loader/heart-loader.component';
import { Client } from '../../interfaces/client';
import { ClientService } from '../../services/client.service';
import { ConversationService } from '../../services/conversations.service';
import { ChatRealtimeService, RealtimeMessageEvent } from '../../services/chat-realtime.service';

interface DashboardMessage {
  expediteur_type: string;
  lu?: boolean;
}

interface DashboardConversation {
  id: number;
  Messages?: DashboardMessage[];
}

interface CompteFictif {
  id: number;
  username: string;
  nom: string;
  prenom: string;
  email: string;
  password: string;
  role: string;
  sexe: string;
  age: number;
  ville: string;
  pays: string;
  interresser_par: string;
  situation_matrimoniale: string;
  taille: number;
  forme_du_corps: string;
  langue: string;
  fumeur: boolean;
  scolarite: string;
  profession: string;
  photo_profil: string;
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [RouterModule, CommonModule, HeartLoaderComponent],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css',
})
export class DashboardComponent implements OnInit, OnDestroy {
  compte_fictifs: CompteFictif[] = [];
  filteredComptes: CompteFictif[] = [];
  currentPage = 1;
  itemsPerPage = 9;
  visiblePages: number[] = [];
  isDarkMode: boolean = false;
  isLoading = false;
  locationTerm = '';
  selectedGender = '';
  ageRange = { min: 18, max: 110 };
  clientInfo: any = {};
  clientLog: Client | null = null;
  clients: Client[] = [];
  unreadTotal = 0;

  selectedChat: {
    name: string;
    status: string;
    avatarUrl: string
  } | null = null;

  isModalOpen: boolean = false;
  isMinimized: boolean = false;
  isFilterVisible: boolean = false;
  isMobileFilterVisible: boolean = false;
  selectionCycle: {
    cycleStartsAt: string | null;
    expiresAt: string | null;
    durationHours: number;
  } | null = null;
  private shuffledComptes: CompteFictif[] = [];
  private unreadRefreshInterval?: ReturnType<typeof setInterval>;
  private realtimeDisconnect?: () => void;

  messages = [
    {
      sender: 'Marie',
      content: 'Bonjour, comment ca va ?',
      timestamp: '10:45',
      sentByUser: false
    },
    {
      sender: 'Vous',
      content: 'Ca va tres bien, merci !',
      timestamp: '10:46',
      sentByUser: true
    }
  ];

  constructor(
    private authService: AuthService,
    private compteFictifService: CompteFictifService,
    private clientService: ClientService,
    private conversationService: ConversationService,
    private chatRealtimeService: ChatRealtimeService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.isLoading = true;
    this.clientInfo = this.authService.getUserInfo();

    this.clientService.getCurrentClient().subscribe({
      next: (client: Client) => {
        this.clients = client ? [client] : [];
        this.clientLog = client;
        this.isLoading = false;
        this.loadUnreadTotal();
        this.startUnreadRefresh();
        this.connectRealtimeUnread();
      },
      error: (error) => {
        this.isLoading = false;
        if (this.authService.handleInvalidSession(error)) {
          return;
        }

        console.error('Erreur lors de la recuperation du client:', error);
      }
    });

    this.fetchCompte_fictifs();
  }

  ngOnDestroy(): void {
    if (this.unreadRefreshInterval) {
      clearInterval(this.unreadRefreshInterval);
    }

    this.realtimeDisconnect?.();
  }

  openChat(name: string, status: string, avatarUrl: string) {
    this.selectedChat = { name, status, avatarUrl };
    this.isModalOpen = true;
    this.isMinimized = false;
  }

  closeChat(event?: Event) {
    if (event) event.stopPropagation();
    this.selectedChat = null;
    this.isModalOpen = false;
    this.isMinimized = false;
  }

  toggleMinimize(event?: Event) {
    if (event) event.stopPropagation();
    this.isMinimized = !this.isMinimized;
  }

  sendMessage(content: string) {
    if (content.trim()) {
      this.isLoading = true;
      this.messages.push({
        sender: 'Vous',
        content,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        sentByUser: true
      });
      this.isLoading = false;
    }
  }

  private fetchCompte_fictifs(): void {
    this.isLoading = true;
    this.compteFictifService.getDailySelection().subscribe({
      next: (data) => {
        this.compte_fictifs = Array.isArray(data?.profiles) ? data.profiles : [];
        this.selectionCycle = data?.cycle || null;
        this.applyFilters();
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Erreur lors de la recuperation des profils', error);
        this.isLoading = false;
      }
    });
  }

  private applyFilters(): void {
    const normalizedLocation = this.locationTerm.trim().toLowerCase();

    this.filteredComptes = this.compte_fictifs.filter(compte => {
      const locationFields = [
        compte.ville,
        compte.pays,
      ].filter(Boolean).map(value => String(value).toLowerCase());

      const matchesLocation = !normalizedLocation ||
        locationFields.some(value => value.includes(normalizedLocation));

      const matchesGender = !this.selectedGender || compte.sexe === this.selectedGender;
      const matchesAge = Number(compte.age) >= this.ageRange.min && Number(compte.age) <= this.ageRange.max;

      return matchesLocation && matchesGender && matchesAge;
    });

    this.syncSelectionOrder();
    this.currentPage = 1;
    this.updatePagination();
  }

  getTotalPages(): number {
    return Math.max(1, Math.ceil(this.filteredComptes.length / this.itemsPerPage));
  }

  updatePagination(): void {
    const totalPages = this.getTotalPages();
    let start = Math.max(1, this.currentPage - 2);
    let end = Math.min(totalPages, start + 4);

    if (end === totalPages) {
      start = Math.max(1, end - 4);
    }

    this.visiblePages = this.filteredComptes.length
      ? Array.from({ length: end - start + 1 }, (_, i) => start + i)
      : [];
  }

  changePage(direction: number): void {
    const totalPages = this.getTotalPages();
    const newPage = this.currentPage + direction;

    if (newPage >= 1 && newPage <= totalPages) {
      this.currentPage = newPage;
      this.updatePagination();
    }
  }

  goToPage(page: number): void {
    if (page !== this.currentPage && page >= 1 && page <= this.getTotalPages()) {
      this.currentPage = page;
      this.updatePagination();
    }
  }

  private syncSelectionOrder(): void {
    this.shuffledComptes = [...this.filteredComptes];
  }

  getPaginatedComptes(): CompteFictif[] {
    const startIndex = (this.currentPage - 1) * this.itemsPerPage;
    const endIndex = startIndex + this.itemsPerPage;
    return this.shuffledComptes.slice(startIndex, endIndex);
  }

  getFeaturedProfiles(): CompteFictif[] {
    return this.filteredComptes.slice(0, 3);
  }

  getLeadProfile(): CompteFictif | null {
    return this.getPaginatedComptes()[0] || null;
  }

  getSecondaryProfiles(): CompteFictif[] {
    return this.getPaginatedComptes().slice(1);
  }

  hasMultiplePages(): boolean {
    return this.filteredComptes.length > this.itemsPerPage;
  }

  getWelcomeName(): string {
    return this.clientLog?.username || this.clientInfo?.username || 'vous';
  }

  getUnreadBadgeLabel(): string {
    return this.unreadTotal > 99 ? '99+' : String(this.unreadTotal);
  }

  getProfileImage(compte: CompteFictif): string {
    return compte.photo_profil || (compte.sexe === 'Homme' ? '/img/homme.com.png' : '/img/femme.png');
  }

  getProfileLocation(compte: CompteFictif): string {
    return [compte.ville, compte.pays].filter(Boolean).join(', ') || 'Lieu discret';
  }

  setGender(gender: string): void {
    this.selectedGender = this.selectedGender === gender ? '' : gender;
    this.applyFilters();
  }

  onLocationTermChange(event: Event): void {
    this.locationTerm = (event.target as HTMLInputElement).value;
    this.applyFilters();
  }

  onAgeMaxChange(event: Event): void {
    this.ageRange.max = Number((event.target as HTMLInputElement).value);
    this.applyFilters();
  }

  navigateToChat(profilFictifId: number): void {
    if (!profilFictifId) {
      return;
    }

    this.router.navigate(['/dashboard/chat'], {
      queryParams: { profilFictifId }
    });
  }

  onLogout(): void {
    localStorage.removeItem('token');
    sessionStorage.removeItem('token');
    this.router.navigate(['/']);
  }

  resetFilters(): void {
    this.locationTerm = '';
    this.selectedGender = '';
    this.ageRange = { min: 18, max: 110 };
    this.applyFilters();
  }

  toggleFilter() {
    this.isFilterVisible = !this.isFilterVisible;
  }

  toggleMobileFilter(): void {
    this.isMobileFilterVisible = !this.isMobileFilterVisible;
  }

  private loadUnreadTotal(): void {
    if (!this.clientLog?.id) {
      this.unreadTotal = 0;
      return;
    }

    this.conversationService.getAllConversationByClt(this.clientLog.id).subscribe({
      next: (conversations: DashboardConversation[]) => {
        this.unreadTotal = (conversations || []).reduce((total, conversation) => {
          const unreadInConversation = (conversation.Messages || []).filter(message =>
            message.expediteur_type === 'moderateur' && !message.lu
          ).length;

          return total + unreadInConversation;
        }, 0);
      },
      error: error => {
        if (this.authService.handleInvalidSession(error)) {
          return;
        }

        console.error('Erreur lors du chargement des messages non lus:', error);
      }
    });
  }

  private startUnreadRefresh(): void {
    if (this.unreadRefreshInterval) {
      clearInterval(this.unreadRefreshInterval);
    }

    this.unreadRefreshInterval = setInterval(() => this.loadUnreadTotal(), 15000);
  }

  private connectRealtimeUnread(): void {
    this.realtimeDisconnect?.();
    this.realtimeDisconnect = this.chatRealtimeService.connect(
      event => this.handleRealtimeMessage(event),
      () => undefined
    );
  }

  private handleRealtimeMessage(event: RealtimeMessageEvent): void {
    if (Number(event.clientId) !== Number(this.clientLog?.id)) {
      return;
    }

    if (event.message?.expediteur_type !== 'client') {
      this.unreadTotal += 1;
      this.loadUnreadTotal();
    }
  }
}
