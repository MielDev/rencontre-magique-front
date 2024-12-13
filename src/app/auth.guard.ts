import { inject } from '@angular/core';
import { CanActivateFn, Router, ActivatedRouteSnapshot, RouterStateSnapshot, CanActivateChildFn } from '@angular/router';
import { AuthService } from './services/auth.service';

export const authGuard: CanActivateFn = (route: ActivatedRouteSnapshot, state: RouterStateSnapshot) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  // Vérifier si l'utilisateur est déjà connecté via le token
  if (authService.isLoggedIn()) {
    const userInfo = authService.getUserInfo();

    // Vérifier si userInfo est null ou non défini avant de continuer
    if (userInfo) {
      // Si l'utilisateur essaie d'accéder à la page de login et qu'il est déjà connecté
      if (state.url === '/connexion') {
        // Rediriger l'utilisateur vers la page correspondant à son rôle
        switch (userInfo.role) {
          case 'client':
            router.navigate(['/dashboard']);
            break;
         
          default:
            router.navigate(['/']); // Page d'accueil par défaut
            break;
        }
        return false;  // Empêche l'accès à la page de login
      }

      // Si l'utilisateur n'est pas sur la page de login, continuer avec le check des rôles
      const routeRoles = route.data['roles'] as Array<string>;
      if (routeRoles && routeRoles.includes(userInfo.role)) {
        return true;
      } else {
        // Rediriger en fonction du rôle
        switch (userInfo.role) {
          case 'client':
            router.navigate(['/dashboard']);
            break;
          default:
            router.navigate(['/']);
            break;
        }
        return false;
      }
    } else {
      console.error('Aucune information d\'utilisateur trouvée dans le token.');
      router.navigate(['/connexion']);
      return false;
    }
  }

  // Si l'utilisateur n'est pas connecté, rediriger vers la page de login
  router.navigate(['/connexion']);
  return false;
};