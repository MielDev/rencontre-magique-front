import { CommonModule } from '@angular/common';
import { Component, OnInit, ViewChildren, QueryList, ElementRef, ViewChild } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { CardPaymentComponent } from '../card-payment/card-payment.component';
import { PaypalPaymentComponent } from '../paypal-payment/paypal-payment.component';
import { GooglePayComponent } from '../google-pay/google-pay.component';
import { BinancePayComponent } from "../binance-pay/binance-pay.component";
import { CoinbasePayComponent } from "../coinbase-pay/coinbase-pay.component";
@Component({
  selector: 'app-paiement-step-2',
  standalone: true,
  imports: [CommonModule, CardPaymentComponent, PaypalPaymentComponent, GooglePayComponent, BinancePayComponent, CoinbasePayComponent],
  templateUrl: './paiement-step-2.component.html',
  styleUrl: './paiement-step-2.component.css'
})
export class PaiementStep2Component implements OnInit {
  selectedPack: { name: string; price: number; coins: number } | null = null;
  selectedPaymentMethod: string | null = null;
  isPaymentConfirmed = false;

  // Corriger le sélecteur pour cibler les éléments avec la classe payment-option
  // @ViewChildren('paymentOption') paymentOptions!: QueryList<ElementRef>;
  @ViewChild('continueButton') continueBtn!: ElementRef;

  constructor(private route: ActivatedRoute,) { }

  ngOnInit() {
    this.route.queryParams.subscribe(params => {
      if (params['name'] && params['price'] && params['coins']) {
        this.selectedPack = {
          name: params['name'],
          price: +params['price'],
          coins: +params['coins'],
        };
      } else {
        console.error('Aucun pack sélectionné');
      }
    });
  }

  // Options de paiement disponibles
  paymentOptions = [
    // {
    //   method: 'credit-card',
    //   label: 'Carte de Crédit/Débit',
    //   image: 'img/paiement/carte.png'
    // },
    // {
    //   method: 'google-pay',
    //   label: 'Google Pay',
    //   image: 'img/paiement/google_pay.png'
    // },
    {
      method: 'payPal',
      label: 'PayPal',
      image: 'img/paiement/paypal.png'
    }, 

    //  {
    //    method: 'coinbase-pay',
    //    label: 'coinbase-pay',
    //   image: 'img/paiement/paypal.png'
    // }, 
    // {
    //   method: 'binance-pay',
    //   label: 'binance-pay',
    //   image: 'img/paiement/paypal.png'
    // },
    // {
    //   method: 'payoneer',
    //   label: 'Payoneer',
    //   image: 'img/paiement/payonner.webp'
    // }
  ];

  // Modification dans votre PaiementStep2Component
  selectPaymentMethod(method: string) {
    this.selectedPaymentMethod = method;
    console.log('Méthode sélectionnée:', method);
    console.log('Pack sélectionné:', this.selectedPack);
  }

  onContinue(): void {
    this.isPaymentConfirmed = true;
    if (this.selectedPaymentMethod) {
      console.log(`Méthode de paiement confirmée : ${this.selectedPaymentMethod}`);
      console.log('Pack à envoyer:', this.selectedPack);
    }
  }
}