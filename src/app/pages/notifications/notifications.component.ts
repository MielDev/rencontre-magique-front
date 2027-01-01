import { DatePipe, formatCurrency, getCurrencySymbol } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { Params, RouterLink } from '@angular/router';
import { PhotoFallbackDirective } from '../../directives/photo-fallback.directive';
import { getProfilePhoto } from '../../profile-photo';
import { AuthService } from '../../services/auth.service';
import '../../locale-fr';
import { AppNotification, NotificationService } from '../../services/notification.service';

const REPORT_TEXTS = {
  reviewing: 'est en cours d’examen.',
  resolved: 'a été traité.',
  dismissed: 'a été examiné et classé sans suite.',
};

interface NotificationDay {
  label: string;
  notifications: AppNotification[];
}

@Component({
  selector: 'app-notifications',
  standalone: true,
  imports: [DatePipe, RouterLink, PhotoFallbackDirective],
  templateUrl: './notifications.component.html',
  styleUrl: './notifications.component.css',
})
export class NotificationsComponent implements OnInit {
  /** null tant que les notifications ne sont pas chargées. */
  days: NotificationDay[] | null = null;
  hasError = false;

  constructor(private notificationService: NotificationService, private authService: AuthService) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.hasError = false;
    this.notificationService.load().subscribe({
      next: ({ notifications }) => {
        this.days = this.groupByDay(notifications);
        // La liste garde ses repères « nouveau » pendant cette visite.
        void this.notificationService.markAsSeen();
      },
      error: error => {
        if (error?.status === 401) {
          this.authService.handleInvalidSession(error);
          return;
        }
        this.hasError = true;
      },
    });
  }

  private groupByDay(notifications: AppNotification[]): NotificationDay[] {
    const days: NotificationDay[] = [];
    for (const notification of notifications) {
      const label = this.getDayLabel(new Date(notification.date));
      const day = days.find(known => known.label === label);
      day ? day.notifications.push(notification) : days.push({ label, notifications: [notification] });
    }
    return days;
  }

  private getDayLabel(date: Date): string {
    const daysAgo = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(date).setHours(0, 0, 0, 0)) / 86400000);
    if (daysAgo < 2) {
      return daysAgo === 1 ? 'Hier' : 'Aujourd’hui';
    }
    return date.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }).replace(/^./, letter => letter.toUpperCase());
  }

  getPhoto(notification: AppNotification): string | null {
    return 'profile' in notification && notification.profile ? getProfilePhoto(notification.profile) : null;
  }

  getIcon(notification: AppNotification): string {
    return { message: 'bi-chat-heart', purchase: 'bi-coin', refund: 'bi-arrow-counterclockwise', report: 'bi-shield-check' }[notification.type];
  }

  getLink(notification: AppNotification): string {
    return { message: '/dashboard/chat', purchase: '/dashboard/buy-coins', refund: '/dashboard/buy-coins', report: '/dashboard/securite' }[notification.type];
  }

  getParams(notification: AppNotification): Params | null {
    return notification.type === 'message' ? { conversationId: notification.conversationId } : null;
  }

  getText(notification: AppNotification): string {
    switch (notification.type) {
      case 'message': {
        const name = notification.profile?.username || 'un profil';
        return notification.count > 1 ? `${notification.count} nouveaux messages de ${name}` : `Nouveau message de ${name}`;
      }
      case 'purchase':
        return `Votre achat est confirmé\u00a0: ${notification.coins} jetons ajoutés à votre solde.`;
      case 'refund': {
        const { amount, currency, coins } = notification;
        const refund = `Votre achat a été remboursé (${formatCurrency(amount, 'fr', getCurrencySymbol(currency, 'narrow'), currency)})`;
        return coins ? `${refund}\u00a0: ${coins} jetons retirés de votre solde.` : `${refund}.`;
      }
      case 'report': {
        const name = notification.profile?.username;
        return `Votre signalement${name ? ` concernant ${name}` : ''} ${REPORT_TEXTS[notification.status]}`;
      }
    }
  }
}
