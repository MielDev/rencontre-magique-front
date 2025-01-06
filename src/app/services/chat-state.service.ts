
// chat-state.service.ts
import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class ChatStateService {
  private profilFictifIdSubject = new BehaviorSubject<number | null>(null);
  private conversationIdSubject = new BehaviorSubject<number | null>(null);

  setIds(profilFictifId: number, conversationId: number) {
    this.profilFictifIdSubject.next(profilFictifId);
    this.conversationIdSubject.next(conversationId);
  }

  getProfilFictifId() {
    return this.profilFictifIdSubject.asObservable();
  }

  getConversationId() {
    return this.conversationIdSubject.asObservable();
  }

  clearIds() {
    this.profilFictifIdSubject.next(null);
    this.conversationIdSubject.next(null);
  }
}