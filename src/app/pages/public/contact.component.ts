import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { RevealDirective } from '../../directives/reveal.directive';

@Component({
  selector: 'app-contact',
  standalone: true,
  imports: [RouterLink, RevealDirective],
  templateUrl: './contact.component.html',
  styleUrls: ['./public-pages.css', './contact.component.css'],
})
export class ContactComponent {
  readonly topics = [
    {
      icon: 'bi-chat-left-text',
      title: 'Question générale',
      text: "Une question sur le site, avant ou après l'inscription.",
      email: 'contacts@rencontremagique.com',
      subject: 'Question',
    },
    {
      icon: 'bi-life-preserver',
      title: 'Compte et paiement',
      text: "Un problème de connexion, un paiement ou des jetons manquants. Indiquez votre pseudo et la date du paiement.",
      email: 'support@rencontremagique.com',
      subject: 'Assistance compte ou paiement',
    },
    {
      icon: 'bi-flag',
      title: 'Signalement',
      text: "Un comportement ou un profil qui vous inquiète. Indiquez le pseudo concerné et ce qui s'est passé.",
      email: 'signalement@rencontremagique.com',
      subject: 'Signalement',
    },
    {
      icon: 'bi-person-lock',
      title: 'Données personnelles',
      text: "Accéder à vos données, les corriger ou demander la suppression de votre compte.",
      email: 'privacy@rencontremagique.com',
      subject: 'Données personnelles',
    },
  ].map((topic) => ({
    ...topic,
    href: `mailto:${topic.email}?subject=${encodeURIComponent(topic.subject)}`,
  }));
}
