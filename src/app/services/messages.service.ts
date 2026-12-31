import { environment } from '../environments/environment';
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class MessageService {

  private apiUrl = `${environment.apiBase}/messages`; // Remplacez par l'URL de votre API

  constructor(private http: HttpClient) { }

  // Créer un nouveau message
  createMessage(contenu: string, expediteurType: string, expediteurId: number, clientId: number, profilFictifId: number, cout?: number): Observable<any> {
    // cout : prix affiché au membre. Le serveur refuse l'envoi s'il a changé entre-temps.
    const payload = { contenu, expediteur_type: expediteurType, expediteur_id: expediteurId, client_id: clientId, profil_fictif_id: profilFictifId, cout };
    return this.http.post(`${this.apiUrl}`, payload);
  }

  // Récupérer tous les messages
  getAllMessages(): Observable<any> {
    return this.http.get(`${this.apiUrl}`);
  }

  // Récupérer un message par ID
  getMessageById(id: number): Observable<any> {
    return this.http.get(`${this.apiUrl}/${id}`);
  }

  // Récupérer tous les messages par client
  getAllMessageByClient(clientId: number): Observable<any> {
    return this.http.get(`${this.apiUrl}/client/${clientId}`);
  }
 
  // Mettre à jour un message
  updateMessage(id: number, data: any): Observable<any> {
    return this.http.put(`${this.apiUrl}/${id}`, data);
  }

  markConversationAsRead(conversationId: number): Observable<any> {
    return this.http.put(`${this.apiUrl}/conversation/${conversationId}/read`, {});
  }

  // Supprimer un message
  deleteMessage(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${id}`);
  }
}
