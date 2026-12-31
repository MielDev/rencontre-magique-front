import { DatePipe, formatCurrency, getCurrencySymbol } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { Params, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import '../../locale-fr';
import { AppNotification, NotificationService } from '../../services/notification.service';

const REPORT_TEXTS = {
  reviewing: 'est en cours d’examen.',
  resolved: 'a été traité.',
  dismissed: 'a été examiné et classé sans suite.',
};

@Component({
  selector: 'app-notifications',
  standalone: true,
  imports: [DatePipe, RouterLink],
  templateUrl: './notifications.component.html',
  styleUrls: ['../dashboard/dashboard.component.css', '../favorites/favorites.component.css', './notifications.component.css'],
})
export class NotificationsComponent implements OnInit {
  notifications: AppNotification[] | null = null;
  hasError = false;

  constructor(private notificationService: NotificationService, private authService: AuthService) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.hasError = false;
    this.notificationService.load().subscribe({
      next: ({ notifications }) => {
        this.notifications = notifications;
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
        return `Votre achat est confirmé : ${notification.coins} jetons ajoutés à votre solde.`;
      case 'refund': {
        const { amount, currency, coins } = notification;
        const refund = `Votre achat a été remboursé (${formatCurrency(amount, 'fr', getCurrencySymbol(currency, 'narrow'), currency)})`;
        return coins ? `${refund} : ${coins} jetons retirés de votre solde.` : `${refund}.`;
      }
      case 'report': {
        const name = notification.profile?.username;
        return `Votre signalement${name ? ` concernant ${name}` : ''} ${REPORT_TEXTS[notification.status]}`;
      }
    }
  }
}
