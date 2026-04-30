
// card-payment.service.ts
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class CardPaymentService {
  constructor(private http: HttpClient) { }

  handlePaymentComplete(packDetails: any): Observable<any> {
    return this.http.post(`${environment.apiBase}/payments/complete`, {
      packDetails,
      timestamp: new Date().toISOString()
    });
  }
}
