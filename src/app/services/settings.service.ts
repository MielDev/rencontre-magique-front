import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { environment } from '../environments/environment';
import { Interest, setInterests } from '../interests';

export interface PublicSettings {
  maxMessageLength: number;
  interests: Interest[];
  contactEmail: string;
  supportEmail: string;
  reportEmail: string;
  privacyEmail: string;
  googleTagManagerId: string;
  googleAnalyticsId: string;
  paypalClientId: string;
}

export type ContactEmail = 'contactEmail' | 'supportEmail' | 'reportEmail' | 'privacyEmail';

/** Paramètres réglés dans le back-office. */
@Injectable({
  providedIn: 'root'
})
export class SettingsService {
  /** null tant que le serveur n'a pas répondu. */
  readonly settings = signal<PublicSettings | null>(null);

  private readonly http = inject(HttpClient);
  private request?: Promise<PublicSettings>;

  /** Une seule demande par visite. Après un échec, l'appel suivant réessaie. */
  load(): Promise<PublicSettings> {
    this.request ??= firstValueFrom(this.http.get<PublicSettings>(`${environment.apiBase}/settings/public`))
      .then(settings => {
        setInterests(settings.interests);
        this.settings.set(settings);
        return settings;
      })
      .catch(error => {
        this.request = undefined;
        throw error;
      });
    return this.request;
  }

  /** Lien d'écriture, ou la page Contact tant que l'adresse n'est pas connue. */
  mailLink(name: ContactEmail, subject = ''): string {
    const email = this.settings()?.[name];
    if (!email) {
      return '/contact';
    }
    return `mailto:${email}${subject ? `?subject=${encodeURIComponent(subject)}` : ''}`;
  }
}
