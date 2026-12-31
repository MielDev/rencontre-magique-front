import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom, Observable, tap } from 'rxjs';
import { environment } from '../environments/environment';

interface NotificationProfile {
  id: number;
  username: string | null;
  photo_profil: string | null;
  sexe: string | null;
}

interface NotificationBase {
  id: string;
  date: string;
  unread: boolean;
}

export type AppNotification = NotificationBase & (
  | { type: 'message'; conversationId: number; count: number; profile: NotificationProfile | null }
  | { type: 'purchase'; coins: number }
  | { type: 'refund'; amount: number; currency: string; coins: number }
  | { type: 'report'; status: 'reviewing' | 'resolved' | 'dismissed'; profile: NotificationProfile | null }
);

interface NotificationList {
  unread: number;
  notifications: AppNotification[];
}

@Injectable({
  providedIn: 'root'
})
export class NotificationService {
  private apiUrl = `${environment.apiBase}/notifications`;

  /** Nombre affiché sur la cloche. */
  readonly unreadCount = signal(0);

  constructor(private http: HttpClient) {}

  load(): Observable<NotificationList> {
    return this.http.get<NotificationList>(this.apiUrl).pipe(
      tap(({ unread }) => this.unreadCount.set(unread))
    );
  }

  /** Met la cloche à jour sans déranger le membre en cas d'échec. */
  async refresh(): Promise<void> {
    try {
      await firstValueFrom(this.load());
    } catch {
      // Le prochain passage réessaiera.
    }
  }

  /** Les achats et signalements ne sont plus nouveaux ; un message le reste jusqu'à sa lecture. */
  async markAsSeen(): Promise<void> {
    try {
      await firstValueFrom(this.http.put(`${this.apiUrl}/seen`, {}));
      await this.refresh();
    } catch {
      // Ils resteront signalés comme nouveaux.
    }
  }
}
