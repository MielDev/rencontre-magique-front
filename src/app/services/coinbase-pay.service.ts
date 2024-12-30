// coinbase-commerce.service.ts
import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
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
  private readonly API_URL = 'https://api.commerce.coinbase.com';
  private readonly API_KEY = environment.coinbaseApiKey;

  constructor(private http: HttpClient) { }

  createCharge(chargeData: CoinbaseCharge) {
    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'X-CC-Api-Key': this.API_KEY,
      // 'X-CC-Version': '2018-03-22'
    });

    return this.http.post(`${this.API_URL}/charges`, chargeData, { headers }).subscribe({
      next: (response) => {
        // Handle the response here
        console.log('Charge created successfully:', response);
      },
      error: (error) => {
        // Handle the error here
        console.error('Error creating charge:', error);
      }
    });
  }

  getChargeStatus(chargeId: string) {
    const headers = new HttpHeaders({
      'X-CC-Api-Key': this.API_KEY,
      // 'X-CC-Version': '2018-03-22'
    });

    return this.http.get(`${this.API_URL}/charges/${chargeId}`, { headers }).subscribe({
      next: (response) => {
        // Handle the response here
        console.log('Charge status retrieved successfully:', response);
        return response; // If you need to return the response, handle it accordingly
      },
      error: (error) => {
        // Handle the error here
        console.error('Error retrieving charge status:', error);
      }
    });
  }
}

