import { CurrencyPipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { RegistrationFormComponent } from '../../components/registration-form/registration-form.component';
import { RevealDirective } from '../../directives/reveal.directive';
import { PaymentPack } from '../../interfaces/payment-pack';
import { PaymentService } from '../../services/payment.service';
import '../../locale-fr';

@Component({
  selector: 'app-accueil',
  standalone: true,
  imports: [CurrencyPipe, RouterLink, RegistrationFormComponent, RevealDirective],
  templateUrl: './acceuil.component.html',
  styleUrls: ['./acceuil.component.css']
})
export class AcceuilComponent implements OnInit {
  private readonly paymentService = inject(PaymentService);

  /** Pack le moins cher. Reste null si l'API ne répond pas. */
  firstPack: PaymentPack | null = null;

  /** Coût réel configuré sur le serveur. Reste null si l'API ne répond pas. */
  messageCost: number | null = null;

  ngOnInit(): void {
    this.paymentService.getPacks().subscribe({
      next: ({ packs, messageCost }) => {
        this.firstPack = packs?.[0] ?? null;
        this.messageCost = messageCost || null;
      },
      error: () => {
        // Le prix et le coût par message restent masqués.
      },
    });
  }
}
