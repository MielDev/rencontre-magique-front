import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { PaymentPack } from '../../interfaces/payment-pack';
import { PackService } from '../../services/pack.service';

@Component({
  selector: 'app-buy-coins',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './buy-coins.component.html',
  styleUrls: ['./buy-coins.component.css']
})
export class BuyCoinsComponent {
  packs: PaymentPack[];

  constructor(private packService: PackService, private router: Router) {
    this.packs = this.packService.getPacks();
  }

  selectPack(pack: PaymentPack) {
    this.packService.setPack(pack);
    this.router.navigate(['/dashboard/paiement-step-2']);
  }
}
