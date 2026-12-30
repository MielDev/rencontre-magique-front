import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom, Observable } from 'rxjs';
import Swal from 'sweetalert2';
import { environment } from '../environments/environment';

export interface BlockedProfile {
  blockedAt: string;
  profile: {
    id: number;
    username: string | null;
    photo_profil: string | null;
    age: number | null;
    sexe: string | null;
    ville: string | null;
  };
}

@Injectable({
  providedIn: 'root'
})
export class ProfileBlockService {
  private apiUrl = `${environment.apiBase}/blocked-profiles`;

  constructor(private http: HttpClient) {}

  getBlockedProfiles(): Observable<BlockedProfile[]> {
    return this.http.get<BlockedProfile[]>(this.apiUrl);
  }

  /** Demande confirmation puis bloque. Renvoie true si le profil est bloqué. */
  async confirmAndBlock(profileId: number, name: string): Promise<boolean> {
    const { isConfirmed } = await Swal.fire({
      icon: 'question',
      title: 'Bloquer ce profil ?',
      text: `${name} ne pourra plus vous écrire, et vos échanges seront masqués. Vous pourrez débloquer ce profil depuis la page Sécurité.`,
      showCancelButton: true,
      confirmButtonText: 'Bloquer',
      cancelButtonText: 'Annuler',
      confirmButtonColor: 'var(--el-bordeaux)',
      cancelButtonColor: 'var(--el-gris)',
      reverseButtons: true,
    });

    return isConfirmed && this.run(this.http.post(this.apiUrl, { profileId }), 'Blocage impossible');
  }

  unblock(profileId: number): Promise<boolean> {
    return this.run(this.http.delete(`${this.apiUrl}/${profileId}`), 'Déblocage impossible');
  }

  private async run(request: Observable<unknown>, errorTitle: string): Promise<boolean> {
    try {
      await firstValueFrom(request);
      return true;
    } catch (error: any) {
      await Swal.fire({
        icon: 'error',
        title: errorTitle,
        text: error?.error?.message || 'Une erreur est survenue. Réessayez plus tard.',
        confirmButtonColor: 'var(--el-bordeaux)',
      });
      return false;
    }
  }
}
