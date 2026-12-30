import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom, Observable, tap } from 'rxjs';
import Swal from 'sweetalert2';
import { environment } from '../environments/environment';
import { ProfileCardData } from '../components/profile-card/profile-card.component';

@Injectable({
  providedIn: 'root'
})
export class FavoriteService {
  private apiUrl = `${environment.apiBase}/favorite-profiles`;
  private readonly ids = signal<ReadonlySet<number>>(new Set());
  private readonly pending = new Set<number>();

  constructor(private http: HttpClient) {}

  /** À appeler à l'ouverture de chaque page qui affiche des cœurs. */
  load(): Observable<ProfileCardData[]> {
    return this.http.get<ProfileCardData[]>(this.apiUrl).pipe(
      tap(profiles => this.ids.set(new Set(profiles.map(profile => profile.id))))
    );
  }

  isFavorite(profileId: number): boolean {
    return this.ids().has(profileId);
  }

  /** Le cœur change tout de suite, puis revient en arrière si le serveur refuse. */
  async toggle(profileId: number): Promise<void> {
    if (this.pending.has(profileId)) {
      return;
    }

    const add = !this.isFavorite(profileId);
    this.pending.add(profileId);
    this.setLocal(profileId, add);

    try {
      await firstValueFrom(add
        ? this.http.post(this.apiUrl, { profileId })
        : this.http.delete(`${this.apiUrl}/${profileId}`));
    } catch (error: any) {
      this.setLocal(profileId, !add);
      Swal.fire({
        icon: 'error',
        title: 'Favori non enregistré',
        text: error?.error?.message || 'Une erreur est survenue. Réessayez plus tard.',
        confirmButtonColor: 'var(--el-bordeaux)',
      });
    } finally {
      this.pending.delete(profileId);
    }
  }

  private setLocal(profileId: number, favorite: boolean): void {
    this.ids.update(current => {
      const next = new Set(current);
      favorite ? next.add(profileId) : next.delete(profileId);
      return next;
    });
  }
}
