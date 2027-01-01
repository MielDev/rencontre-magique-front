import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, ElementRef, OnInit, ViewChild, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { finalize } from 'rxjs';

import { PhotoFallbackDirective } from '../../directives/photo-fallback.directive';
import { getProfilePhoto } from '../../profile-photo';
import { AuthService } from '../../services/auth.service';
import { ClientService } from '../../services/client.service';
import { CompteFictifService } from '../../services/compte-fictif.service';
import { ConversationService } from '../../services/conversations.service';
import { BlockedProfile, ProfileBlockService } from '../../services/profile-block.service';
import { SafetyReportService } from '../../services/safety-report.service';
import '../../locale-fr';

/** Profil signalé, et la conversation concernée s'il y en a une. */
interface Target {
  profileId: number;
  conversationId: number | null;
  name: string;
  photo: string;
}

const REASONS = [
  { value: 'harassment', label: 'Harcèlement ou pression' },
  { value: 'fake_profile', label: 'Profil suspect' },
  { value: 'payment_request', label: 'Demande d\'argent' },
  { value: 'inappropriate_content', label: 'Contenu inapproprié' },
  { value: 'security_concern', label: 'Risque de sécurité' },
  { value: 'other', label: 'Autre situation' }
];
const DEFAULT_REASON = 'security_concern';
const DETAILS_MIN = 12;
const STEPS: Record<string, number> = { new: 0, reviewing: 1, resolved: 2, dismissed: 2 };

@Component({
  selector: 'app-safety-center',
  standalone: true,
  imports: [CommonModule, FormsModule, PhotoFallbackDirective],
  templateUrl: './safety-center.component.html',
  styleUrl: './safety-center.component.css'
})
export class SafetyCenterComponent implements OnInit {
  @ViewChild('sentPanel') private sentPanel?: ElementRef<HTMLElement>;

  private readonly route = inject(ActivatedRoute);
  private readonly safetyReportService = inject(SafetyReportService);
  private readonly authService = inject(AuthService);
  private readonly clientService = inject(ClientService);
  private readonly conversationService = inject(ConversationService);
  private readonly compteFictifService = inject(CompteFictifService);
  private readonly profileBlockService = inject(ProfileBlockService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;

  readonly reasons = REASONS;
  readonly getPhoto = getProfilePhoto;

  isLoading = true;
  isSubmitting = false;
  failure = '';
  reportsError = false;
  reports: any[] = [];
  blockedProfiles: BlockedProfile[] = [];

  /** Profils des conversations du membre, pour signaler sans repasser par leur page. */
  people: Target[] = [];
  target: Target | null = null;
  reason = DEFAULT_REASON;
  details = '';
  /** Profil du signalement qui vient de partir. */
  sentTo: Target | null = null;

  ngOnInit(): void {
    const params = this.route.snapshot.queryParamMap;
    this.loadTarget(Number(params.get('profileId')) || null, Number(params.get('conversationId')) || null);
    this.loadPeople();
    this.loadReports();
    this.loadBlockedProfiles();
  }

  // ── Profil signalé ───────────────────────────────────────
  private toTarget(profile: any, profileId: number, conversationId: number | null): Target {
    return { profileId, conversationId, name: profile?.username || 'Profil EasyLova', photo: getProfilePhoto(profile) };
  }

  private loadTarget(profileId: number | null, conversationId: number | null): void {
    if (!profileId) {
      return;
    }
    this.compteFictifService.getCompte_fictif(profileId).subscribe({
      next: profile => (this.target = this.toTarget(profile, profileId, conversationId)),
      // Le signalement reste possible sans le nom ni la photo.
      error: () => (this.target = this.toTarget(null, profileId, conversationId))
    });
  }

  private loadPeople(): void {
    this.clientService.getCurrentClient().subscribe({
      next: client => this.conversationService.getAllConversationByClt(client.id).subscribe({
        next: (conversations: any[]) => {
          const known = new Map(conversations.map(({ id, profil_fictif_id: profileId, ProfilFictif }) =>
            [profileId, this.toTarget(ProfilFictif, profileId, id)]));
          this.people = [...known.values()].sort((a, b) => a.name.localeCompare(b.name, 'fr'));
        },
        error: error => console.error('Erreur lors du chargement des conversations:', error)
      }),
      error: error => this.authService.handleInvalidSession(error)
    });
  }

  chooseTargetById(profileId: string): void {
    this.target = this.people.find(person => person.profileId === Number(profileId)) ?? null;
    this.failure = '';
  }

  // ── Envoi ────────────────────────────────────────────────
  submitReport(): void {
    const details = this.details.trim();
    if (this.isSubmitting) {
      return;
    }
    if (!this.target) {
      this.refuse('Indiquez qui vous voulez signaler.', '#report-target');
      return;
    }
    if (details.length < DETAILS_MIN) {
      this.refuse('Expliquez en quelques mots ce qui s\'est passé.', '#report-details');
      return;
    }

    const target = this.target;
    this.failure = '';
    this.isSubmitting = true;
    this.safetyReportService.createReport({
      reportedProfileId: target.profileId,
      conversationId: target.conversationId,
      reason: this.reason,
      details
    }).pipe(finalize(() => (this.isSubmitting = false))).subscribe({
      next: () => {
        this.sentTo = target;
        this.details = '';
        this.loadReports();
        this.cdr.detectChanges();
        this.sentPanel?.nativeElement.focus();
      },
      error: error => {
        if (!this.authService.handleInvalidSession(error)) {
          this.failure = error.error?.message || 'Le signalement n\'a pas pu être envoyé. Réessayez.';
        }
      }
    });
  }

  private refuse(message: string, field: string): void {
    this.failure = message;
    this.host.querySelector<HTMLElement>(field)?.focus();
  }

  startAgain(): void {
    this.sentTo = null;
    this.target = null;
    this.reason = DEFAULT_REASON;
  }

  // ── Suivi ────────────────────────────────────────────────
  loadReports(): void {
    this.reportsError = false;
    this.safetyReportService.getMyReports().pipe(finalize(() => (this.isLoading = false))).subscribe({
      next: reports => (this.reports = reports || []),
      error: error => {
        if (!this.authService.handleInvalidSession(error)) {
          this.reportsError = true;
        }
      }
    });
  }

  getReasonLabel(reason: string): string {
    return this.reasons.find(item => item.value === reason)?.label || 'Signalement';
  }

  getStep(status: string): number {
    return STEPS[status] ?? 0;
  }

  getSteps(status: string): string[] {
    return ['Envoyé', 'En cours d\'examen', status === 'dismissed' ? 'Classé sans suite' : 'Traité'];
  }

  // ── Blocages ─────────────────────────────────────────────
  private loadBlockedProfiles(): void {
    this.profileBlockService.getBlockedProfiles().subscribe({
      next: blocked => (this.blockedProfiles = blocked),
      error: error => console.error('Erreur lors de la lecture des blocages:', error)
    });
  }

  isBlocked(profileId: number): boolean {
    return this.blockedProfiles.some(({ profile }) => profile.id === profileId);
  }

  async block({ profileId, name }: Target): Promise<void> {
    if (await this.profileBlockService.confirmAndBlock(profileId, name)) {
      this.loadBlockedProfiles();
    }
  }

  async unblock(profileId: number): Promise<void> {
    if (await this.profileBlockService.unblock(profileId)) {
      this.blockedProfiles = this.blockedProfiles.filter(item => item.profile.id !== profileId);
    }
  }
}
