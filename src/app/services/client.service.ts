import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, Subject, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { Client } from '../interfaces/client';
import { environment } from '../environments/environment';

export type PhotoField = 'photo_profil' | 'photo1' | 'photo2' | 'photo3' | 'photo4';

@Injectable({
  providedIn: 'root'
})
export class ClientService {
  private apiUrl = `${environment.apiBase}/clients`;

  /** Le solde vient de changer : l'en-tête se met à jour sans attendre. */
  readonly balanceChanged$ = new Subject<void>();

  constructor(private http: HttpClient) {}

  getAllClients(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}`).pipe(
      catchError(this.handleError)
    );
  }

  getCurrentClient(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/me`).pipe(
      catchError(this.handleError)
    );
  }

  getClientById(id: string): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/${id}`).pipe(
      catchError(this.handleError)
    );
  }

  updateClient(id: string, updateData: any): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/${id}`, updateData).pipe(
      catchError(this.handleError)
    );
  }

  setMainPhoto(field: PhotoField): Observable<Client> {
    return this.http.put<Client>(`${this.apiUrl}/me/photos/main`, { field }).pipe(
      catchError(this.handleError)
    );
  }

  deletePhoto(field: PhotoField): Observable<Client> {
    return this.http.delete<Client>(`${this.apiUrl}/me/photos/${field}`).pipe(
      catchError(this.handleError)
    );
  }

  deleteCurrentClient(password: string): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}/me`, { body: { password } }).pipe(
      catchError(this.handleError)
    );
  }

  updateCoinsClient(clientId: string, updateData: any): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/credit/${clientId}`, updateData).pipe(
      catchError(this.handleError)
    );
  }

  deleteClient(id: string): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}/${id}`).pipe(
      catchError(this.handleError)
    );
  }

  private handleError(error: HttpErrorResponse): Observable<never> {
    if (error.error instanceof ErrorEvent) {
      console.error('Une erreur cote client est survenue:', error.error.message);
    } else {
      console.error(
        `Le backend a retourne un code d'erreur ${error.status}, ` +
        `le contenu etait: ${JSON.stringify(error.error)}`
      );
    }

    const normalizedError = new Error('Une erreur est survenue; veuillez reessayer plus tard.') as Error & {
      status?: number;
      backendError?: any;
    };
    normalizedError.status = error.status;
    normalizedError.backendError = error.error;
    return throwError(() => normalizedError);
  }
}
