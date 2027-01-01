import { Injectable } from '@angular/core';
import { PaymentPack } from '../interfaces/payment-pack';

/** Retient le pack choisi entre les offres publiques et la page d'achat. */
@Injectable({
  providedIn: 'root'
})
export class PackService {
  private readonly storageKey = 'rencontre-magique:selected-pack';

  /** Seul l'identifiant est gardé : le prix est toujours relu sur le serveur. */
  setPack(pack: PaymentPack): void {
    sessionStorage.setItem(this.storageKey, pack.id);
  }

  clear(): void {
    sessionStorage.removeItem(this.storageKey);
  }

  getPackId(): string | null {
    return sessionStorage.getItem(this.storageKey);
  }
}
