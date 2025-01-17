// paypal-payment.component.ts
import { Component, OnInit, Input } from '@angular/core';
import { FUNDING_SOURCE, loadScript } from '@paypal/paypal-js';
import { environment } from '../../environments/environment';
import { CommonModule } from '@angular/common';
import { ClientService } from '../../services/client.service';
import { firstValueFrom } from 'rxjs';
import { Client } from '../../interfaces/client';
import { AuthService } from '../../services/auth.service';
import { Router } from '@angular/router';
import Swal from 'sweetalert2';



@Component({
  selector: 'app-paypal-payment',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './paypal-payment.component.html',
  styleUrl: './paypal-payment.component.css'

})
export class PaypalPaymentComponent implements OnInit {
  @Input() selectedPack: any;
  error: string = '';
  isLoading = false;

  clientInfo: any = {};  // Contient les infos de l'clientistrateur connecté
  clientLog: Client | null = null;  // Les informations détaillées de l'client
  clients: Client[] = [];  // Liste de tous les clientistrateurs
  paymentData: any;  // Nouvelle propriété pour stocker les données de paiement


  constructor(
    private clientService: ClientService,
    private authService: AuthService,
    private router: Router,
  ) { }

  async handlePaymentSuccess(paymentData: any) {
    this.paymentData = paymentData;  // Stocker les données de paiement
    console.log('Traitement du paiement réussi:', paymentData);
    try {
      const clientId = this.clientInfo?.userId;
      const updateData = { pieces: this.selectedPack.coins };
      await firstValueFrom(this.clientService.updateCoinsClient(clientId, updateData));
      console.log('Pièces mises à jour avec succès');

      // Ajout de l'appel gtag pour le suivi de conversion
      // Version avec paramètres
     
      (window as any).sendPurchaseEvent('event', 'conversion_event_purchase_1', {
        'transaction_id': paymentData.id,
        'value': this.selectedPack.price,
        'currency': 'EUR',
        'items': [{
          'item_id': `pack_${this.selectedPack.name}`,
          'item_name': this.selectedPack.name,
          'price': this.selectedPack.price,
          'quantity': 1
        }],
        'payment_type': 'PayPal',
        'user_id': this.clientInfo?.userId,
        'coins_amount': this.selectedPack.coins
      });

      // Vérification de l'email du client
      if (!this.clientLog?.email) {
        throw new Error('Email du client non disponible');
      }

      const emailTemplate = `

        <!DOCTYPE html>
      <html>
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Confirmation de Paiement - RencontreMagique</title>
        </head>
        <body style="margin: 0; padding: 0; background-color: #f6f6f6; font-family: Arial, sans-serif;">
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                <tr>
                    <td align="center" style="padding: 20px 0;">
                        <table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0"
                            style="background-color: #ffffff; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
                            <tr>
                                <td style="background-color: #6b2b89; padding: 30px; text-align: center; border-radius: 8px 8px 0 0;">
                                    <h1 style="color: #ffffff; margin: 0; font-size: 24px;">RencontreMagique</h1>
                                </td>
                            </tr>
                            <tr>
                                <td style="padding: 40px 30px;">
                                    <h2 style="color: #6b2b89; margin: 0 0 20px 0; font-size: 20px;">Confirmation de Paiement</h2>
                                    <p style="color: #333333; font-size: 16px; line-height: 1.5; margin: 0 0 20px 0;">
                                        Cher(e) client(e),
                                    </p>
                                    <p style="color: #333333; font-size: 16px; line-height: 1.5; margin: 0 0 20px 0;">
                                        Nous confirmons la réception de votre paiement de <strong style="color: #6b2b89;">${this.selectedPack.price} €</strong> pour le pack <strong style="color: #6b2b89;">${this.selectedPack.name}</strong>.
                                    </p>
                                    <p style="color: #333333; font-size: 16px; line-height: 1.5; margin: 0 0 20px 0;">
                                        Détails du paiement :<br>
                                        ID de la transaction : <strong>${paymentData.id}</strong><br>
                                        Statut : <strong>${paymentData.status}</strong><br>
                                        Montant : <strong>${paymentData.purchase_units[0].amount.value} ${paymentData.purchase_units[0].amount.currency_code}</strong><br>
                                        Payer : <strong>${paymentData.payer.name.given_name} ${paymentData.payer.surname}</strong><br>
                                        Email : <strong>${paymentData.payer.email_address}</strong>
                                    </p>
                                    <p style="color: #333333; font-size: 16px; line-height: 1.5; margin: 0 0 20px 0;">
                                        Votre compte a été mis à jour avec succès et vous pouvez dès maintenant profiter de tous les avantages de votre pack.
                                    </p>
                                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                                        <tr>
                                            <td align="center" style="padding: 20px 0;">
                                                <a href="https://rencontremagique.com/mon-compte"
                                                    style="background-color: #6b2b89; color: #ffffff; padding: 12px 30px; text-decoration: none; border-radius: 4px; display: inline-block; font-weight: bold;">Accéder à mon compte</a>
                                            </td>
                                        </tr>
                                    </table>
                                </td>
                            </tr>
                            <tr>
                                <td style="background-color: #f8f4fa; padding: 20px 30px; border-radius: 0 0 8px 8px;">
                                    <p style="color: #666666; font-size: 14px; margin: 0; text-align: center;">
                                        © 2024 RencontreMagique. Tous droits réservés.
                                    </p>
                                    <p style="color: #666666; font-size: 12px; margin: 10px 0 0 0; text-align: center;">
                                        Cet email a été envoyé par RencontreMagique.com
                                        <br>Ne pas répondre à cet email automatique.
                                    </p>
                                </td>
                            </tr>
                        </table>
                    </td>
                </tr>
            </table>
        </body>
         </html>
      
      `;

      // Avant l'appel fetch
      console.log('Données envoyées:', {
        to: this.clientLog.email,
        cc: 'cloudexpertremote@gmail.com',
        subject: 'Confirmation de paiement - RencontreMagique',
        html: emailTemplate.replace(/\n/g, '').replace(/\s+/g, ' '),
        isHtml: true
      });


      const response = await fetch('https://send-mail.cloudexpertremote.com/send-email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'  // Ajout de l'en-tête Accept
        },
        body: JSON.stringify({
          to: this.clientLog.email,
          cc: 'cloudexpertremote@gmail.com',
          subject: 'Confirmation de paiement - Rencontre Magique',
          html: emailTemplate.replace(/\n/g, '').replace(/\s+/g, ' '),
          isHtml: true
        }),
      });

