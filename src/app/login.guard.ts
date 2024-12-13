import { inject } from '@angular/core';
import { CanActivateFn, Router, ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { AuthService } from './services/auth.service';

export const loginGuard: CanActivateFn = (route: ActivatedRouteSnapshot, state: RouterStateSnapshot) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  // Vérifier si l'utilisateur est déjà connecté via le token
  if (authService.isLoggedIn()) {
    const userInfo = authService.getUserInfo();

    // Vérifier si userInfo est null ou non défini avant de continuer
    if (userInfo) {
      // Si l'utilisateur est déjà connecté et essaie d'accéder à la page de login
      switch (userInfo.role) {
        case 'client':
          router.navigate(['/dashboard']); // Redirige vers la page d'accueil de l'admin
          break;
        default:
          router.navigate(['/']); // Redirige vers la page d'accueil par défaut
          break;
      }
      return false;  // Empêche l'accès à la page de login si l'utilisateur est déjà connecté
    }
  }

  // Si l'utilisateur n'est pas connecté ou si les informations sont invalides, autorise l'accès à la page de login
  return true;
};
