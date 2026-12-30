import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { PaypalPaymentComponent } from '../paypal-payment/paypal-payment.component';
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

  constructor(
    private packService: PackService,
    private router: Router
  ) {}

  ngOnInit() {
    this.selectedPack = this.packService.getPack();
    if (!this.selectedPack) {
      this.router.navigate(['/dashboard/buy-coins']);
    }
  }
}
