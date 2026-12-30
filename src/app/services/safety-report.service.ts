import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../environments/environment';

export interface SafetyReportPayload {
  reportedProfileId?: number | null;
  conversationId?: number | null;
  reason: string;
  details: string;
}

@Injectable({
  providedIn: 'root'
})
export class SafetyReportService {
  private apiUrl = `${environment.apiBase}/safety-reports`;

  constructor(private http: HttpClient) {}

  createReport(payload: SafetyReportPayload): Observable<any> {
    return this.http.post(this.apiUrl, payload);
  }

  getMyReports(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/me`);
  }
}
