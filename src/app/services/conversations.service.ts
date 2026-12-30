import { environment } from '../environments/environment';
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class ConversationService {

  private apiUrl = `${environment.apiBase}/conversations`; // Remplacez par l'URL de votre API

  constructor(private http: HttpClient) { }

  // Créer une nouvelle conversation
  createConversation(clientId: number, profilFictifId: number): Observable<any> {
    const payload = { client_id: clientId, profil_fictif_id: profilFictifId };
    return this.http.post(`${this.apiUrl}`, payload);
  }

  // Récupérer toutes les conversations
  getAllConversations(): Observable<any> {
    return this.http.get(`${this.apiUrl}`);
  }

  // Récupérer une conversation par ID
  getConversationById(id: number): Observable<any> {
    return this.http.get(`${this.apiUrl}/${id}`);
  }

  // Dans votre ConversationService Angular
  getConversationAndMessagesById(id: number): Observable<any> {
    return this.http.get(`${this.apiUrl}/messages/${id}`);
  }

  // Récupérer une conversation par client et profil fictif
  getConversationByCltAndProfil(clientId: number, profilFictifId: number): Observable<any> {
    return this.http.get(`${this.apiUrl}/client/${clientId}/profil/${profilFictifId}`);
  }

  // Récupérer toutes les conversations par client
  getAllConversationByClt(clientId: number): Observable<any> {
    return this.http.get(`${this.apiUrl}/client/${clientId}`);
  }

  // Récupérer toutes les conversations par profil fictif
  getAllConversationByProfil(profilFictifId: number): Observable<any> {
    return this.http.get(`${this.apiUrl}/profil/${profilFictifId}`);
  }

  // Mettre à jour une conversation
  updateConversation(id: number, data: any): Observable<any> {
    return this.http.put(`${this.apiUrl}/${id}`, data);
  }

  // Archiver une conversation, ou la remettre dans la liste
  setArchived(id: number, archived: boolean): Observable<{ archived: boolean }> {
    return this.http.put<{ archived: boolean }>(`${this.apiUrl}/${id}/archive`, { archived });
  }

  // Supprimer une conversation
  deleteConversation(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${id}`);
  }
}
