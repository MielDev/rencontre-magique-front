import { Injectable, inject, signal } from '@angular/core';
import { environment } from '../environments/environment';
import { SettingsService } from './settings.service';

type Choice = 'accepted' | 'refused';

const STORAGE_KEY = 'easylova-cookies';
/** Le choix est redemandé au bout de six mois. */
const CHOICE_DURATION = 182 * 24 * 60 * 60 * 1000;

/** Aucun script ni cookie de Google n'est chargé avant un accord explicite. */
@Injectable({
  providedIn: 'root'
})
export class CookieConsentService {
  readonly isBannerOpen = signal(false);

  private readonly settings = inject(SettingsService);
  private choice: Choice | null = this.readChoice();
  private isTrackingLoaded = false;

  constructor() {
    if (this.choice === 'accepted') {
      this.loadTracking();
    }
    this.isBannerOpen.set(this.choice === null);
  }

  openBanner(): void {
    this.isBannerOpen.set(true);
  }

  accept(): void {
    this.saveChoice('accepted');
    this.isBannerOpen.set(false);
    this.loadTracking();
  }

  refuse(): void {
    this.saveChoice('refused');
    this.isBannerOpen.set(false);
    this.deleteTrackingCookies();

    // Un script déjà lancé ne peut être arrêté qu'en rechargeant la page.
    if (this.isTrackingLoaded) {
      window.location.reload();
    }
  }

  trackPurchase(transactionId: string, amount: number, packId: string): void {
    if (!this.isTrackingLoaded) {
      return;
    }

    this.gtag('event', 'conversion_event_purchase_1', {
      currency: 'EUR',
      transaction_id: transactionId,
      value: amount,
      items: [{ item_name: 'Subscription', item_id: packId, price: amount, quantity: 1 }],
      payment_type: 'PayPal'
    });
  }

  private async loadTracking(): Promise<void> {
    // Les essais ne doivent pas fausser les statistiques.
    if (!environment.production) {
      return;
    }

    const settings = await this.settings.load().catch(() => null);
    // Le visiteur a pu refuser pendant l'attente.
    if (!settings || this.isTrackingLoaded || this.choice !== 'accepted') {
      return;
    }

    const { googleTagManagerId, googleAnalyticsId } = settings;
    if (!googleTagManagerId && !googleAnalyticsId) {
      return;
    }

    this.isTrackingLoaded = true;
    if (googleTagManagerId) {
      this.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
      this.addScript(`https://www.googletagmanager.com/gtm.js?id=${googleTagManagerId}`);
    }

    if (googleAnalyticsId) {
      this.gtag('js', new Date());
      this.gtag('config', googleAnalyticsId);
      this.addScript(`https://www.googletagmanager.com/gtag/js?id=${googleAnalyticsId}`);
    }
  }

  private get dataLayer(): unknown[] {
    const page = window as Window & { dataLayer?: unknown[] };
    return (page.dataLayer ??= []);
  }

  // Google attend l'objet « arguments » lui-même, pas un tableau.
  private gtag(..._args: unknown[]): void {
    this.dataLayer.push(arguments);
  }

  private addScript(src: string): void {
    const script = document.createElement('script');
    script.async = true;
    script.src = src;
    document.head.appendChild(script);
  }

  private deleteTrackingCookies(): void {
    const names = document.cookie.split(';')
      .map(cookie => cookie.split('=')[0].trim())
      .filter(name => /^(_ga|_gid|_gat|_gcl)/.test(name));

    // Google pose ses cookies sur le domaine principal : on couvre chaque niveau.
    const parts = window.location.hostname.split('.');
    const domains = parts.map((_, index) => `;domain=.${parts.slice(index).join('.')}`);
    for (const name of names) {
      for (const domain of ['', ...domains]) {
        document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/${domain}`;
      }
    }
  }

  private readChoice(): Choice | null {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      const isValid = saved && Date.now() - saved.date < CHOICE_DURATION;
      return isValid && ['accepted', 'refused'].includes(saved.choice) ? saved.choice : null;
    } catch {
      return null;
    }
  }

  private saveChoice(choice: Choice): void {
    this.choice = choice;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ choice, date: Date.now() }));
    } catch {
      // Stockage indisponible : le choix vaut pour cette visite.
    }
  }
}
