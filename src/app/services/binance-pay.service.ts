// binance-pay.service.ts
import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { environment } from '../environments/environment';
import * as crypto from 'crypto-js';

interface BinancePayOrder {
  merchantTradeNo: string;
  totalFee: number;
  currency: string;
  productName: string;
  productDetail: string;
}

@Injectable({
  providedIn: 'root'
})
export class BinancePayService {
  private readonly API_URL = 'https://bpay.binanceapi.com';
  private readonly API_KEY = environment.binancePayApiKey;
  private readonly API_SECRET = environment.binancePaySecretKey;

  constructor(private http: HttpClient) { }

  private generateNonce(): string {
    return Math.random().toString(36).substring(2, 15) +
      Math.random().toString(36).substring(2, 15);
  }

  private generateTimestamp(): number {
    return Date.now();
  }

  private generateSignature(timestamp: number, nonce: string, body: string): string {
    const payload = timestamp + "\n" + nonce + "\n" + body + "\n";
    return crypto.HmacSHA512(payload, this.API_SECRET).toString();
  }

  private createHeaders(timestamp: number, nonce: string, signature: string) {
    return new HttpHeaders({
      'Content-Type': 'application/json',
      'BinancePay-Timestamp': timestamp.toString(),
      'BinancePay-Nonce': nonce,
      'BinancePay-Certificate-SN': this.API_KEY,
      'BinancePay-Signature': signature
    });
  }

  async createOrder(orderData: BinancePayOrder) {
    const timestamp = this.generateTimestamp();
    const nonce = this.generateNonce();
    const body = JSON.stringify({
      ...orderData,
      returnUrl: `${window.location.origin}/payment/success`,
      cancelUrl: `${window.location.origin}/payment/cancel`,
    });

    const signature = this.generateSignature(timestamp, nonce, body);
    const headers = this.createHeaders(timestamp, nonce, signature);

    return this.http.post(`${this.API_URL}/binancepay/openapi/v2/order`, body, { headers }).toPromise();
  }
}