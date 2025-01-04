import { Component } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { PackService } from '../../services/pack.service';

@Component({
  selector: 'app-buy-coins',
  standalone: true,
  imports: [],
  templateUrl: './buy-coins.component.html',
  styleUrls: ['./buy-coins.component.css'],

})
export class BuyCoinsComponent {
  constructor(private packService: PackService, private router: Router) { }

  selectPack(pack: any) {
    console.log('Pack sélectionné avant navigation:', pack);
    this.packService.setPack(pack);
    this.router.navigate(['/dashboard/paiement-step-2']);
  }
}
