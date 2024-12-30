// binance-pay.component.ts
import { Component, OnInit, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { BinancePayService } from '../../services/binance-pay.service';

interface PaymentPack {
  id: string;
  name: string;
  price: number;
  coins: number;
}

@Component({
  selector: 'app-binance-pay',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="binance-pay-container">
      <div class="payment-details" *ngIf="selectedPack">
        <h3>Détails de la commande</h3>
        <p>Pack: {{ selectedPack.name }}</p>
        <p>Prix: €{{ selectedPack.price}}</p>
        <p>Pièces: {{ selectedPack.coins }}</p>
      </div>

      <button 
        (click)="initiatePayment()"
        [disabled]="isLoading"
        class="binance-pay-button">
        {{ isLoading ? 'Chargement...' : 'Payer avec Binance' }}
      </button>

      <div *ngIf="error" class="error-message" role="alert">
        {{ error }}
      </div>
    </div>
  `,
  styles: [`
    .binance-pay-container {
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
    .binance-pay-button {
      width: 100%;
      padding: 12px;
      background-color: #F0B90B;
      color: black;
      border: none;
      border-radius: 4px;
      font-weight: bold;
      cursor: pointer;
      transition: background-color 0.3s;
    }
    .binance-pay-button:hover {
      background-color: #F8D12F;
    }
    .binance-pay-button:disabled {
      background-color: #cccccc;
      cursor: not-allowed;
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
export class BinancePayComponent implements OnInit {
  @Input() selectedPack: any;
  
  isLoading: boolean = false;
  error: string = '';

  constructor(private binancePayService: BinancePayService) { }

  ngOnInit() {
    if (!this.selectedPack) {
      this.error = 'Pack de paiement non sélectionné';
      return;
    }
  }

  async initiatePayment() {
    if (!this.selectedPack) {
      this.error = 'Pack de paiement non sélectionné';
      return;
    }

    this.isLoading = true;
    this.error = '';

    try {
      const orderData = {
        merchantTradeNo: `ORDER-${Date.now()}`,
        totalFee: this.selectedPack.price,
        currency: 'EUR',
        productName: this.selectedPack.name,
        productDetail: `Pack de ${this.selectedPack.coins} pièces`
      };

      const response: any = await this.binancePayService.createOrder(orderData);

      if (response.status === 'SUCCESS') {
        // Rediriger vers l'URL de paiement Binance
        window.location.href = response.data.checkoutUrl;
      } else {
        throw new Error(response.errorMessage || 'Erreur lors de la création du paiement');
      }
    } catch (error: any) {
      this.error = error.message || 'Une erreur est survenue lors de l\'initialisation du paiement';
      console.error('Binance Pay error:', error);
    } finally {
      this.isLoading = false;
    }
  }
}