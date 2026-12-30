import { ProfileCardData } from '../components/profile-card/profile-card.component';
import { Injectable } from '@angular/core';
import { environment } from '../environments/environment';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface ProfileSearchFilters {
  lieu: string;
  sexe: string;
  ageMax: number | null;
  langue: string;
  interets: string[];
}

export interface ProfileSearchResult {
  profiles: ProfileCardData[];
  total: number;
  page: number;
  totalPages: number;
}

@Injectable({
  providedIn: 'root'
})
export class CompteFictifService {
  private apiUrl = `${environment.apiBase}/profil-fictifs`;

  constructor(private http: HttpClient) {}

  getCompte_fictifs(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}`);
  }

  getDailySelection(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/daily-selection`);
  }

  /** Cherche dans tous les profils, pas seulement dans la sélection du jour. */
  search(filters: ProfileSearchFilters, page: number): Observable<ProfileSearchResult> {
    return this.http.get<ProfileSearchResult>(`${this.apiUrl}/search`, {
      params: {
        lieu: filters.lieu,
        sexe: filters.sexe,
        ageMax: filters.ageMax ?? '',
        langue: filters.langue,
        interets: filters.interets.join(','),
        page,
      },
    });
  }

  getCompte_fictif(id: number): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/${id}`);
  }

  createCompte_fictif(compte_fictifData: any): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}`, compte_fictifData);
  }

  updateCompte_fictif(id: number, compte_fictifData: any): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/${id}`, compte_fictifData);
  }

  deleteCompte_fictif(id: number): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}/${id}`);
  }
}