      const result = await response.json();
      if (response.ok) {
        console.log('Email envoyé avec succès:', result);
        this.router.navigate(['/dashboard/chat']);

        // Afficher un message de succès avec SweetAlert
        Swal.fire({
          icon: 'success',
          title: 'Succès',
          text: 'Votre paiement a été confirmé et un email a été envoyé.',
        });
      } else {
        console.error('Erreur lors de l\'envoi de l\'email:', result);
      }

    } catch (error) {
      console.error('Erreur lors de l\'envoi des emails de confirmation:', error);
      // Gérer l'erreur avec un message utilisateur
      this.error = 'Une erreur est survenue lors de l\'envoi de la confirmation de paiement.';
    }
  }

  async ngOnInit() {
    try {
      await this.initializePayPal();
    } catch (error) {
      this.error = "Erreur lors de l'initialisation de PayPal";
      console.error(error);
    }

    this.isLoading = true; // Début du chargement
    this.clientInfo = this.authService.getUserInfo();

    this.clientService.getAllClients().subscribe({
      next: (clients: Client[]) => {
        this.clients = clients;
        const clientId = this.clientInfo?.userId; // Récupération de l'ID du client
        this.clientLog = this.clients.find(client => client.id === clientId) || null;
        this.isLoading = false; // Fin du chargement
      },
      error: (error) => {
        console.error('Erreur lors de la récupération des clientistrateurs:', error);
        this.isLoading = false; // Fin du chargement en cas d'erreur
      }
    });
  }


  private async initializePayPal() {
    const paypal = await loadScript({
      clientId: environment.paypalClientId,
      currency: 'EUR',
      intent: 'capture', // Capture immédiate du paiement
    });

    if (paypal) {
      try {
        await (paypal as any).Buttons({
          style: {
            layout: 'vertical',
            color: 'gold',
            shape: 'rect',
            label: 'pay'
          },

          createOrder: (data: any, actions: any) => {
            return actions.order.create({
              intent: 'CAPTURE',
              purchase_units: [
                {
                  amount: {
                    value: this.selectedPack.price.toString(),
                    currency_code: 'EUR'
                  },
                  description: `Achat ${this.selectedPack.name}`,
                  custom_id: `pack${this.selectedPack.name}_${Date.now()}`
                }
              ],
              application_context: {
                brand_name: 'NomDeVotreEntreprise',
                locale: 'fr-FR', // Langue pour l'affichage des options
                landing_page: 'BILLING', // Page par défaut : Paiement avec ou sans compte PayPal
                shipping_preference: 'NO_SHIPPING', // Pas d'adresse nécessaire
              }
            });
          },

          onApprove: async (data: any, actions: any) => {
            const order = await actions.order.capture();
            console.log('Paiement approuvé', order);
            this.handlePaymentSuccess(order);
          },

          onError: (err: any) => {
            this.error = 'Une erreur est survenue, veuillez réessayer.';
            console.error('Erreur PayPal:', err);
          },

          onCancel: () => {
            console.log("Paiement annulé par l'utilisateur");
          }
        }).render('#paypal-button-container');
      } catch (error) {
        this.error = 'Erreur lors de la création du bouton PayPal.';
        console.error(error);
      }
    }
  }


}