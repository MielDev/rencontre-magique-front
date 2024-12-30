// paypal-payment.component.ts
import { Component, OnInit, Input } from '@angular/core';
import { loadScript } from '@paypal/paypal-js';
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
  template: `
    <div class="paypal-container">
      <div class="payment-details" *ngIf="selectedPack">
        <h3>Détails de la commande</h3>
        <p>Pack: {{ selectedPack.name }}</p>
        <p>Prix: €{{ selectedPack.price }}</p>
        <p>Pièces: {{ selectedPack.coins }}</p>
      </div>
      
      <div id="paypal-button-container"></div>
      
      <div *ngIf="error" class="error-message">
        {{ error }}
      </div>
    </div>
  `,
  styles: [`
    .paypal-container {
      padding: 20px;
      max-width: 600px;
      margin: 0 auto;
    }
    .payment-details {
      margin-bottom: 20px;
      padding: 15px;
      background: #f8f9fa;
      border-radius: 8px;
    }
    .error-message {
      color: #dc3545;
      padding: 10px;
      margin-top: 10px;
      background: #f8d7da;
      border-radius: 4px;
    }
  `]
})
export class PaypalPaymentComponent implements OnInit {
  @Input() selectedPack: any;
  error: string = '';
  isLoading = false;

  clientInfo: any = {};  // Contient les infos de l'clientistrateur connecté
  clientLog: Client | null = null;  // Les informations détaillées de l'client
  clients: Client[] = [];  // Liste de tous les clientistrateurs


  constructor(
    private clientService: ClientService,
    private authService: AuthService,
    private router: Router,
  ) { }

  async handlePaymentSuccess(paymentData: any) {
    console.log('Traitement du paiement réussi:', paymentData);
    try {
      const clientId = this.clientInfo?.userId;
      const updateData = { pieces: this.selectedPack.coins };
      await firstValueFrom(this.clientService.updateCoinsClient(clientId, updateData));
      console.log('Pièces mises à jour avec succès');

      // Vérification de l'email du client
      if (!this.clientLog?.email) {
        throw new Error('Email du client non disponible');
      }

      const emailTemplate = await fetch('src/app/templates/email-template.html')
        .then(response => response.text())
        .then(template => template.replace('{{price}}', this.selectedPack.price)
          .replace('{{name}}', this.selectedPack.name));

      const response = await fetch('http://localhost:3500/send-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: this.clientLog.email,
          cc: 'cloudexpertremote@gmail.com',
          subject: 'Confirmation de paiement',
          body: emailTemplate,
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
      currency: 'EUR'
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
              purchase_units: [{
                amount: {
                  value: this.selectedPack.price.toString(),
                  currency_code: 'EUR'
                },
                description: `Achat ${this.selectedPack.name}`,
                custom_id: `pack_${this.selectedPack.name}_${Date.now()}`
              }]
            });
          },

          onApprove: async (data: any, actions: any) => {
            const order = await actions.order.capture();
            console.log('Paiement approuvé', order);
            this.handlePaymentSuccess(order);
          },

          onError: (err: any) => {
            this.error = 'Une erreur est survenue lors du paiement';
            console.error('Erreur PayPal:', err);
          },

          onCancel: () => {
            console.log("Paiement annulé par l'utilisateur");
          }
        }).render('#paypal-button-container');
      } catch (error) {
        this.error = 'Erreur lors de la création du bouton PayPal';
        console.error(error);
      }
    }
  }


}