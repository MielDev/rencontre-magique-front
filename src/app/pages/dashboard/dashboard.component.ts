import { Component, ElementRef, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { AuthService } from '../../services/auth.service';
import { catchError, debounceTime, EMPTY, Observable, of, Subject, Subscription, switchMap, tap } from 'rxjs';
import { INTERESTS, toggleInterest } from '../../interests';
import { CompteFictifService, ProfileSearchResult } from '../../services/compte-fictif.service';
import { RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { GuirlandeComponent } from '../../components/guirlande/guirlande.component';
import { NotificationService } from '../../services/notification.service';
import { FavoriteService } from '../../services/favorite.service';
import { ProfileCardComponent, ProfileCardData } from '../../components/profile-card/profile-card.component';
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

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [RouterModule, CommonModule, GuirlandeComponent, ProfileCardComponent],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css',
})
export class DashboardComponent implements OnInit, OnDestroy {
  @ViewChild('profilesTop') private profilesTop?: ElementRef<HTMLElement>;

  readonly itemsPerPage = 9;
  /** Sélection du jour, affichée tant qu'aucun filtre n'est actif. */
  selection: ProfileCardData[] = [];
  /** Résultats dans tous les profils ; null sans filtre. */
  searchResult: ProfileSearchResult | null = null;
  hasSearchError = false;
  currentPage = 1;
  /** La sélection du jour n'est pas encore arrivée. */
  isLoading = true;
  locationTerm = '';
  selectedGender = '';
  readonly highestAge = 110;
  ageMax = this.highestAge;
  selectedLanguage = '';
  selectedInterests: string[] = [];
  clientInfo: any = {};
  clientLog: Client | null = null;
  clients: Client[] = [];
  unreadTotal = 0;

  isFilterVisible = false;
  readonly genders = ['Femme', 'Homme', 'Trans'];
  selectionCycle: {
    cycleStartsAt: string | null;
    expiresAt: string | null;
    durationHours: number;
  } | null = null;
  readonly languages = [
    'Français', 'Anglais', 'Espagnol', 'Allemand', 'Italien', 'Portugais',
    'Néerlandais', 'Russe', 'Chinois', 'Japonais', 'Arabe',
  ];
  readonly interests = INTERESTS;
  /** Page à chercher, ou null pour abandonner la recherche en cours. */
  private readonly searchRequests = new Subject<number | null>();
  private readonly searchSubscription: Subscription;
  private unreadRefreshInterval?: ReturnType<typeof setInterval>;
  private realtimeDisconnect?: () => void;

  constructor(
    private authService: AuthService,
    private compteFictifService: CompteFictifService,
    private clientService: ClientService,
    private conversationService: ConversationService,
    private chatRealtimeService: ChatRealtimeService,
    private favoriteService: FavoriteService,
    private notificationService: NotificationService
  ) {
    this.searchSubscription = this.searchRequests.pipe(
      debounceTime(300),
      switchMap(page => page === null ? EMPTY : this.search(page))
    ).subscribe(result => {
      this.searchResult = result;
      this.currentPage = result?.page ?? 1;
    });
  }

  ngOnInit(): void {
    this.clientInfo = this.authService.getUserInfo();

    this.clientService.getCurrentClient().subscribe({
      next: (client: Client) => {
        this.clients = client ? [client] : [];
        this.clientLog = client;
        this.loadUnreadTotal();
        this.startUnreadRefresh();
        this.connectRealtimeUnread();
      },
      error: (error) => {
        if (this.authService.handleInvalidSession(error)) {
          return;
        }

        console.error('Erreur lors de la recuperation du client:', error);
      }
    });

    this.fetchSelection();
    this.favoriteService.load().subscribe({
      error: error => console.error('Erreur lors du chargement des favoris:', error)
    });
  }

  ngOnDestroy(): void {
    if (this.unreadRefreshInterval) {
      clearInterval(this.unreadRefreshInterval);
    }

    this.realtimeDisconnect?.();
    this.searchSubscription.unsubscribe();
  }

  private fetchSelection(): void {
    this.compteFictifService.getDailySelection().subscribe({
      next: (data) => {
        this.selection = Array.isArray(data?.profiles) ? data.profiles : [];
        this.selectionCycle = data?.cycle || null;
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Erreur lors de la recuperation des profils', error);
        this.isLoading = false;
      }
    });
  }

