import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { jwtDecode, JwtPayload } from 'jwt-decode';
import { Router } from '@angular/router';

import { Token } from '../interfaces/token';
import { environment } from '../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private loginUrl = `${environment.apiBase}/auth/client/login`;
  private registerUrl = `${environment.apiBase}/auth/clients/register`;
  private forgotPasswordUrl = `${environment.apiBase}/auth/client/password/forgot`;
  private resetPasswordUrl = `${environment.apiBase}/auth/client/password/reset`;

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

  requestClientPasswordReset(email: string): Observable<any> {
    return this.http.post<any>(this.forgotPasswordUrl, { email }).pipe(
      catchError(this.handleError)
    );
  }

  resetClientPassword(token: string, password: string): Observable<any> {
    return this.http.post<any>(this.resetPasswordUrl, { token, password }).pipe(
      catchError(this.handleError)
    );
  }

  getUserInfo(): Token | null {
    const token = this.getToken();

    if (!token) {
      return null;
    }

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
  }

  isLoggedIn(): boolean {
    const token = this.getToken();

    if (!token) {
      return false;
    }

    try {
      const decoded: JwtPayload = jwtDecode<JwtPayload>(token);
      return !!decoded.exp && decoded.exp > Math.floor(Date.now() / 1000);
    } catch (error) {
      console.error('Erreur lors du décodage du token:', error);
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

  handleInvalidSession(error: any): boolean {
    const status = Number(error?.status);
    if ([401, 403, 404].includes(status)) {
      this.logout();
      return true;
    }

    return false;
  }

  private getToken(): string | null {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('token') || sessionStorage.getItem('token');
    }
    return null;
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
