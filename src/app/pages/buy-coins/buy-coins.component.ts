import { Component, OnInit } from '@angular/core';
import { CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
import { Router } from '@angular/router';
import { PaymentPack } from '../../interfaces/payment-pack';
import { PackService } from '../../services/pack.service';
import { AuthService } from '../../services/auth.service';
import { PaymentHistoryItem, PaymentService } from '../../services/payment.service';
import '../../locale-fr';

@Component({
  selector: 'app-buy-coins',
  standalone: true,
  imports: [CurrencyPipe, DatePipe, DecimalPipe],
  templateUrl: './buy-coins.component.html',
  styleUrls: ['../public/public-pages.css', '../public/offers.component.css', './buy-coins.component.css']
})
export class BuyCoinsComponent implements OnInit {
  /** null tant que les packs ne sont pas chargés. */
  packs: PaymentPack[] | null = null;
  packsError = false;

  /** Coût réel configuré sur le serveur. Reste null si l'API ne répond pas. */
  messageCost: number | null = null;

  /** null tant que l'historique n'est pas chargé. */
  history: PaymentHistoryItem[] | null = null;
  historyError = false;

  constructor(
    private packService: PackService,
    private paymentService: PaymentService,
    private authService: AuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadPacks();
    this.loadHistory();
  }

  loadPacks(): void {
    this.packsError = false;
    this.paymentService.getPacks().subscribe({
      next: ({ packs, messageCost }) => {
        this.packs = packs;
        this.messageCost = messageCost || null;
      },
      error: () => (this.packsError = true),
    });
  }

  loadHistory(): void {
    this.historyError = false;
    this.paymentService.getHistory().subscribe({
      next: history => (this.history = history),
      error: error => {
        if (error?.status === 401) {
          this.authService.handleInvalidSession(error);
          return;
        }
        this.historyError = true;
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
