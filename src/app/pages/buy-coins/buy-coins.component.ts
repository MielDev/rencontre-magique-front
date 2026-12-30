import { Component, OnInit } from '@angular/core';
import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { Router } from '@angular/router';
import { PaymentPack } from '../../interfaces/payment-pack';
import { PackService } from '../../services/pack.service';
import { PaymentService } from '../../services/payment.service';
import '../../locale-fr';

@Component({
  selector: 'app-buy-coins',
  standalone: true,
  imports: [CurrencyPipe, DecimalPipe],
  templateUrl: './buy-coins.component.html',
  styleUrls: ['../public/public-pages.css', '../public/offers.component.css', './buy-coins.component.css']
})
export class BuyCoinsComponent implements OnInit {
  packs: PaymentPack[];

  /** Coût réel configuré sur le serveur. Reste null si l'API ne répond pas. */
  messageCost: number | null = null;

  constructor(
    private packService: PackService,
    private paymentService: PaymentService,
    private router: Router
  ) {
    this.packs = this.packService.getPacks();
  }

  ngOnInit(): void {
    this.paymentService.getPacks().subscribe({
      next: ({ messageCost }) => (this.messageCost = messageCost || null),
      error: () => {
        // Les packs restent affichés sans l'équivalent en messages.
      },
    });
  }

  messagesFor(pack: PaymentPack): number {
    return this.messageCost ? Math.floor(pack.coins / this.messageCost) : 0;
  }

  selectPack(pack: PaymentPack) {
    this.packService.setPack(pack);
    this.router.navigate(['/dashboard/paiement-step-2']);
  }
}
