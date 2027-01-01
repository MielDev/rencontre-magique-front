import { HeartBeatDirective } from '../../directives/heart-beat.directive';
import { PhotoFallbackDirective } from '../../directives/photo-fallback.directive';
import { Component, ElementRef, OnInit, ViewChild } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';

import { AuthService } from '../../services/auth.service';
import { CompteFictifService } from '../../services/compte-fictif.service';
import { Client } from '../../interfaces/client';
import { ClientService } from '../../services/client.service';
import { FavoriteService } from '../../services/favorite.service';
import { getInterestLabels } from '../../interests';
import { ProfileBlockService } from '../../services/profile-block.service';
import { GuirlandeComponent } from '../../components/guirlande/guirlande.component';
import { NoeudComponent } from '../../components/noeud/noeud.component';
import { environment } from '../../environments/environment';

interface ProfileFact {
  label: string;
  value: string;
}

interface ProfilePhoto {
  src: string;
  alt: string;
}

/** Dans l'ordre d'affichage. Un champ vide n'apparaît pas. */
const FIELDS = [
  { label: 'Recherche', key: 'interresser_par' },
  { label: 'Situation', key: 'situation_matrimoniale' },
  { label: 'Profession', key: 'profession' },
  { label: 'Études', key: 'scolarite' },
  { label: 'Langue', key: 'langue' },
  { label: 'Taille', key: 'taille', suffix: ' cm' },
  { label: 'Silhouette', key: 'forme_du_corps' },
  { label: 'Fumeur', key: 'fumeur' }
];
/** Glissement du doigt à partir duquel on change de photo. */
const SWIPE = 45;

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, RouterLink, GuirlandeComponent, HeartBeatDirective, NoeudComponent, PhotoFallbackDirective],
  templateUrl: './profile.component.html',
  styleUrl: './profile.component.css'
})
export class ProfileComponent implements OnInit {
  @ViewChild('viewer') private viewer!: ElementRef<HTMLDialogElement>;

  profile: any = null;
  photos: ProfilePhoto[] = [];
  facts: ProfileFact[] = [];
  /** Centres d'intérêt du profil, et s'ils font partie de ceux du membre. */
  interests: { label: string; isShared: boolean }[] = [];
  isLoading = true;
  isBlocked = false;
  /** Photo ouverte en grand. */
  shown = 0;
  private clientInterests: string[] = [];
  private swipeStart: number | null = null;

  constructor(
    private authService: AuthService,
    private compteFictifService: CompteFictifService,
    private clientService: ClientService,
    private route: ActivatedRoute,
    private profileBlockService: ProfileBlockService,
    readonly favorites: FavoriteService
  ) {}

  ngOnInit(): void {
    this.fetchProfile();
    this.loadClientInterests();
    this.loadBlockedState();
    this.loadFavorites();
  }

  private loadClientInterests(): void {
    this.clientService.getCurrentClient().subscribe({
      next: (client: Client) => {
        this.clientInterests = getInterestLabels(client?.centres_interet);
        this.markSharedInterests();
      },
      error: (error) => {
        if (!this.authService.handleInvalidSession(error)) {
          console.error('Erreur lors de la recuperation du client:', error);
        }
      }
    });
  }

  private fetchProfile(): void {
    this.compteFictifService.getCompte_fictif(this.route.snapshot.params['id']).subscribe({
      next: (profile) => {
        this.profile = profile;
        this.photos = this.getPhotos(profile);
        this.facts = FIELDS
          .map(({ label, key, suffix }) => ({ label, value: this.formatValue(profile?.[key], suffix) }))
          .filter(({ value }) => value);
        this.markSharedInterests();
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Erreur lors de la recuperation du profil fictif', error);
        this.isLoading = false;
      }
    });
  }

  private markSharedInterests(): void {
    this.interests = getInterestLabels(this.profile?.centres_interet)
      .map(label => ({ label, isShared: this.clientInterests.includes(label) }));
  }

  get hasSharedInterests(): boolean {
    return this.interests.some(({ isShared }) => isShared);
  }

