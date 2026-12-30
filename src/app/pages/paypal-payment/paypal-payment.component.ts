import { Component, OnInit, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { loadScript } from '@paypal/paypal-js';
import { firstValueFrom } from 'rxjs';
import Swal from 'sweetalert2';
import { environment } from '../../environments/environment';
import { PaymentPack } from '../../interfaces/payment-pack';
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

  constructor(
    private paymentService: PaymentService,
    private router: Router
  ) {}

  async ngOnInit() {
    if (!this.selectedPack?.id) {
      this.error = 'Veuillez selectionner un pack avant de payer.';
      return;
    }

    if (!environment.paypalClientId) {
      this.error = 'PayPal n est pas configure.';
      return;
    }

    try {
      await this.initializePayPal();
    } catch (error) {
      this.error = "Erreur lors de l'initialisation de PayPal";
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

      if (typeof (window as any).sendPurchaseEvent === 'function') {
        (window as any).sendPurchaseEvent(transactionId, amount, packId);
      }

      Swal.fire({
        icon: 'success',
        title: 'Paiement confirme',
        text: result.credited
          ? 'Votre paiement a ete valide et vos pieces ont ete ajoutees.'
          : 'Ce paiement avait deja ete valide.'
      });

      this.router.navigate(['/dashboard/chat']);
    } catch (error) {
      console.error('Erreur de validation PayPal:', error);
      this.error = 'Le paiement n’est pas encore confirmé. Attendez quelques minutes avant de réessayer : s’il a été encaissé, vos jetons seront ajoutés automatiquement.';
    } finally {
      this.isLoading = false;
    }
  }

  private async initializePayPal() {
    const paypal = await loadScript({
      clientId: environment.paypalClientId,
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

        const response = await firstValueFrom(
          this.paymentService.createPayPalOrder(this.selectedPack.id)
        );
        return response.orderId;
      },

      onApprove: async (data: any) => {
        await this.handlePaymentSuccess(data.orderID);
      },

      onError: (err: any) => {
        this.error = 'Une erreur est survenue. Veuillez reessayer.';
        console.error('Erreur PayPal:', err);
      },

      onCancel: () => {
        this.error = 'Paiement annule.';
      }
    }).render('#paypal-button-container');
  }
}
