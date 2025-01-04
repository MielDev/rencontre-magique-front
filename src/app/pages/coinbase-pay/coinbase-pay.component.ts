import { Component, OnInit, Input, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { environment } from '../../environments/environment';
import { CoinbaseCharge } from '../../interfaces/coinbase-charge';


@Component({
  selector: 'app-coinbase-pay',
  standalone: true,
  imports: [CommonModule],
  template: `
  <div class="coinbase-pay-container">
    <!-- Card de paiement avec animation d'apparition -->
    <div class="payment-card" [class.visible]="selectedPack">
      <div class="card-header">
        <h2>Paiement Crypto</h2>
        <div class="security-badge">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
          </svg>
          Paiement Sécurisé
        </div>
      </div>

      <!-- Détails de la commande avec animation de fade -->
      <div class="order-details" [style.opacity]="selectedPack ? 1 : 0">
        <div class="detail-row">
          <span class="detail-label">Pack</span>
          <span class="detail-value">{{ selectedPack?.name }}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Prix</span>
          <span class="detail-value highlight">€{{ selectedPack?.price.toFixed(2) }}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Pièces</span>
          <span class="detail-value coins">{{ selectedPack?.coins }}</span>
        </div>
      </div>

      <!-- Bouton de paiement avec effet de loading -->
      <button 
        (click)="initiatePayment()"
        [disabled]="isLoading || !selectedPack"
        class="payment-button"
        [class.loading]="isLoading">
        <span class="button-content">
          <svg *ngIf="!isLoading" xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10"/>
            <path d="M12 6v6l4 2"/>
          </svg>
          <div *ngIf="isLoading" class="loader"></div>
          {{ isLoading ? 'Chargement...' : 'Payer avec Crypto' }}
        </span>
      </button>

      <!-- Message d'erreur avec animation de slide -->
      <div class="error-container">
        <div *ngIf="error" class="error-message" role="alert">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10"/>
            <line x1="12" y1="8" x2="12" y2="12"/>
            <line x1="12" y1="16" x2="12" y2="16"/>
          </svg>
          {{ error }}
        </div>
      </div>
    </div>

    <!-- Modal avec animation de fade -->
    <div class="modal-backdrop" [class.show]="showModal" (click)="closeModal()">
      <div class="modal-dialog" (click)="$event.stopPropagation()">
        <div class="modal-content">
          <div class="modal-header">
            <h3>Finaliser le paiement</h3>
            <button class="close-button" (click)="closeModal()">
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <line x1="18" y1="6" x2="6" y2="18"/>
                <line x1="6" y1="6" x2="18" y2="18"/>
              </svg>
            </button>
          </div>
          <div class="modal-body">
            <iframe
              [src]="sanitizedChargeUrl"
              class="coinbase-iframe"
              [class.visible]="chargeUrl"
              allow="clipboard-write; camera">
            </iframe>
          </div>
        </div>
      </div>
    </div>
  </div>
`,
  styles: [`
  .coinbase-pay-container {
    padding: 20px;
    max-width: 480px;
    margin: 0 auto;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
  }

  .payment-card {
    background: white;
    border-radius: 16px;
    box-shadow: 0 4px 24px rgba(0, 0, 0, 0.06);
    padding: 24px;
    opacity: 0;
    transform: translateY(20px);
    transition: all 0.3s ease-out;
  }

  .payment-card.visible {
    opacity: 1;
    transform: translateY(0);
  }

  .card-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 24px;
  }

  .card-header h2 {
    margin: 0;
    font-size: 24px;
    color: #1A1F36;
  }

  .security-badge {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 6px 12px;
    background: #F7FAFC;
    border-radius: 20px;
    color: #4A5568;
    font-size: 14px;
  }

  .order-details {
    background: #F7FAFC;
    border-radius: 12px;
    padding: 20px;
    margin-bottom: 24px;
    transition: opacity 0.3s ease;
  }

  .detail-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 8px 0;
  }

  .detail-row:not(:last-child) {
    border-bottom: 1px solid rgba(0, 0, 0, 0.06);
  }

  .detail-label {
    color: #4A5568;
    font-size: 15px;
  }

  .detail-value {
    font-weight: 600;
    color: #1A1F36;
  }

  .detail-value.highlight {
    color: #0052FF;
    font-size: 18px;
  }

  .detail-value.coins {
    display: inline-flex;
    align-items: center;
    gap: 4px;
  }

  .payment-button {
    width: 100%;
    padding: 16px;
    background: #0052FF;
    color: white;
    border: none;
    border-radius: 12px;
    font-weight: 600;
    font-size: 16px;
    cursor: pointer;
    transition: all 0.2s ease;
    position: relative;
    overflow: hidden;
  }

  .payment-button:not(:disabled):hover {
    background: #0039B6;
    transform: translateY(-1px);
    box-shadow: 0 4px 12px rgba(0, 82, 255, 0.2);
  }

  .payment-button:disabled {
    background: #E2E8F0;
    cursor: not-allowed;
  }

  .button-content {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
  }

  .loader {
    width: 20px;
    height: 20px;
    border: 3px solid rgba(255, 255, 255, 0.3);
    border-radius: 50%;
    border-top-color: white;
    animation: spin 1s linear infinite;
  }

  @keyframes spin {
    to { transform: rotate(360deg); }
  }

  .error-container {
    min-height: 60px;
    margin-top: 16px;
  }

  .error-message {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 12px 16px;
    background: #FEE2E2;
    border-radius: 8px;
    color: #DC2626;
    font-size: 14px;
    animation: slideIn 0.3s ease;
  }

  @keyframes slideIn {
    from { transform: translateY(-10px); opacity: 0; }
    to { transform: translateY(0); opacity: 1; }
  }

  .modal-backdrop {
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: rgba(0, 0, 0, 0.5);
    display: flex;
    justify-content: center;
    align-items: center;
    opacity: 0;
    visibility: hidden;
    transition: all 0.3s ease;
    backdrop-filter: blur(4px);
    z-index: 1000;
  }

  .modal-backdrop.show {
    opacity: 1;
    visibility: visible;
  }

  .modal-dialog {
    width: 90%;
    max-width: 600px;
    transform: translateY(20px);
    transition: transform 0.3s ease;
  }

  .modal-backdrop.show .modal-dialog {
    transform: translateY(0);
  }

  .modal-content {
    background: white;
    border-radius: 16px;
    box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
    overflow: hidden;
  }

  .modal-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 20px 24px;
    border-bottom: 1px solid #E2E8F0;
  }

  .modal-header h3 {
    margin: 0;
    font-size: 20px;
    color: #1A1F36;
  }

  .close-button {
    background: none;
    border: none;
    padding: 8px;
    cursor: pointer;
    color: #4A5568;
    border-radius: 8px;
    transition: all 0.2s ease;
  }

  .close-button:hover {
    background: #F7FAFC;
    color: #1A1F36;
  }

  .modal-body {
    padding: 0;
    background: #F7FAFC;
  }

  .coinbase-iframe {
    width: 100%;
    height: 600px;
    border: none;
    opacity: 0;
    transition: opacity 0.3s ease;
  }

  .coinbase-iframe.visible {
    opacity: 1;
  }

  @media (max-width: 640px) {
    .coinbase-pay-container {
      padding: 16px;
    }

    .payment-card {
      padding: 20px;
      border-radius: 12px;
    }

    .modal-dialog {
      width: 100%;
      height: 100%;
      margin: 0;
    }

    .modal-content {
      height: 100%;
      border-radius: 0;
    }

    .coinbase-iframe {
      height: calc(100vh - 70px);
    }
  }
`]

})
export class CoinbasePayComponent implements OnInit, OnDestroy {
  @Input() selectedPack: any;

  isLoading: boolean = false;
  error: string = '';
  showModal: boolean = false;
  chargeUrl: string = '';
  sanitizedChargeUrl!: SafeResourceUrl;
  private chargeId: string = '';
  private statusCheckInterval: any;
  isIframeLoading: boolean = true;

  constructor(private sanitizer: DomSanitizer) { }


  onIframeLoad() {
    this.isIframeLoading = false;
  }


  ngOnInit() {
    if (!this.selectedPack) {
      this.error = 'Pack de paiement non sélectionné';
    }
  }

  ngOnDestroy() {
    this.clearStatusCheck();
  }

  private async createCharge(data: CoinbaseCharge): Promise<any> {
    try {
      const response = await fetch(`${environment.coinbaseApiUrl}/charges`, {
        method: 'POST',
        headers: {
          'X-CC-Api-Key': environment.coinbaseApiKey,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(data)
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      return response.json();
    } catch (error) {
      console.error('Error creating charge:', error);
      throw error;
    }
  }

  private async getChargeStatus(chargeId: string): Promise<any> {
    try {
      const response = await fetch(`${environment.coinbaseApiUrl}/charges/${chargeId}`, {
        method: 'GET',
        headers: {
          'X-CC-Api-Key': environment.coinbaseApiKey
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      return response.json();
    } catch (error) {
      console.error('Error getting charge status:', error);
      throw error;
    }
  }

  async initiatePayment() {
    if (!this.selectedPack) {
      this.error = 'Pack de paiement non sélectionné';
      return;
    }

    this.isLoading = true;
    this.error = '';
    this.isIframeLoading = true;  // Réinitialiser le loader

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

      const response = await this.createCharge(chargeData);

      if (response.data) {
        this.chargeId = response.data.id;
        this.showModal = true;
        // Attendre que le modal soit affiché avant de charger l'iframe
        setTimeout(() => {
          this.chargeUrl = response.data.hosted_url;
          this.sanitizedChargeUrl = this.sanitizer.bypassSecurityTrustResourceUrl(this.chargeUrl);
        }, 300);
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

  handleModalBackdropClick(event: MouseEvent) {
    // Fermer le modal uniquement si on clique sur l'arrière-plan
    if ((event.target as HTMLElement).classList.contains('modal')) {
      this.closeModal();
    }
  }


  private startStatusCheck() {
    this.statusCheckInterval = setInterval(async () => {
      try {
        const response = await this.getChargeStatus(this.chargeId);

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
    }, 5000);
  }

  private clearStatusCheck() {
    if (this.statusCheckInterval) {
      clearInterval(this.statusCheckInterval);
    }
  }

  private handlePaymentSuccess(data: any) {
    this.clearStatusCheck();
    this.closeModal();
    // Implementer votre logique de succès ici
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