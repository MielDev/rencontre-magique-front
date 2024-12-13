import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { jwtDecode, JwtPayload } from 'jwt-decode';
import { Token } from '../interfaces/token';
import { Router } from '@angular/router';
import { environment } from '../environments/environment.development';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private loginUrl = `${environment.apiBase}/auth/client/login`;
  private registerUrl = `${environment.apiBase}/auth/client/register`;

  constructor(private http: HttpClient, private router: Router) {}

  loginClient(credentials: { email: string, password: string }): Observable<any> {
    return this.http.post<any>(this.loginUrl, credentials).pipe(
      catchError(this.handleError)
    );
  }

  registerClient(clientData: { email: string; password: string; [key: string]: any }): Observable<any> {
    return this.http.post<any>(this.registerUrl, clientData).pipe(
      catchError(this.handleError)
    );
  }

  private getToken(): string | null {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('token') || sessionStorage.getItem('token');
    }
    return null;
  }

  getUserInfo(): Token | null {
    const token = this.getToken();
    if (token) {
      try {
        const decodedToken: Token = jwtDecode<Token>(token);
        if (decodedToken.exp && decodedToken.exp < Date.now() / 1000) {
          console.warn('Token expiré');
          this.logout();
          return null;
        }
        return decodedToken;
      } catch (error) {
        console.error('Erreur de décodage du token:', error);
        this.logout();
        return null;
      }
    } else {
      return null;
    }
  }

  isLoggedIn(): boolean {
    const token = this.getToken();
    if (!token) {
      return false;
    }

    try {
      const decoded: JwtPayload = jwtDecode<JwtPayload>(token);
      return !!decoded.exp && decoded.exp > Math.floor(Date.now() / 1000);
    } catch (e) {
      console.error('Erreur lors du décodage du token:', e);
      return false;
    }
  }

  logout(): void {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('token');
      sessionStorage.removeItem('token');
    }
    this.router.navigate(['/connexion']);
  }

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
