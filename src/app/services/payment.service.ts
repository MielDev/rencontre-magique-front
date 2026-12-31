import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../environments/environment';
import { PaymentPack } from '../interfaces/payment-pack';

interface PaymentPacksResponse {
  success: boolean;
  packs: PaymentPack[];
  messageCost?: number | null;
}

export interface PaymentHistoryItem {
  id: number;
  date: string;
  provider: string;
  reference: string;
  amount: number;
  currency: string;
  coins: number;
  /** null sans remboursement. */
  refund?: { amount: number; coins: number; date: string } | null;
}

interface CreatePayPalOrderResponse {
  success: boolean;
  orderId: string;
}

interface CapturePayPalOrderResponse {
  success: boolean;
  message: string;
  credited: boolean;
  pack: PaymentPack;
  transaction: {
    providerOrderId: string;
    providerCaptureId: string;
    status: string;
  };
  client: any;
}

@Injectable({
  providedIn: 'root'
})
export class PaymentService {
  private apiUrl = `${environment.apiBase}/payments`;

  constructor(private http: HttpClient) {}

  getPacks(): Observable<PaymentPacksResponse> {
    return this.http.get<PaymentPacksResponse>(`${this.apiUrl}/packs`);
  }

  getHistory(): Observable<PaymentHistoryItem[]> {
    return this.http.get<PaymentHistoryItem[]>(`${this.apiUrl}/history`);
  }

  /** Le prix affiché est joint : le serveur refuse la commande s'il a changé entre-temps. */
  createPayPalOrder({ id, amountCents, coins }: PaymentPack): Observable<CreatePayPalOrderResponse> {
    return this.http.post<CreatePayPalOrderResponse>(`${this.apiUrl}/paypal/orders`, { packId: id, amountCents, coins });
  }

  capturePayPalOrder(orderId: string, packId: string): Observable<CapturePayPalOrderResponse> {
    return this.http.post<CapturePayPalOrderResponse>(`${this.apiUrl}/paypal/capture`, {
      orderId,
      packId
    });
  }
}