  private search(page: number): Observable<ProfileSearchResult | null> {
    return this.compteFictifService.search({
      lieu: this.locationTerm.trim(),
      sexe: this.selectedGender,
      ageMax: this.ageMax < this.highestAge ? this.ageMax : null,
      langue: this.selectedLanguage,
      interets: this.selectedInterests,
    }, page).pipe(
      tap(() => (this.hasSearchError = false)),
      catchError(error => {
        if (error?.status === 401) {
          this.authService.handleInvalidSession(error);
        }
        this.hasSearchError = true;
        return of(null);
      })
    );
  }

  /** À appeler après chaque changement de filtre. */
  applyFilters(): void {
    this.hasSearchError = false;

    if (this.hasActiveFilters()) {
      this.searchRequests.next(1);
      return;
    }

    this.searchRequests.next(null);
    this.searchResult = null;
    this.currentPage = 1;
  }

  get profiles(): ProfileCardData[] {
    if (this.searchResult) {
      return this.searchResult.profiles;
    }

    const start = (this.currentPage - 1) * this.itemsPerPage;
    return this.selection.slice(start, start + this.itemsPerPage);
  }

  get totalPages(): number {
    return this.searchResult?.totalPages ?? Math.max(1, Math.ceil(this.selection.length / this.itemsPerPage));
  }

  changePage(direction: number): void {
    const page = this.currentPage + direction;
    if (page < 1 || page > this.totalPages) {
      return;
    }

    if (this.searchResult) {
      this.searchRequests.next(page);
    } else {
      this.currentPage = page;
    }
    this.profilesTop?.nativeElement.scrollIntoView({ block: 'start' });
  }

  /** « Nouvelle sélection dans 7 h », d'après la date donnée par le serveur. */
  get selectionNotice(): string {
    const minutes = Math.ceil((new Date(this.selectionCycle?.expiresAt ?? 0).getTime() - Date.now()) / 60000);
    if (minutes <= 0) {
      return `Votre sélection de profils change toutes les ${this.selectionCycle?.durationHours || 24} heures.`;
    }
    return `Votre sélection du moment. La prochaine arrive dans ${minutes < 60 ? `${minutes} min` : `${Math.round(minutes / 60)} h`}.`;
  }

  /** Filtres du panneau : visibles et retirables même quand il est fermé. */
  get appliedFilters(): { label: string; remove: () => void }[] {
    return [
      ...(this.ageMax < this.highestAge ? [{ label: `Jusqu'à ${this.ageMax} ans`, remove: () => this.setAgeMax(this.highestAge) }] : []),
      ...(this.selectedLanguage ? [{ label: this.selectedLanguage, remove: () => this.setLanguage('') }] : []),
      ...this.interests.filter(({ code }) => this.selectedInterests.includes(code))
        .map(({ code, label }) => ({ label, remove: () => this.toggleInterest(code) }))
    ];
  }

  getWelcomeName(): string {
    return this.clientLog?.username || this.clientInfo?.username || 'vous';
  }

  getUnreadLabel(): string {
    const count = this.unreadTotal > 99 ? '99+' : this.unreadTotal;
    return this.unreadTotal > 1 ? `${count} messages non lus` : '1 message non lu';
  }

  hasActiveFilters(): boolean {
    return !!this.locationTerm.trim() || !!this.selectedGender || this.ageMax < this.highestAge
      || !!this.selectedLanguage || this.selectedInterests.length > 0;
  }

  trackById(_: number, profile: ProfileCardData): number {
    return profile.id;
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
    this.setAgeMax(Number((event.target as HTMLInputElement).value));
  }

  private setAgeMax(age: number): void {
    this.ageMax = age;
    this.applyFilters();
  }

  onLanguageChange(event: Event): void {
    this.setLanguage((event.target as HTMLSelectElement).value);
  }

  private setLanguage(language: string): void {
    this.selectedLanguage = language;
    this.applyFilters();
  }

  toggleInterest(code: string): void {
    this.selectedInterests = toggleInterest(this.selectedInterests, code);
    this.applyFilters();
  }

  resetFilters(): void {
    this.locationTerm = '';
    this.selectedGender = '';
    this.ageMax = this.highestAge;
    this.selectedLanguage = '';
    this.selectedInterests = [];
    this.applyFilters();
  }

  toggleFilter() {
    this.isFilterVisible = !this.isFilterVisible;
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
      void this.notificationService.refresh();
      this.loadUnreadTotal();
    }
  }
}
