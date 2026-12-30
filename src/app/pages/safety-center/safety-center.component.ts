import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { take } from 'rxjs';
import Swal from 'sweetalert2';

import { SafetyReportPayload, SafetyReportService } from '../../services/safety-report.service';
import { BlockedProfile, ProfileBlockService } from '../../services/profile-block.service';
import { PhotoFallbackDirective } from '../../directives/photo-fallback.directive';
import { AuthService } from '../../services/auth.service';
import { HeartLoaderComponent } from '../heart-loader/heart-loader.component';

@Component({
  selector: 'app-safety-center',
  standalone: true,
  imports: [PhotoFallbackDirective, CommonModule, FormsModule, RouterModule, HeartLoaderComponent],
  templateUrl: './safety-center.component.html',
  styleUrl: './safety-center.component.css'
})
export class SafetyCenterComponent implements OnInit {
  isLoading = false;
  isSubmitting = false;
  isDarkMode = false;
  myReports: any[] = [];
  blockedProfiles: BlockedProfile[] = [];

  reasons = [
    { value: 'harassment', label: 'Harcèlement ou pression' },
    { value: 'fake_profile', label: 'Profil suspect' },
    { value: 'payment_request', label: "Demande d'argent" },
    { value: 'inappropriate_content', label: 'Contenu inapproprié' },
    { value: 'security_concern', label: 'Risque de sécurité' },
    { value: 'other', label: 'Autre situation' },
  ];

  reportForm: SafetyReportPayload = {
    reportedProfileId: null,
    conversationId: null,
    reason: 'security_concern',
    details: '',
  };

  constructor(
    private route: ActivatedRoute,
    private safetyReportService: SafetyReportService,
    private authService: AuthService,
    private profileBlockService: ProfileBlockService
  ) {}

  ngOnInit(): void {
    this.route.queryParams.pipe(take(1)).subscribe(params => {
      this.reportForm.reportedProfileId = this.toOptionalNumber(params['profileId']);
      this.reportForm.conversationId = this.toOptionalNumber(params['conversationId']);
    });

    this.loadMyReports();
    this.loadBlockedProfiles();
  }

  async unblock(profileId: number): Promise<void> {
    if (await this.profileBlockService.unblock(profileId)) {
      this.blockedProfiles = this.blockedProfiles.filter(item => item.profile.id !== profileId);
    }
  }

  submitReport(): void {
    const details = this.reportForm.details.trim();
    const hasTarget = Boolean(this.reportForm.reportedProfileId || this.reportForm.conversationId);

    if (!hasTarget) {
      Swal.fire({
        icon: 'info',
        title: 'Signalement ciblé',
        text: 'Ouvrez cette page depuis un profil ou une conversation pour signaler un cas précis.',
        confirmButtonText: 'OK'
      });
      return;
    }

    if (details.length < 12) {
      Swal.fire({
        icon: 'warning',
        title: 'Détails manquants',
        text: 'Expliquez brièvement ce qui vous inquiète.',
        confirmButtonText: 'OK'
      });
      return;
    }

    this.isSubmitting = true;
    this.safetyReportService.createReport({
      ...this.reportForm,
      details,
    }).subscribe({
      next: () => {
        this.isSubmitting = false;
        this.reportForm.details = '';
        this.loadMyReports();
        Swal.fire({
          icon: 'success',
          title: 'Signalement envoyé',
          text: 'La modération peut maintenant analyser la situation.',
          confirmButtonText: 'OK'
        });
      },
      error: error => {
        this.isSubmitting = false;
        if (this.authService.handleInvalidSession(error)) {
          return;
        }

        Swal.fire({
          icon: 'error',
          title: 'Signalement impossible',
          text: error.error?.message || 'Une erreur est survenue.',
          confirmButtonText: 'OK'
        });
      }
    });
  }

  getReasonLabel(reason: string): string {
    return this.reasons.find(item => item.value === reason)?.label || 'Signalement';
  }

  getStatusLabel(status: string): string {
    const labels: Record<string, string> = {
      new: 'Nouveau',
      reviewing: 'En cours',
      resolved: 'Traité',
      dismissed: 'Classé',
    };

    return labels[status] || status;
  }

  private loadBlockedProfiles(): void {
    this.profileBlockService.getBlockedProfiles().subscribe({
      next: blocked => this.blockedProfiles = blocked,
      error: error => console.error('Erreur lors de la lecture des blocages:', error)
    });
  }

  private loadMyReports(): void {
    this.isLoading = true;
    this.safetyReportService.getMyReports().subscribe({
      next: reports => {
        this.myReports = reports || [];
        this.isLoading = false;
      },
      error: error => {
        this.isLoading = false;
        if (this.authService.handleInvalidSession(error)) {
          return;
        }
        console.error('Erreur lors du chargement des signalements:', error);
      }
    });
  }

  private toOptionalNumber(value: unknown): number | null {
    const parsed = Number(value);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  }
}
