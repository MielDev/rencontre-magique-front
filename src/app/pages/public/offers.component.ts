import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FilPageComponent } from '../../components/fil-page/fil-page.component';
import { PerlesComponent } from '../../components/perles/perles.component';
import { PaymentPack } from '../../interfaces/payment-pack';
import { AuthService } from '../../services/auth.service';
import { PackService } from '../../services/pack.service';
import { PaymentService } from '../../services/payment.service';
import '../../locale-fr';
import { RevealDirective } from '../../directives/reveal.directive';

@Component({
  selector: 'app-offers',
  standalone: true,
  imports: [CurrencyPipe, DecimalPipe, RouterLink, FilPageComponent, PerlesComponent, RevealDirective],
  templateUrl: './offers.component.html',
  styleUrls: ['./public-pages.css', './offers.component.css'],
})
export class OffersComponent implements OnInit {
  private readonly packService = inject(PackService);
  private readonly paymentService = inject(PaymentService);
  private readonly router = inject(Router);

  readonly isLoggedIn = inject(AuthService).isLoggedIn();
  /** null tant que les packs ne sont pas chargés. */
  packs: PaymentPack[] | null = null;
  packsError = false;
  /** Pack regardé, dont les messages sont enfilés sur le fil. */
  shown: PaymentPack | null = null;

  /** Coût réel configuré sur le serveur. Reste null si l'API ne répond pas. */
  messageCost: number | null = null;

  ngOnInit(): void {
    this.loadPacks();
  }

  loadPacks(): void {
    this.packsError = false;
    this.paymentService.getPacks().subscribe({
      next: ({ packs, messageCost }) => {
        this.packs = packs;
        this.messageCost = messageCost || null;
        this.shown = packs.find(({ featured }) => featured) ?? packs[0] ?? null;
      },
      error: () => (this.packsError = true),
    });
  }

  messagesFor(pack: PaymentPack): number {
    return this.messageCost ? Math.floor(pack.coins / this.messageCost) : 0;
  }

  get largestPack(): number {
    return Math.max(0, ...(this.packs ?? []).map(pack => this.messagesFor(pack)));
  }

  /** Lu par les lecteurs d'écran avec le nom du pack. */
  describe({ coins, price }: PaymentPack): string {
    return `, ${coins} jetons pour ${price.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} euros`;
  }

  choose(pack: PaymentPack): void {
    if (!this.isLoggedIn) {
      this.router.navigate(['/inscription']);
      return;
    }

    this.packService.setPack(pack);
    this.router.navigate(['/dashboard/buy-coins']);
  }
}
