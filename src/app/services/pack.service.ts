import { Injectable } from '@angular/core';
import { PaymentPack } from '../interfaces/payment-pack';

@Injectable({
  providedIn: 'root'
})
export class PackService {
  private readonly storageKey = 'rencontre-magique:selected-pack';
  private pack: PaymentPack | null = null;
  private readonly packs: PaymentPack[] = [
    {
      id: 'base',
      name: 'Pack Base',
      price: 4.6,
      currency: 'EUR',
      coins: 150,
      features: ['100 pieces', '50 pieces supplementaires']
    },
    {
      id: 'standard',
      name: 'Pack Standard',
      price: 9.2,
      currency: 'EUR',
      coins: 300,
      features: ['200 pieces', '100 pieces supplementaires']
    },
    {
      id: 'pro',
      name: 'Pack Pro',
      price: 23,
      currency: 'EUR',
      coins: 750,
      features: ['500 pieces', '250 pieces supplementaires']
    },
    {
      id: 'best-seller',
      name: 'Pack Best Seller',
      price: 41.4,
      currency: 'EUR',
      coins: 1350,
      featured: true,
      features: ['1000 pieces', '350 pieces supplementaires']
    },
    {
      id: 'platine',
      name: 'Pack Platine',
      price: 82.8,
      currency: 'EUR',
      coins: 2700,
      features: ['2200 pieces', '500 pieces supplementaires']
    },
    {
      id: 'full-happiness',
      name: 'Pack Full Happiness',
      price: 99.99,
      currency: 'EUR',
      coins: 3000,
      features: ['2500 pieces', '500 pieces supplementaires']
    }
  ];

  getPacks(): PaymentPack[] {
    return this.packs;
  }

  getPackById(packId: string): PaymentPack | null {
    return this.packs.find((pack) => pack.id === packId) || null;
  }

  setPack(pack: PaymentPack) {
    const knownPack = this.getPackById(pack.id);
    if (!knownPack) {
      throw new Error('Pack invalide');
    }

    this.pack = knownPack;
    if (typeof window !== 'undefined') {
      sessionStorage.setItem(this.storageKey, JSON.stringify(knownPack));
    }
  }

  getPack(): PaymentPack | null {
    if (this.pack) {
      return this.pack;
    }

    if (typeof window === 'undefined') {
      return null;
    }

    const rawPack = sessionStorage.getItem(this.storageKey);
    if (!rawPack) {
      return null;
    }

    try {
      const parsedPack = JSON.parse(rawPack);
      this.pack = this.getPackById(parsedPack.id);
      return this.pack;
    } catch {
      sessionStorage.removeItem(this.storageKey);
      return null;
    }
  }

  clearPack(): void {
    this.pack = null;
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem(this.storageKey);
    }
  }
}
