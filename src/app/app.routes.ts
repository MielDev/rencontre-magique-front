import { Routes } from '@angular/router';
import { AcceuilComponent }      from './pages/acceuil/acceuil.component';
import { ConnexionComponent }    from './pages/connexion/connexion.component';
import { InscriptionComponent }  from './pages/inscription/inscription.component';
import { DashboardComponent }    from './pages/dashboard/dashboard.component';
import { ContentComponent }      from './pages/layout/content/content.component';
import { ContentDashComponent }  from './pages/layout/content-dash/content-dash.component';
import { ProfileComponent }      from './pages/profile/profile.component';
import { ChatComponent }         from './pages/chat/chat.component';
import { ProfileClientComponent } from './pages/profile-client/profile-client.component';
import { BuyCoinsComponent }     from './pages/buy-coins/buy-coins.component';
import { PaiementStep2Component } from './pages/paiement-step-2/paiement-step-2.component';
import { CoinbasePayComponent }  from './pages/coinbase-pay/coinbase-pay.component';
import { TermsComponent }        from './pages/terms/terms.component';
import { SafetyCenterComponent } from './pages/safety-center/safety-center.component';
import { PrivacyPolicyComponent } from './pages/privacy-policy/privacy-policy.component';
import { NotFoundComponent }     from './pages/not-found/not-found.component';
import { loginGuard }            from './login.guard';
import { authGuard }             from './auth.guard';

export const routes: Routes = [

  // Pages publiques
  {
    path: '',
    component: ContentComponent,
    canActivate: [loginGuard],
    children: [
      { path: '',               component: AcceuilComponent },
      { path: 'connexion',      component: ConnexionComponent },
      { path: 'inscription',    component: InscriptionComponent },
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
      { path: 'profile/:id',     component: ProfileComponent },
      { path: 'profile-client',  component: ProfileClientComponent },
      { path: 'buy-coins',       component: BuyCoinsComponent },
      { path: 'paiement-step-2', component: PaiementStep2Component },
      { path: 'chat',            component: ChatComponent },
      { path: 'securite',        component: SafetyCenterComponent },
      { path: 'coinbase',        component: CoinbasePayComponent },
    ],
  },

  // 404
  { path: '**', component: NotFoundComponent },
];
