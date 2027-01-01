import { Routes } from '@angular/router';
import { AcceuilComponent }      from './pages/acceuil/acceuil.component';
import { AccesComponent }        from './pages/acces/acces.component';
import { ConnexionComponent }    from './pages/connexion/connexion.component';
import { InscriptionComponent }  from './pages/inscription/inscription.component';
import { DashboardComponent }    from './pages/dashboard/dashboard.component';
import { ContentComponent }      from './pages/layout/content/content.component';
import { ContentDashComponent }  from './pages/layout/content-dash/content-dash.component';
import { FavoritesComponent }    from './pages/favorites/favorites.component';
import { NotificationsComponent } from './pages/notifications/notifications.component';
import { ProfileComponent }      from './pages/profile/profile.component';
import { ChatComponent }         from './pages/chat/chat.component';
import { ProfileClientComponent } from './pages/profile-client/profile-client.component';
import { BuyCoinsComponent }     from './pages/buy-coins/buy-coins.component';
import { PaiementStep2Component } from './pages/paiement-step-2/paiement-step-2.component';
import { TermsComponent }        from './pages/terms/terms.component';
import { SafetyCenterComponent } from './pages/safety-center/safety-center.component';
import { PrivacyPolicyComponent } from './pages/privacy-policy/privacy-policy.component';
import { HowItWorksComponent }   from './pages/public/how-it-works.component';
import { OffersComponent }       from './pages/public/offers.component';
import { AboutComponent }        from './pages/public/about.component';
import { FaqComponent }          from './pages/public/faq.component';
import { ContactComponent }      from './pages/public/contact.component';
import { NotFoundComponent }     from './pages/not-found/not-found.component';
import { loginGuard }            from './login.guard';
import { authGuard }             from './auth.guard';

export const routes: Routes = [

  // Pages publiques. Seuls l'accueil, la connexion et l'inscription renvoient
  // un membre connecté vers son espace : les autres restent lisibles par tous.
  {
    path: '',
    component: ContentComponent,
    children: [
      { path: '',               component: AcceuilComponent,     canActivate: [loginGuard] },
      // Même scène pour les deux : la photo et le fil d'or restent en place, seul le formulaire change.
      {
        path: '',
        component: AccesComponent,
        children: [
          { path: 'connexion',   component: ConnexionComponent,   canActivate: [loginGuard], title: 'Connexion' },
          { path: 'inscription', component: InscriptionComponent, canActivate: [loginGuard], title: 'Inscription' },
        ],
      },
      {
        path: 'comment-ca-marche',
        component: HowItWorksComponent,
        title: 'Comment ça marche',
        data: { description: "Créer un compte EasyLova, compléter son profil et envoyer un message : les étapes et les conseils de sécurité." },
      },
      {
        path: 'offres',
        component: OffersComponent,
        title: 'Nos offres',
        data: { description: "Les packs de jetons EasyLova et leurs prix. Achat unique, sans abonnement ni renouvellement automatique." },
      },
      {
        path: 'a-propos',
        component: AboutComponent,
        title: 'À propos',
        data: { description: "EasyLova, service de conversation en ligne réservé aux adultes : notre démarche et nos règles." },
      },
      {
        path: 'faq',
        component: FaqComponent,
        title: 'Questions fréquentes',
        data: { description: "Compte, jetons, paiement et sécurité : les réponses aux questions fréquentes sur EasyLova." },
      },
      {
        path: 'contact',
        component: ContactComponent,
        title: 'Contact',
        data: { description: "Contacter EasyLova pour une question, un paiement, un signalement ou vos données personnelles." },
      },
      { path: 'terms',          component: TermsComponent },
      { path: 'privacy-policy', component: PrivacyPolicyComponent },
    ],
  },

  // Espace membre (dashboard)
  {
    path: 'dashboard',
    component: ContentDashComponent,
    canActivate: [authGuard],
    data: { roles: ['client'] },
    children: [
      { path: '',                component: DashboardComponent },
      { path: 'favoris',         component: FavoritesComponent },
      { path: 'notifications',   component: NotificationsComponent },
      { path: 'profile/:id',     component: ProfileComponent },
      { path: 'profile-client',  component: ProfileClientComponent },
      { path: 'buy-coins',       component: BuyCoinsComponent },
      { path: 'paiement-step-2', component: PaiementStep2Component },
      { path: 'chat',            component: ChatComponent },
      { path: 'securite',        component: SafetyCenterComponent },
    ],
  },

  // 404
  { path: '**', component: NotFoundComponent },
];
