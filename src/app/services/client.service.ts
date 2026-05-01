import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { environment } from '../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class ClientService {
  private apiUrl = `${environment.apiBase}/clients`; // Endpoint des clients

  constructor(private http: HttpClient) {}

  // Créer un nouveau client
  createClient(clientData: any): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}`, clientData).pipe(
      catchError(this.handleError)
    );
  }

  // Récupérer tous les clients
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

  // Récupérer un client par ID
  getClientById(id: string): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/${id}`).pipe(
      catchError(this.handleError)
    );
  }

  // Mettre à jour un client
  updateClient(id: string, updateData: any): Observable<any> {
    console.log(`Updating client with ID: ${id}`, updateData);
    return this.http.put<any>(`${this.apiUrl}/${id}`, updateData).pipe(
      catchError(this.handleError)
    );
  }

  // Mettre à les piece un client
  updateCoinsClient(clientId: string, updateData: any): Observable<any> {
    console.log(`Updating coins client with ID: ${clientId}`, updateData);
    return this.http.put<any>(`${this.apiUrl}/credit/${clientId}`, updateData).pipe(
      catchError(this.handleError)
    );
  }

  // Supprimer un client
  deleteClient(id: string): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}/${id}`).pipe(
      catchError(this.handleError)
    );
  }

  // Gérer les erreurs
  private handleError(error: HttpErrorResponse): Observable<never> {
    if (error.error instanceof ErrorEvent) {
      console.error('Une erreur côté client est survenue:', error.error.message);
    } else {
      console.error(
        `Le backend a retourné un code d'erreur ${error.status}, ` +
        `le contenu était: ${error.error}`
      );
    }
    return throwError(() => new Error('Une erreur est survenue; veuillez réessayer plus tard.'));
  }
}
