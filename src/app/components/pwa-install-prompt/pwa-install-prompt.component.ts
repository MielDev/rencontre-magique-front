import { CommonModule, isPlatformBrowser } from '@angular/common';
import { Component, Inject, OnDestroy, OnInit, PLATFORM_ID } from '@angular/core';

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
};

@Component({
  selector: 'app-pwa-install-prompt',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './pwa-install-prompt.component.html',
  styleUrl: './pwa-install-prompt.component.css'
})
export class PwaInstallPromptComponent implements OnInit, OnDestroy {
  isVisible = false;
  isIosInstall = false;
  installInProgress = false;
  private deferredPrompt: BeforeInstallPromptEvent | null = null;
  private readonly dismissStorageKey = 'rencontre-magique-pwa-dismissed-at';
  private readonly dismissDelay = 3 * 24 * 60 * 60 * 1000;

  private readonly beforeInstallPromptHandler = (event: Event) => {
    event.preventDefault();
    this.deferredPrompt = event as BeforeInstallPromptEvent;

    if (!this.wasRecentlyDismissed()) {
      this.isVisible = true;
    }
  };

  private readonly appInstalledHandler = () => {
    this.deferredPrompt = null;
    this.isVisible = false;
    this.clearDismissedAt();
  };

  constructor(@Inject(PLATFORM_ID) private readonly platformId: object) {}

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId) || this.isStandalone()) {
      return;
    }

    window.addEventListener('beforeinstallprompt', this.beforeInstallPromptHandler);
    window.addEventListener('appinstalled', this.appInstalledHandler);

    if (this.isIosDevice() && !this.wasRecentlyDismissed()) {
      this.isIosInstall = true;
      window.setTimeout(() => {
        if (!this.deferredPrompt && !this.isStandalone()) {
          this.isVisible = true;
        }
      }, 1200);
    }
  }

  ngOnDestroy(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    window.removeEventListener('beforeinstallprompt', this.beforeInstallPromptHandler);
    window.removeEventListener('appinstalled', this.appInstalledHandler);
  }

  async installApp(): Promise<void> {
    if (this.isIosInstall || !this.deferredPrompt) {
      this.isIosInstall = true;
      return;
    }

    this.installInProgress = true;
    await this.deferredPrompt.prompt();
    const choice = await this.deferredPrompt.userChoice;
    this.installInProgress = false;
    this.deferredPrompt = null;

    if (choice.outcome === 'accepted') {
      this.isVisible = false;
      return;
    }

    this.dismiss();
  }

  dismiss(): void {
    this.setDismissedAt();
    this.isVisible = false;
  }

  private wasRecentlyDismissed(): boolean {
    const dismissedAt = this.getDismissedAt();
    return Boolean(dismissedAt && Date.now() - dismissedAt < this.dismissDelay);
  }

  private getDismissedAt(): number {
    try {
      return Number(localStorage.getItem(this.dismissStorageKey));
    } catch (_error) {
      return 0;
    }
  }

  private setDismissedAt(): void {
    try {
      localStorage.setItem(this.dismissStorageKey, String(Date.now()));
    } catch (_error) {
      return;
    }
  }

  private clearDismissedAt(): void {
    try {
      localStorage.removeItem(this.dismissStorageKey);
    } catch (_error) {
      return;
    }
  }

  private isStandalone(): boolean {
    return window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
  }

  private isIosDevice(): boolean {
    return /iphone|ipad|ipod/i.test(window.navigator.userAgent);
  }
}
