// card-payment.component.ts
import { Component, OnInit, Input } from '@angular/core';
import { environment } from '../../environments/environment';
import { CardPaymentService } from '../../services/card-payment.service';
import { CommonModule } from '@angular/common';

declare var FeexPayButton: any;

@Component({
  selector: 'app-card-payment',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="payment-section">
      <div id="render"></div>
      <div class="payment-info" *ngIf="selectedPack">
        <h3>Détails du paiement</h3>
        <p>Pack: {{ selectedPack.name }}</p>
        <p>Montant: €{{ selectedPack.price }}</p>
        <p>Pièces: {{ selectedPack.coins }}</p>
      </div>
    </div>
  `,
  styles: [`
    .payment-section {
      padding: 20px;
      border-radius: 8px;
      background: white;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    }
    .payment-info {
      margin-top: 20px;
      padding: 15px;
      background: #f8f9fa;
      border-radius: 6px;
    }
  `]
})
export class CardPaymentComponent implements OnInit {
  @Input() selectedPack: any;

  constructor(private cardPaymentService: CardPaymentService) { }

  ngOnInit() {
    this.initializeFeexPay();
  }

  private initializeFeexPay() {
    if (!this.selectedPack) {
      console.error('Aucun pack sélectionné');
      return;
    }

    if (!environment.feexpayShopId || !environment.feexpayCheckoutToken) {
      console.error('Configuration FeexPay manquante');
      return;
    }

    const config = {
      id: environment.feexpayShopId,
      amount: this.selectedPack.price,
      token: environment.feexpayCheckoutToken,
      callback: () => this.onPaymentComplete(),
      callback_url: environment.paymentCallbackUrl,
      mode: environment.production ? 'LIVE' : 'SANDBOX',
      custom_button: false,
      currency: 'USD',
      custom_id: this.generateCustomId(),
      description: `Achat d'un pack ${this.selectedPack.name} pour un montant de ${this.selectedPack.price}`,
      case: 'CARD'
    };

    // Initialisation du bouton FeexPay
    FeexPayButton.init("render", config);
  }

  private generateCustomId(): string {
    return 'order_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
  }

  private onPaymentComplete() {
    this.cardPaymentService.handlePaymentComplete(this.selectedPack)
      .subscribe({
        next: (response) => {
          console.log('Paiement traité avec succès', response);
          // Logique post-paiement ici
        },
        error: (error) => {
          console.error('Erreur lors du traitement du paiement', error);
        }
      });
  }
}
