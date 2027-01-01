import { Component, EventEmitter, Input, NgZone, OnChanges, OnInit, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { loadScript } from '@paypal/paypal-js';
import { firstValueFrom } from 'rxjs';
import { PaymentPack } from '../../interfaces/payment-pack';
import { CookieConsentService } from '../../services/cookie-consent.service';
import { ClientService } from '../../services/client.service';
import { SettingsService } from '../../services/settings.service';
import { PaymentService } from '../../services/payment.service';

export interface PaymentReceipt {
  /** Faux si ce paiement avait déjà été enregistré. */
  credited: boolean;
  coins: number;
}

@Component({
  selector: 'app-paypal-payment',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './paypal-payment.component.html',
  styleUrl: './paypal-payment.component.css'
})
export class PaypalPaymentComponent implements OnInit, OnChanges {
  @Input() selectedPack: PaymentPack | null = null;
  @Output() paid = new EventEmitter<PaymentReceipt>();
  error = '';
  isLoading = false;
  isReady = false;
  /** PayPal est inutilisable : changer de pack n'y fera rien. */
  private isUnavailable = false;
  private isPackOutdated = false;
  /** Pack de la commande en cours. La personne peut en choisir un autre pendant que PayPal est ouvert. */
  private orderedPack: PaymentPack | null = null;

  constructor(
    private paymentService: PaymentService,
    private clientService: ClientService,
    private consent: CookieConsentService,
    private settings: SettingsService,
    private zone: NgZone
  ) {}

  ngOnChanges(): void {
    if (!this.isUnavailable) {
      this.error = '';
    }
  }

  async ngOnInit() {
    if (!this.selectedPack?.id) {
      this.error = 'Choisissez un pack avant de payer.';
      return;
    }

    const clientId = (await this.settings.load().catch(() => null))?.paypalClientId;
    if (!clientId) {
      console.error('Identifiant PayPal non reçu : vérifiez PAYPAL_CLIENT_ID sur le serveur');
      this.isUnavailable = true;
      this.error = 'Le paiement est momentanément indisponible. Réessayez plus tard.';
      return;
    }

    try {
      await this.initializePayPal(clientId);
      this.zone.run(() => (this.isReady = true));
    } catch (error) {
      this.zone.run(() => {
        this.isUnavailable = true;
        this.error = 'PayPal ne répond pas. Vérifiez votre connexion, puis rechargez la page.';
      });
      console.error(error);
    }
  }

  private async handlePaymentSuccess(orderId: string) {
    const pack = this.orderedPack;
    if (!pack?.id) {
      this.error = 'Pack invalide.';
      return;
    }

    this.isLoading = true;
    this.error = '';

    try {
      const result = await firstValueFrom(
        this.paymentService.capturePayPalOrder(orderId, pack.id)
      );

      const transactionId = result.transaction?.providerCaptureId || result.transaction?.providerOrderId || orderId;
      const amount = result.pack?.price ?? pack.price;
      const packId = result.pack?.id ?? pack.id;

      this.consent.trackPurchase(transactionId, amount, packId);

      this.clientService.balanceChanged$.next();
      this.paid.emit({ credited: result.credited, coins: result.pack?.coins ?? pack.coins });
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

    // PayPal appelle ces fonctions de son côté : sans zone.run, Angular n'afficherait pas le résultat.
    await (paypal as any).Buttons({
      style: {
        layout: 'vertical',
        color: 'gold',
        shape: 'rect',
        label: 'pay'
      },

      createOrder: () => this.zone.run(async () => {
        if (!this.selectedPack?.id) {
          throw new Error('Pack invalide');
        }

        this.error = '';
        this.isPackOutdated = false;
        this.orderedPack = this.selectedPack;
        try {
          const response = await firstValueFrom(this.paymentService.createPayPalOrder(this.selectedPack));
          return response.orderId;
        } catch (error) {
          this.isPackOutdated = error instanceof HttpErrorResponse && [400, 409].includes(error.status);
          throw error;
        }
      }),

      onApprove: (data: any) => this.zone.run(() => this.handlePaymentSuccess(data.orderID)),

      onError: (err: any) => this.zone.run(() => {
        this.error = this.isPackOutdated
          ? 'Ce pack vient de changer et rien n’a été débité. Rechargez la page pour voir le nouveau prix.'
          : 'Le paiement n’a pas abouti. Vous pouvez réessayer.';
        console.error('Erreur PayPal:', err);
      }),

      onCancel: () => this.zone.run(() => (this.error = 'Paiement annulé. Rien n’a été débité.'))
    }).render('#paypal-button-container');
  }
}
