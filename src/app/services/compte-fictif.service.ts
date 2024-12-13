import { Injectable } from '@angular/core';
import { environment } from '../environments/environment.development';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class CompteFictifService {
  private apiUrl = `${environment.apiBase}/profil-fictifs`;// URL de base de l'API Laravel



  constructor(private http: HttpClient) {}

  // Méthode pour obtenir la liste des compte_fictifs
  getCompte_fictifs(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}`);
  }

  // Méthode pour obtenir un compte_fictif par ID
  getCompte_fictif(id: number): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/${id}`);
  }

  // Méthode pour créer un nouvel compte_fictif
  createCompte_fictif(compte_fictifData: any): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}`, compte_fictifData);
  }

  // Méthode pour mettre à jour un compte_fictif
  updateCompte_fictif(id: number, compte_fictifData: any): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/${id}`, compte_fictifData);
  }
   
  // Méthode pour supprimer un compte_fictif
  deleteCompte_fictif(id: number): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}/${id}`);
  }

  
}
