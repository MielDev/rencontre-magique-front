import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FilPageComponent } from '../../components/fil-page/fil-page.component';
import { RevealDirective } from '../../directives/reveal.directive';

interface FaqItem {
  question: string;
  answer: string;
  link?: { label: string; path: string };
}

interface FaqGroup {
  title: string;
  items: FaqItem[];
}

@Component({
  selector: 'app-faq',
  standalone: true,
  imports: [RouterLink, FilPageComponent, RevealDirective],
  templateUrl: './faq.component.html',
  styleUrls: ['./public-pages.css', './faq.component.css'],
})
export class FaqComponent {
  readonly groups: FaqGroup[] = [
    {
      title: 'Compte et profil',
      items: [
        {
          question: "L'inscription est-elle gratuite ?",
          answer: "Oui. Créer un compte, compléter son profil et parcourir les profils ne coûte rien.",
        },
        {
          question: "Quel âge faut-il avoir ?",
          answer: "Le service est réservé aux personnes de 18 ans et plus. L'inscription est refusée en dessous de cet âge.",
        },
        {
          question: "J'ai oublié mon mot de passe, que faire ?",
          answer: "Sur la page de connexion, choisissez « Mot de passe oublié ». Vous recevrez un lien par e-mail pour en créer un nouveau.",
          link: { label: 'Aller à la connexion', path: '/connexion' },
        },
        {
          question: 'Comment supprimer mon compte ?',
          answer: "En bas de la page « Mon profil », choisissez « Supprimer mon compte » et confirmez avec votre mot de passe. Votre profil, vos photos et vos messages sont effacés définitivement, et les jetons restants sont perdus.",
          link: { label: 'Aller à mon profil', path: '/dashboard/profile-client' },
        },
      ],
    },
    {
      title: 'Jetons et paiement',
      items: [
        {
          question: 'À quoi servent les jetons ?',
          answer: "Ils servent à envoyer des messages. Le coût par message et le prix des packs sont affichés sur la page des offres.",
          link: { label: 'Voir les offres', path: '/offres' },
        },
        {
          question: 'Y a-t-il un abonnement ?',
          answer: "Non. Chaque pack est un achat unique, sans renouvellement automatique.",
        },
        {
          question: "Que se passe-t-il si l'envoi d'un message échoue ?",
          answer: "Aucun jeton n'est retiré. Le débit a lieu uniquement quand le message est bien enregistré.",
        },
        {
          question: 'Comment puis-je payer ?',
          answer: "Par PayPal, avec un compte PayPal ou une carte bancaire.",
        },
        {
          question: 'Puis-je être remboursé ?',
          answer: "Les achats de jetons sont en principe définitifs. Les demandes sont étudiées au cas par cas, selon les conditions générales.",
          link: { label: 'Lire les conditions générales', path: '/terms' },
        },
      ],
    },
    {
      title: 'Sécurité',
      items: [
        {
          question: 'Comment signaler un profil ou une conversation ?',
          answer: "Utilisez le bouton de signalement du profil ou de la conversation. Vous pouvez suivre vos signalements dans la page Sécurité de votre espace.",
        },
        {
          question: "On me demande de l'argent, que faire ?",
          answer: "N'envoyez rien et signalez la conversation. Ne communiquez jamais vos informations bancaires ni un code de vérification.",
        },
        {
          question: 'Comment sont utilisées mes données ?',
          answer: "La politique de confidentialité explique quelles données sont collectées, pourquoi, et comment exercer vos droits.",
          link: { label: 'Lire la politique de confidentialité', path: '/privacy-policy' },
        },
      ],
    },
  ];
}
