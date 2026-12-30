// coinbase-commerce.service.ts
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../environments/environment';

interface CoinbaseCharge {
  name: string;
  description: string;
  pricing_type: 'fixed_price';
  local_price: {
    amount: string;
    currency: string;
  };
  metadata: {
    packId: string;
    coins: number;
  };
}

@Injectable({
  providedIn: 'root'
})
export class CoinbasePayService {
  private readonly apiUrl = `${environment.apiBase}/payments/coinbase/charges`;

  constructor(private http: HttpClient) { }

  createCharge(chargeData: CoinbaseCharge) {
    return this.http.post(this.apiUrl, chargeData).subscribe({
      error: (error) => {
        // Handle the error here
        console.error('Error creating charge:', error);
      }
    });
  }

  getChargeStatus(chargeId: string) {
    return this.http.get(`${this.apiUrl}/${chargeId}`).subscribe({
      error: (error) => {
        // Handle the error here
        console.error('Error retrieving charge status:', error);
      }
    });
  }
}

