import { HeartBeatDirective } from '../../directives/heart-beat.directive';
import { PhotoFallbackDirective } from '../../directives/photo-fallback.directive';
import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonModule } from '@angular/common';

import { AuthService } from '../../services/auth.service';
import { CompteFictifService } from '../../services/compte-fictif.service';
import { Client } from '../../interfaces/client';
import { ClientService } from '../../services/client.service';
import { FavoriteService } from '../../services/favorite.service';
import { getInterestLabels } from '../../interests';
import { ProfileBlockService } from '../../services/profile-block.service';
import { HeartLoaderComponent } from '../heart-loader/heart-loader.component';
import { environment } from '../../environments/environment';

type ProfileFieldKey =
  | 'age'
  | 'ville'
  | 'pays'
  | 'sexe'
  | 'interresser_par'
  | 'situation_matrimoniale'
  | 'scolarite'
  | 'profession'
  | 'langue'
  | 'taille'
  | 'forme_du_corps'
  | 'fumeur'
  | 'description'
  | 'photo_profil';

interface ProfileFact {
  label: string;
  value: string;
  icon: string;
}

interface ProfilePhoto {
  src: string;
  alt: string;
}

interface ProfileFieldConfig {
  label: string;
  key: ProfileFieldKey;
  icon: string;
  suffix?: string;
}

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [PhotoFallbackDirective, HeartBeatDirective, CommonModule, HeartLoaderComponent],
  templateUrl: './profile.component.html',
  styleUrl: './profile.component.css'
})
export class ProfileComponent implements OnInit {
  compte_fictifs: any = null;
  clientInfo: any = {};
  clientLog: Client | null = null;
  clients: Client[] = [];
  isDarkMode = false;
  isLoading = false;
  isBlocked = false;
  readonly getInterestLabels = getInterestLabels;

  readonly essentialFields: ProfileFieldConfig[] = [
    { label: 'Âge', key: 'age', icon: 'bi-calendar-heart', suffix: ' ans' },
    { label: 'Localisation', key: 'ville', icon: 'bi-geo-alt' },
    { label: 'Recherche', key: 'interresser_par', icon: 'bi-search-heart' },
    { label: 'Profession', key: 'profession', icon: 'bi-briefcase' },
  ];

  readonly personalFields: ProfileFieldConfig[] = [
    { label: 'Situation', key: 'situation_matrimoniale', icon: 'bi-heart' },
    { label: 'Sexe', key: 'sexe', icon: 'bi-gender-ambiguous' },
    { label: 'Scolarité', key: 'scolarite', icon: 'bi-mortarboard' },
    { label: 'Langue', key: 'langue', icon: 'bi-translate' },
  ];

  readonly lifestyleFields: ProfileFieldConfig[] = [
    { label: 'Taille', key: 'taille', icon: 'bi-rulers', suffix: ' cm' },
    { label: 'Silhouette', key: 'forme_du_corps', icon: 'bi-person-standing' },
    { label: 'Fumeur', key: 'fumeur', icon: 'bi-slash-circle' },
    { label: 'Pays', key: 'pays', icon: 'bi-flag' },
  ];

  constructor(
    private authService: AuthService,
    private compteFictifService: CompteFictifService,
    private clientService: ClientService,
    private route: ActivatedRoute,
    private router: Router,
    private profileBlockService: ProfileBlockService,
    readonly favorites: FavoriteService
  ) {}

  ngOnInit(): void {
    this.fetchCompte_fictifs();
    this.loadCurrentClient();
    this.loadBlockedState();
    this.loadFavorites();
  }

  private loadCurrentClient(): void {
    this.isLoading = true;
    this.clientInfo = this.authService.getUserInfo();

    this.clientService.getCurrentClient().subscribe({
      next: (client: Client) => {
        this.clientLog = client;
        this.clients = client ? [client] : [];
        this.isLoading = false;
      },
      error: (error) => {
        this.isLoading = false;
        if (this.authService.handleInvalidSession(error)) {
          return;
        }

        console.error('Erreur lors de la recuperation du client:', error);
      }
    });
  }

  private fetchCompte_fictifs(): void {
    const id = this.route.snapshot.params['id'];
    this.isLoading = true;

    this.compteFictifService.getCompte_fictif(id).subscribe({
      next: (data) => {
        this.compte_fictifs = data;
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Erreur lors de la recuperation du profil fictif', error);
        this.isLoading = false;
      }
    });
  }

  getProfileName(profile: any = this.compte_fictifs): string {
    const civilName = [profile?.prenom, profile?.nom].filter(Boolean).join(' ').trim();
    return this.cleanText(profile?.username) || civilName || 'Profil EasyLova';
  }

  getProfileMeta(profile: any = this.compte_fictifs): string {
    const age = this.formatValue(profile?.age, ' ans');
    const location = this.getLocation(profile);
    const parts = [age, location].filter(value => value !== 'Non renseigné');
    return parts.join(' - ') || 'Informations à compléter';
  }

  getLocation(profile: any = this.compte_fictifs): string {
    const location = [profile?.ville, profile?.pays]
      .map(value => this.cleanText(value))
      .filter(Boolean)
      .join(', ');

    return location || 'Non renseigné';
  }

  getMainPhoto(profile: any = this.compte_fictifs): string {
    return this.resolvePhoto(profile?.photo_profil, profile);
  }

