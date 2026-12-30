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

  createPayPalOrder(packId: string): Observable<CreatePayPalOrderResponse> {
    return this.http.post<CreatePayPalOrderResponse>(`${this.apiUrl}/paypal/orders`, { packId });
  }

  capturePayPalOrder(orderId: string, packId: string): Observable<CapturePayPalOrderResponse> {
    return this.http.post<CapturePayPalOrderResponse>(`${this.apiUrl}/paypal/capture`, {
      orderId,
      packId
    });
  }
}
