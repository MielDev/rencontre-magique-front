import { Component, OnInit, OnDestroy } from '@angular/core';
import { AuthService } from '../../../services/auth.service';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { Client } from '../../../interfaces/client';
import { Subscription } from 'rxjs';
import { ClientService } from '../../../services/client.service';
import { NotificationService } from '../../../services/notification.service';

@Component({
  selector: 'app-header-dash',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './header-dash.component.html',
  styleUrl: './header-dash.component.css'
})
export class HeaderDashComponent implements OnInit, OnDestroy {
  isMobileMenuOpen = false;
  clientInfo: any = {};
  clientLog: Client | null = null;
  clients: Client[] = [];
  isLoading = false;
  private intervalId: any;
  private balanceSubscription?: Subscription;
  private notificationIntervalId?: ReturnType<typeof setInterval>;

  constructor(
    private authService: AuthService,
    private clientService: ClientService,
    private router: Router,
    private notificationService: NotificationService
  ) {}

  ngOnInit() {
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

        console.error('Erreur lors de la recuperation du client connecte:', error);
      }
    });

    this.intervalId = setInterval(() => this.updateCoins(), 5000);
    this.balanceSubscription = this.clientService.balanceChanged$.subscribe(() => this.updateCoins());

    void this.notificationService.refresh();
    this.notificationIntervalId = setInterval(() => void this.notificationService.refresh(), 20000);
  }

  ngOnDestroy() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
    }
    clearInterval(this.notificationIntervalId);
    this.balanceSubscription?.unsubscribe();
  }

  updateCoins() {
    if (!this.clientLog) {
      return;
    }

    this.clientService.getCurrentClient().subscribe({
      next: (updatedClient: Client) => {
        this.clientLog = updatedClient;
        this.clients = updatedClient ? [updatedClient] : [];
      },
      error: (error) => {
        if (this.authService.handleInvalidSession(error)) {
          return;
        }

        console.error('Erreur lors de la mise a jour du client connecte:', error);
      }
    });
  }

  get unreadNotifications(): number {
    return this.notificationService.unreadCount();
  }

  onLogout(): void {
    this.closeMobileMenu();
    localStorage.removeItem('token');
    sessionStorage.removeItem('token');
    this.router.navigate(['/']);
  }

  toggleMobileMenu() {
    this.isMobileMenuOpen = !this.isMobileMenuOpen;
  }

  closeMobileMenu(): void {
    this.isMobileMenuOpen = false;
  }
}