  getGalleryPhotos(profile: any = this.compte_fictifs): ProfilePhoto[] {
    const photos = ['photo_profil', 'photo1', 'photo2', 'photo3', 'photo4']
      .map(key => this.cleanText(profile?.[key]))
      .filter(Boolean)
      .map(photo => this.resolvePhoto(photo, profile));

    const uniquePhotos = photos.filter((photo, index, list) => list.indexOf(photo) === index);
    const finalPhotos = uniquePhotos.length ? uniquePhotos : [this.getFallbackPhoto(profile)];

    return finalPhotos.map((src, index) => ({
      src,
      alt: `${this.getProfileName(profile)} - photo ${index + 1}`,
    }));
  }

  getEssentialFacts(profile: any = this.compte_fictifs): ProfileFact[] {
    return this.essentialFields.map(field => ({
      label: field.label,
      value: field.key === 'ville' ? this.getLocation(profile) : this.formatValue(profile?.[field.key], field.suffix),
      icon: field.icon,
    }));
  }

  getPersonalFacts(profile: any = this.compte_fictifs): ProfileFact[] {
    return this.personalFields.map(field => ({
      label: field.label,
      value: this.formatValue(profile?.[field.key], field.suffix),
      icon: field.icon,
    }));
  }

  getLifestyleFacts(profile: any = this.compte_fictifs): ProfileFact[] {
    return this.lifestyleFields.map(field => ({
      label: field.label,
      value: this.formatValue(profile?.[field.key], field.suffix),
      icon: field.icon,
    }));
  }

  getProfileCompleteness(profile: any = this.compte_fictifs): number {
    if (!profile) {
      return 0;
    }

    const fields: ProfileFieldKey[] = [
      'photo_profil',
      'description',
      'ville',
      'pays',
      'age',
      'sexe',
      'interresser_par',
      'situation_matrimoniale',
      'profession',
      'langue',
      'taille',
      'forme_du_corps',
    ];

    const completed = fields.filter(field => this.hasValue(profile?.[field])).length;
    return Math.round((completed / fields.length) * 100);
  }

  getProfileQualityLabel(profile: any = this.compte_fictifs): string {
    const score = this.getProfileCompleteness(profile);

    if (score >= 85) {
      return 'Profil très complet';
    }

    if (score >= 60) {
      return 'Profil bien renseigné';
    }

    return 'Profil en cours de complétion';
  }

  getDescription(profile: any = this.compte_fictifs): string {
    return this.cleanText(profile?.description) || "Ce profil n'a pas encore de description.";
  }

  getLastUpdate(profile: any = this.compte_fictifs): string {
    const rawDate = this.cleanText(profile?.updatedAt) || this.cleanText(profile?.createdAt);

    if (!rawDate) {
      return 'Non renseigné';
    }

    const date = new Date(rawDate);
    if (Number.isNaN(date.getTime())) {
      return 'Non renseigné';
    }

    return new Intl.DateTimeFormat('fr-FR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(date);
  }

  getPhotoCount(profile: any = this.compte_fictifs): number {
    return this.getGalleryPhotos(profile).length;
  }

  navigateToChat(profilFictifId: number): void {
    if (!profilFictifId) {
      return;
    }

    this.router.navigate(['/dashboard/chat'], {
      queryParams: { profilFictifId }
    });
  }

  async blockProfile(profile: any): Promise<void> {
    if (await this.profileBlockService.confirmAndBlock(profile.id, this.getProfileName(profile))) {
      this.isBlocked = true;
      // Le serveur retire aussi le profil des favoris.
      this.loadFavorites();
    }
  }

  async unblockProfile(profile: any): Promise<void> {
    if (await this.profileBlockService.unblock(profile.id)) {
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

  navigateToSafety(profilFictifId: number): void {
    this.router.navigate(['/dashboard/securite'], {
      queryParams: { profileId: profilFictifId }
    });
  }

  trackByLabel(index: number, item: ProfileFact): string {
    return `${item.label}-${index}`;
  }

  trackByPhoto(index: number, photo: ProfilePhoto): string {
    return `${photo.src}-${index}`;
  }

  private resolvePhoto(photo: unknown, profile: any): string {
    const value = this.cleanText(photo);

    if (!value) {
      return this.getFallbackPhoto(profile);
    }

    if (/^(https?:|data:|blob:|\/)/i.test(value)) {
      return value;
    }

    return `${environment.urlDocBackend}/${value.replace(/\\/g, '/')}`;
  }

  private getFallbackPhoto(profile: any): string {
    const gender = this.cleanText(profile?.sexe || profile?.genre).toLowerCase();
    return gender.includes('homme') ? '/img/homme.com.png' : '/img/femme.png';
  }

  private formatValue(value: unknown, suffix = ''): string {
    if (!this.hasValue(value)) {
      return 'Non renseigné';
    }

    if (typeof value === 'boolean') {
      return value ? 'Oui' : 'Non';
    }

    const cleaned = this.cleanText(value);

    if (!suffix) {
      return cleaned;
    }

    const normalizedSuffix = suffix.trim().toLowerCase();
    const alreadyHasSuffix = normalizedSuffix && cleaned.toLowerCase().includes(normalizedSuffix);
    return alreadyHasSuffix ? cleaned : `${cleaned}${suffix}`;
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

  private hasValue(value: unknown): boolean {
    return this.cleanText(value) !== '';
  }
}