  get name(): string {
    const civilName = [this.profile?.prenom, this.profile?.nom].filter(Boolean).join(' ').trim();
    return this.cleanText(this.profile?.username) || civilName || 'Profil EasyLova';
  }

  get age(): string {
    return this.formatValue(this.profile?.age, ' ans');
  }

  get location(): string {
    return [this.profile?.ville, this.profile?.pays].map(value => this.cleanText(value)).filter(Boolean).join(', ');
  }

  get description(): string {
    return this.cleanText(this.profile?.description);
  }

  private getPhotos(profile: any): ProfilePhoto[] {
    const sources = ['photo_profil', 'photo1', 'photo2', 'photo3', 'photo4']
      .map(key => this.cleanText(profile?.[key]))
      .filter(Boolean)
      .map(photo => this.resolvePhoto(photo));
    const unique = sources.length ? [...new Set(sources)] : [this.getFallbackPhoto(profile)];
    return unique.map((src, i) => ({ src, alt: `${this.name}, photo ${i + 1}` }));
  }

  // ── Photos en grand ──────────────────────────────────────
  openPhoto(index: number): void {
    this.shown = index;
    this.viewer.nativeElement.showModal();
  }

  closePhotos(): void {
    this.viewer.nativeElement.close();
  }

  showPhoto(step: number): void {
    this.shown = (this.shown + step + this.photos.length) % this.photos.length;
  }

  onViewerKey(event: KeyboardEvent): void {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (step) {
      event.preventDefault();
      this.showPhoto(step);
    }
  }

  startSwipe(event: PointerEvent): void {
    this.swipeStart = event.clientX;
  }

  endSwipe(event: PointerEvent): void {
    const shift = event.clientX - (this.swipeStart ?? event.clientX);
    this.swipeStart = null;
    if (Math.abs(shift) > SWIPE) {
      this.showPhoto(shift < 0 ? 1 : -1);
    }
  }

  /** Un clic à côté de la photo ferme la fenêtre. */
  onViewerClick(event: MouseEvent): void {
    if (event.target === this.viewer.nativeElement) {
      this.closePhotos();
    }
  }

  async blockProfile(): Promise<void> {
    if (await this.profileBlockService.confirmAndBlock(this.profile.id, this.name)) {
      this.isBlocked = true;
      // Le serveur retire aussi le profil des favoris.
      this.loadFavorites();
    }
  }

  async unblockProfile(): Promise<void> {
    if (await this.profileBlockService.unblock(this.profile.id)) {
      this.isBlocked = false;
    }
  }

  private loadFavorites(): void {
    this.favorites.load().subscribe({
      error: error => console.error('Erreur lors du chargement des favoris:', error)
    });
  }

  private loadBlockedState(): void {
    const id = Number(this.route.snapshot.params['id']);
    this.profileBlockService.getBlockedProfiles().subscribe({
      next: blocked => this.isBlocked = blocked.some(item => item.profile.id === id),
      error: error => console.error('Erreur lors de la lecture des blocages:', error)
    });
  }

  private resolvePhoto(photo: string): string {
    return /^(https?:|data:|blob:|\/)/i.test(photo) ? photo : `${environment.urlDocBackend}/${photo.replace(/\\/g, '/')}`;
  }

  private getFallbackPhoto(profile: any): string {
    // « Homme », « homme » ou « Masculin », selon le formulaire d'origine.
    return /^[hm]/i.test(this.cleanText(profile?.sexe)) ? '/img/homme.com.png' : '/img/femme.png';
  }

  private formatValue(value: unknown, suffix = ''): string {
    if (typeof value === 'boolean') {
      return value ? 'Oui' : 'Non';
    }
    const text = this.cleanText(value);
    const isComplete = !text || !suffix || text.toLowerCase().includes(suffix.trim().toLowerCase());
    return (isComplete ? text : `${text}${suffix}`).replace(/^./, letter => letter.toUpperCase());
  }

  private cleanText(value: unknown): string {
    if (value === null || value === undefined) {
      return '';
    }

    const cleaned = String(value).trim();
    const lowered = cleaned.toLowerCase();

    if (!cleaned || lowered === 'null' || lowered === 'undefined') {
      return '';
    }

    return cleaned;
  }
}
