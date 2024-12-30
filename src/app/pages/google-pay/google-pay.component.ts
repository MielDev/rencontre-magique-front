// google-pay.component.ts
import { Component, OnInit, Input } from '@angular/core';
import { environment } from '../../environments/environment';
import { CommonModule } from '@angular/common';

declare var google: any;

@Component({
  selector: 'app-google-pay',
  standalone: true,
  imports: [CommonModule],

  template: `
    <div class="google-pay-container">
      <div class="payment-details" *ngIf="selectedPack">
        <h3>Détails de la commande</h3>
        <p>Pack: {{ selectedPack.name }}</p>
        <p>Prix: €{{ selectedPack.price }}</p>
        <p>Pièces: {{ selectedPack.coins }}</p>
      </div>

      <div id="google-pay-button" class="google-pay-button"></div>

      <div *ngIf="error" class="error-message">
        {{ error }}
      </div>
    </div>
  `,
  styles: [`
    .google-pay-container {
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
    .google-pay-button {
      min-height: 40px;
      margin: 20px 0;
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
export class GooglePayComponent implements OnInit {
  @Input() selectedPack: any;
  error: string = '';
  private paymentsClient: any;

  // Configuration de base pour Google Pay
  private baseRequest = {
    apiVersion: 2,
    apiVersionMinor: 0
  };

  private tokenizationSpecification = {
    type: 'PAYMENT_GATEWAY',
    parameters: {
      gateway: 'example',
      gatewayMerchantId: environment.googlePayMerchantId
    }
  };

  private allowedCardNetworks = ['MASTERCARD', 'VISA'];
  private allowedCardAuthMethods = ['PAN_ONLY', 'CRYPTOGRAM_3DS'];

  private baseCardPaymentMethod = {
    type: 'CARD',
    parameters: {
      allowedAuthMethods: this.allowedCardAuthMethods,
      allowedCardNetworks: this.allowedCardNetworks
    }
  };

  async ngOnInit() {
    await this.initializeGooglePay();
  }

  private async initializeGooglePay() {
    try {
      // Attendre que le script Google Pay soit chargé
      await this.loadGooglePayScript();

      this.paymentsClient = new google.payments.api.PaymentsClient({
        environment: environment.production ? 'PRODUCTION' : 'TEST'
      });

      const isReadyToPayRequest = {
        ...this.baseRequest,
        allowedPaymentMethods: [this.baseCardPaymentMethod]
      };

      const isReadyToPay = await this.paymentsClient.isReadyToPay(isReadyToPayRequest);

      if (isReadyToPay) {
        const button = await this.paymentsClient.createButton({
          onClick: () => this.onGooglePaymentButtonClicked(),
          buttonColor: 'black', // ou 'white'
          buttonType: 'pay'     // ou 'buy', 'checkout', etc.
        });
        document.getElementById('google-pay-button')?.appendChild(button);
      } else {
        this.error = 'Google Pay n\'est pas disponible';
      }
    } catch (err) {
      this.error = 'Erreur lors de l\'initialisation de Google Pay';
      console.error(err);
    }
  }

  private loadGooglePayScript(): Promise<void> {
    return new Promise((resolve, reject) => {
      if (typeof google !== 'undefined' && google.payments) {
        resolve();
        return;
      }

      const script = document.createElement('script');
      script.src = 'https://pay.google.com/gp/p/js/pay.js';
      script.onload = () => resolve();
      script.onerror = (err) => reject(err);
      document.body.appendChild(script);
    });
  }

  private async onGooglePaymentButtonClicked() {
    const paymentDataRequest = {
      ...this.baseRequest,
      allowedPaymentMethods: [{
        type: 'CARD',
        tokenizationSpecification: this.tokenizationSpecification,
        parameters: {
          allowedAuthMethods: this.allowedCardAuthMethods,
          allowedCardNetworks: this.allowedCardNetworks,
          billingAddressRequired: true,
          billingAddressParameters: {
            format: 'FULL',
            phoneNumberRequired: true
          }
        }
      }],
      merchantInfo: {
        merchantId: environment.googlePayMerchantId,
        merchantName: 'Votre nom de marchand'
      },
      transactionInfo: {
        totalPriceStatus: 'FINAL',
        totalPrice: this.selectedPack.price.toString(),
        currencyCode: 'EUR',
        countryCode: 'FR'
      }
    };

    try {
      const paymentData = await this.paymentsClient.loadPaymentData(paymentDataRequest);
      this.processPayment(paymentData);
    } catch (err: any) {
      if (err.statusCode === "CANCELED") {
        console.log('L\'utilisateur a annulé le paiement');
      } else {
        this.error = 'Erreur lors du paiement';
        console.error(err);
      }
    }
  }

  private async processPayment(paymentData: any) {
    try {
      // Implémentez ici votre logique de traitement du paiement
      console.log('Paiement réussi:', paymentData);

      // Exemple d'appel à votre API
      // await this.paymentService.processGooglePayPayment(paymentData);

      // Gérez le succès
      this.handlePaymentSuccess(paymentData);
    } catch (error) {
      this.error = 'Erreur lors du traitement du paiement';
      console.error(error);
    }
  }

  private handlePaymentSuccess(paymentData: any) {
    // Implémentez votre logique post-paiement ici
    console.log('Traitement du paiement réussi:', paymentData);
  }
}
