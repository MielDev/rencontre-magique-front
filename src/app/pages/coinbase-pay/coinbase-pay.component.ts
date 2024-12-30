// coinbase-pay.component.ts
import { Component, OnInit, Input, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CoinbasePayService } from '../../services/coinbase-pay.service';
import { SafePipe } from "../../pipes/safe.pipe";

interface PaymentPack {
  id: string;
  name: string;
  price: number;
  coins: number;
}

@Component({
  selector: 'app-coinbase-pay',
  standalone: true,
  imports: [CommonModule, SafePipe],
  template: `
    <div class="coinbase-pay-container">
      <div class="payment-details" *ngIf="selectedPack">
        <h3>Détails de la commande</h3>
        <p>Pack: {{ selectedPack.name }}</p>
        <p>Prix: €{{ selectedPack.price.toFixed(2) }}</p>
        <p>Pièces: {{ selectedPack.coins }}</p>
      </div>

      <button 
        (click)="initiatePayment()"
        [disabled]="isLoading"
        class="coinbase-pay-button">
        {{ isLoading ? 'Chargement...' : 'Payer avec Coinbase' }}
      </button>

      <div *ngIf="error" class="error-message" role="alert">
        {{ error }}
      </div>

      <!-- Modal de paiement Coinbase -->
      <div *ngIf="showModal" class="modal">
        <div class="modal-content">
          <div class="modal-header">
            <h2>Paiement Coinbase</h2>
            <button class="close-button" (click)="closeModal()">×</button>
          </div>
          <div class="modal-body">
            <iframe
              *ngIf="chargeUrl"
              [src]="chargeUrl | safe"
              class="coinbase-iframe"
              allow="clipboard-write"
            ></iframe>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .coinbase-pay-container {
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
    .coinbase-pay-button {
      width: 100%;
      padding: 12px;
      background-color: #0052FF;
      color: white;
      border: none;
      border-radius: 4px;
      font-weight: bold;
      cursor: pointer;
      transition: background-color 0.3s;
    }
    .coinbase-pay-button:hover {
      background-color: #0039B6;
    }
    .coinbase-pay-button:disabled {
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
    .modal {
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: rgba(0, 0, 0, 0.5);
      display: flex;
      justify-content: center;
      align-items: center;
      z-index: 1000;
    }
    .modal-content {
      background: white;
      padding: 20px;
      border-radius: 8px;
      width: 90%;
      max-width: 600px;
      max-height: 90vh;
      position: relative;
    }
    .modal-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 15px;
    }
    .close-button {
      background: none;
      border: none;
      font-size: 24px;
      cursor: pointer;
      padding: 5px;
    }
    .coinbase-iframe {
      width: 100%;
      height: 600px;
      border: none;
    }
  `]
})
export class CoinbasePayComponent implements OnInit, OnDestroy {
  @Input() selectedPack: any;

  isLoading: boolean = false;
  error: string = '';
  showModal: boolean = false;
  chargeUrl: string = '';
  private chargeId: string = '';
  private statusCheckInterval: any;

  constructor(private coinbaseService: CoinbasePayService) { }

  ngOnInit() {
    console.log('Composant initialisé avec selectedPack:', this.selectedPack);
    if (!this.selectedPack) {
      this.error = 'Pack de paiement non sélectionné';
      return;
    }
  }

  ngOnDestroy() {
    this.clearStatusCheck();
  }

  async initiatePayment() {
    console.log('Initiation du paiement avec selectedPack:', this.selectedPack);
    if (!this.selectedPack) {
      this.error = 'Pack de paiement non sélectionné';
      return;
    }

    this.isLoading = true;
    this.error = '';

    try {
      const chargeData = {
        name: this.selectedPack.name,
        description: `Pack de ${this.selectedPack.coins} pièces`,
        pricing_type: 'fixed_price' as const,
        local_price: {
          amount: this.selectedPack.price.toFixed(2),
          currency: 'EUR'
        },
        metadata: {
          packId: this.selectedPack.id,
          coins: this.selectedPack.coins
        }
      };

      const response: any = await this.coinbaseService.createCharge(chargeData);

      if (response.data) {
        this.chargeId = response.data.id;
        this.chargeUrl = response.data.hosted_url;
        this.showModal = true;
        this.startStatusCheck();
      } else {
        throw new Error('Erreur lors de la création du paiement');
      }
    } catch (error: any) {
      this.error = error.message || 'Une erreur est survenue lors de l\'initialisation du paiement';
      console.error('Coinbase error:', error);
    } finally {
      this.isLoading = false;
    }
  }

  private startStatusCheck() {
    this.statusCheckInterval = setInterval(async () => {
      try {
        const response: any = await this.coinbaseService.getChargeStatus(this.chargeId);

        if (response.data.timeline) {
          const lastStatus = response.data.timeline[response.data.timeline.length - 1].status;

          if (lastStatus === 'COMPLETED') {
            this.handlePaymentSuccess(response.data);
          } else if (['EXPIRED', 'CANCELED'].includes(lastStatus)) {
            this.handlePaymentFailure(lastStatus);
          }
        }
      } catch (error) {
        console.error('Error checking payment status:', error);
      }
    }, 5000); // Vérifier toutes les 5 secondes
  }

  private clearStatusCheck() {
    if (this.statusCheckInterval) {
      clearInterval(this.statusCheckInterval);
    }
  }

  private handlePaymentSuccess(data: any) {
    this.clearStatusCheck();
    this.closeModal();
    // Implémenter votre logique de succès ici
    console.log('Paiement réussi:', data);
  }

  private handlePaymentFailure(status: string) {
    this.clearStatusCheck();
    this.closeModal();
    this.error = status === 'EXPIRED' ?
      'Le paiement a expiré' :
      'Le paiement a été annulé';
  }

  closeModal() {
    this.showModal = false;
    this.chargeUrl = '';
    this.clearStatusCheck();
  }
}