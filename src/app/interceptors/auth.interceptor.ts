import { HttpRequest, HttpHandlerFn, HttpEvent, HttpInterceptorFn } from '@angular/common/http';
import { Observable } from 'rxjs';

export const authInterceptor: HttpInterceptorFn = (req: HttpRequest<any>, next: HttpHandlerFn): Observable<HttpEvent<any>> => {
    // Récupérer le token depuis le sessionStorage ou le localStorage
    const token = sessionStorage.getItem('token') || localStorage.getItem('token');
    console.log('Token récupéré:', token);  // Log du token récupéré

    // Si le token existe, on l'ajoute à la requête
    if (token) {
        console.log('Ajout du token à la requêtes');  // Log avant de cloner la requête
        const clonedRequest = req.clone({
            setHeaders: {
                Authorization: `Bearer ${token}`,
            },
        });
        return next(clonedRequest);  // Passer la requête modifiée
    }

    console.log('Aucun token trouvé, envoi de la requête originales ');  // Log si aucun token
    // Sinon, on continue avec la requête originale
    return next(req);
};
