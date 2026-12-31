import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { PaypalPaymentComponent } from '../paypal-payment/paypal-payment.component';
import { PaymentService } from '../../services/payment.service';
import { PackService } from '../../services/pack.service';
import { PaymentPack } from '../../interfaces/payment-pack';
import '../../locale-fr';

@Component({
  selector: 'app-paiement-step-2',
  standalone: true,
  imports: [CurrencyPipe, DecimalPipe, RouterLink, PaypalPaymentComponent],
  templateUrl: './paiement-step-2.component.html',
  styleUrl: './paiement-step-2.component.css'
})
export class PaiementStep2Component implements OnInit {
  selectedPack: PaymentPack | null = null;
  hasError = false;

  constructor(
    private packService: PackService,
    private paymentService: PaymentService,
    private router: Router
  ) {}

  ngOnInit() {
    this.load();
  }

  /** Relit le pack sur le serveur, pour afficher le prix réellement demandé. */
  load(): void {
    const packId = this.packService.getPackId();
    if (!packId) {
      this.router.navigate(['/dashboard/buy-coins']);
      return;
    }

    this.hasError = false;
    this.paymentService.getPacks().subscribe({
      next: ({ packs }) => {
        this.selectedPack = packs.find(({ id }) => id === packId) ?? null;
        if (!this.selectedPack) {
          this.router.navigate(['/dashboard/buy-coins']);
        }
      },
      error: () => (this.hasError = true),
    });
  }
}
