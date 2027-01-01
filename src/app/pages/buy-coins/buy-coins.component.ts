import { CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectorRef, Component, ElementRef, OnInit, ViewChild, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { PerlesComponent } from '../../components/perles/perles.component';
import { PaymentPack } from '../../interfaces/payment-pack';
import { AuthService } from '../../services/auth.service';
import { ClientService } from '../../services/client.service';
import { PackService } from '../../services/pack.service';
import { PaymentHistoryItem, PaymentService } from '../../services/payment.service';
import { PaymentReceipt, PaypalPaymentComponent } from '../paypal-payment/paypal-payment.component';
import '../../locale-fr';

@Component({
  selector: 'app-buy-coins',
  standalone: true,
  imports: [CurrencyPipe, DatePipe, DecimalPipe, RouterLink, PaypalPaymentComponent, PerlesComponent],
  templateUrl: './buy-coins.component.html',
  styleUrl: './buy-coins.component.css'
})
export class BuyCoinsComponent implements OnInit {
  @ViewChild('payment') private payment?: ElementRef<HTMLElement>;
  @ViewChild('receiptPanel') private receiptPanel?: ElementRef<HTMLElement>;

  private readonly packService = inject(PackService);
  private readonly paymentService = inject(PaymentService);
  private readonly clientService = inject(ClientService);
  private readonly authService = inject(AuthService);
  private readonly cdr = inject(ChangeDetectorRef);

  /** null tant que les packs ne sont pas chargés. */
  packs: PaymentPack[] | null = null;
  packsError = false;
  selected: PaymentPack | null = null;

  /** Coût réel configuré sur le serveur. Reste null si l'API ne répond pas. */
  messageCost: number | null = null;
  /** null tant que le solde n'est pas connu. */
  balance: number | null = null;
  /** Dernier paiement accepté pendant cette visite. */
  receipt: PaymentReceipt | null = null;

  /** null tant que l'historique n'est pas chargé. */
  history: PaymentHistoryItem[] | null = null;
  historyError = false;

  ngOnInit(): void {
    this.loadPacks();
    this.loadBalance();
    this.loadHistory();
  }

  loadPacks(): void {
    this.packsError = false;
    this.paymentService.getPacks().subscribe({
      next: ({ packs, messageCost }) => {
        this.packs = packs;
        this.messageCost = messageCost || null;
        // Pack choisi sur la page publique des offres, avec le prix actuel du serveur.
        const packId = this.packService.getPackId();
        this.selected = packs.find(({ id }) => id === packId) ?? null;
      },
      error: () => (this.packsError = true),
    });
  }

  private loadBalance(): void {
    this.clientService.getCurrentClient().subscribe({
      next: client => (this.balance = Number(client?.jeton) || 0),
      error: error => this.authService.handleInvalidSession(error),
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

  countMessages(coins: number): number {
    return this.messageCost ? Math.floor(coins / this.messageCost) : 0;
  }

  get largestPack(): number {
    return Math.max(0, ...(this.packs ?? []).map(({ coins }) => this.countMessages(coins)));
  }

  selectPack(pack: PaymentPack): void {
    this.selected = pack;
    this.packService.setPack(pack);
  }

  goToPayment(): void {
    this.payment?.nativeElement.scrollIntoView({ block: 'center' });
    this.payment?.nativeElement.focus({ preventScroll: true });
  }

  onPaid(receipt: PaymentReceipt): void {
    this.receipt = receipt;
    this.selected = null;
    this.packService.clear();
    this.loadBalance();
    this.loadHistory();
    this.cdr.detectChanges();
    this.receiptPanel?.nativeElement.scrollIntoView({ block: 'center' });
    this.receiptPanel?.nativeElement.focus({ preventScroll: true });
  }
}
