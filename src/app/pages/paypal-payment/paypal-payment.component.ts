import { Component, OnInit, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { loadScript } from '@paypal/paypal-js';
import { firstValueFrom } from 'rxjs';
import Swal from 'sweetalert2';
import { PaymentPack } from '../../interfaces/payment-pack';
import { CookieConsentService } from '../../services/cookie-consent.service';
import { ClientService } from '../../services/client.service';
import { SettingsService } from '../../services/settings.service';
import { PaymentService } from '../../services/payment.service';

@Component({
  selector: 'app-paypal-payment',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './paypal-payment.component.html',
  styleUrl: './paypal-payment.component.css'
})
export class PaypalPaymentComponent implements OnInit {
  @Input() selectedPack: PaymentPack | null = null;
  error = '';
  isLoading = false;
  isReady = false;
  private isPackOutdated = false;

  constructor(
    private paymentService: PaymentService,
    private clientService: ClientService,
    private consent: CookieConsentService,
    private router: Router,
    private settings: SettingsService
  ) {}

  async ngOnInit() {
    if (!this.selectedPack?.id) {
      this.error = 'Choisissez un pack avant de payer.';
      return;
    }

    const clientId = (await this.settings.load().catch(() => null))?.paypalClientId;
    if (!clientId) {
      console.error('Identifiant PayPal non reçu : vérifiez PAYPAL_CLIENT_ID sur le serveur');
      this.error = 'Le paiement est momentanément indisponible. Réessayez plus tard.';
      return;
    }

    try {
      await this.initializePayPal(clientId);
      this.isReady = true;
    } catch (error) {
      this.error = 'PayPal ne répond pas. Vérifiez votre connexion, puis rechargez la page.';
      console.error(error);
    }
  }

  private async handlePaymentSuccess(orderId: string) {
    if (!this.selectedPack?.id) {
      this.error = 'Pack invalide.';
      return;
    }

    this.isLoading = true;
    this.error = '';

    try {
      const result = await firstValueFrom(
        this.paymentService.capturePayPalOrder(orderId, this.selectedPack.id)
      );

      const transactionId = result.transaction?.providerCaptureId || result.transaction?.providerOrderId || orderId;
      const amount = result.pack?.price ?? this.selectedPack.price;
      const packId = result.pack?.id ?? this.selectedPack.id;

      this.consent.trackPurchase(transactionId, amount, packId);

      Swal.fire({
        icon: 'success',
        title: 'Paiement confirmé',
        text: result.credited
          ? 'Votre paiement est validé et vos jetons sont ajoutés.'
          : 'Ce paiement était déjà validé.'
      });

      this.clientService.balanceChanged$.next();
      this.router.navigate(['/dashboard/chat']);
    } catch (error) {
      console.error('Erreur de validation PayPal:', error);
      this.error = 'Le paiement n’est pas encore confirmé. Attendez quelques minutes avant de réessayer : s’il a été encaissé, vos jetons seront ajoutés automatiquement.';
    } finally {
      this.isLoading = false;
    }
  }

  private async initializePayPal(clientId: string) {
    const paypal = await loadScript({
      clientId,
      currency: 'EUR'
    });

    if (!paypal) {
      throw new Error('PayPal SDK indisponible');
    }

    await (paypal as any).Buttons({
      style: {
        layout: 'vertical',
        color: 'gold',
        shape: 'rect',
        label: 'pay'
      },

      createOrder: async () => {
        if (!this.selectedPack?.id) {
          throw new Error('Pack invalide');
        }

        this.isPackOutdated = false;
        try {
          const response = await firstValueFrom(this.paymentService.createPayPalOrder(this.selectedPack));
          return response.orderId;
        } catch (error) {
          this.isPackOutdated = error instanceof HttpErrorResponse && [400, 409].includes(error.status);
          throw error;
        }
      },

      onApprove: async (data: any) => {
        await this.handlePaymentSuccess(data.orderID);
      },

      onError: (err: any) => {
        this.error = this.isPackOutdated
          ? 'Ce pack vient de changer et rien n’a été débité. Revenez à la liste des packs pour voir le nouveau prix.'
          : 'Le paiement n’a pas abouti. Vous pouvez réessayer.';
        console.error('Erreur PayPal:', err);
      },

      onCancel: () => {
        this.error = 'Paiement annulé. Rien n’a été débité.';
      }
    }).render('#paypal-button-container');
  }
}
