import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FilPageComponent } from '../../components/fil-page/fil-page.component';
import { ContactEmail, SettingsService } from '../../services/settings.service';
import { RevealDirective } from '../../directives/reveal.directive';

@Component({
  selector: 'app-contact',
  standalone: true,
  imports: [RouterLink, FilPageComponent, RevealDirective],
  templateUrl: './contact.component.html',
  styleUrls: ['./public-pages.css', './contact.component.css'],
})
export class ContactComponent {
  readonly settings = inject(SettingsService);
  readonly topics: { icon: string; title: string; text: string; email: ContactEmail; subject: string }[] = [
    {
      icon: 'bi-chat-left-text',
      title: 'Question générale',
      text: "Une question sur le site, avant ou après l'inscription.",
      email: 'contactEmail',
      subject: 'Question',
    },
    {
      icon: 'bi-life-preserver',
      title: 'Compte et paiement',
      text: "Un problème de connexion, un paiement ou des jetons manquants. Indiquez votre pseudo et la date du paiement.",
      email: 'supportEmail',
      subject: 'Assistance compte ou paiement',
    },
    {
      icon: 'bi-flag',
      title: 'Signalement',
      text: "Un comportement ou un profil qui vous inquiète. Indiquez le pseudo concerné et ce qui s'est passé.",
      email: 'reportEmail',
      subject: 'Signalement',
    },
    {
      icon: 'bi-person-lock',
      title: 'Données personnelles',
      text: "Accéder à vos données, les corriger ou demander la suppression de votre compte.",
      email: 'privacyEmail',
      subject: 'Données personnelles',
    },
  ];
}
