import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { CardPaymentComponent } from '../card-payment/card-payment.component';
import { PaypalPaymentComponent } from '../paypal-payment/paypal-payment.component';
import { GooglePayComponent } from '../google-pay/google-pay.component';
import { CoinbasePayComponent } from '../coinbase-pay/coinbase-pay.component';
import { PackService } from '../../services/pack.service';
import { PaymentPack } from '../../interfaces/payment-pack';

@Component({
  selector: 'app-paiement-step-2',
  standalone: true,
  imports: [CommonModule, CardPaymentComponent, PaypalPaymentComponent, GooglePayComponent, CoinbasePayComponent],
  templateUrl: './paiement-step-2.component.html',
  styleUrl: './paiement-step-2.component.css'
})
export class PaiementStep2Component implements OnInit {
  selectedPaymentMethod: string | null = null;
  selectedPack: PaymentPack | null = null;

  paymentOptions = [
    {
      method: 'payPal',
      label: 'PayPal / Carte Bancaire',
      image: 'img/paiement/paypal.png'
    }
  ];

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

  selectPaymentMethod(method: string) {
    this.selectedPaymentMethod = method;
  }
}
