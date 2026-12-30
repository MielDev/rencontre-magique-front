import { Injectable } from '@angular/core';
import { environment } from '../environments/environment';

export type ChatRealtimeStatus = 'connecting' | 'online' | 'fallback';

export interface RealtimeMessageEvent {
  clientId: number;
  conversationId: number;
  message: any;
}

export interface RealtimeTypingEvent {
  clientId: number;
  conversationId: number;
  profilFictifId?: number | null;
  senderType: string;
  senderId?: number | null;
  isTyping: boolean;
  timestamp?: string;
}

@Injectable({
  providedIn: 'root'
})
export class ChatRealtimeService {
  connect(
    onMessage: (event: RealtimeMessageEvent) => void,
    onStatus: (status: ChatRealtimeStatus) => void,
    onTyping?: (event: RealtimeTypingEvent) => void
  ): () => void {
    if (typeof window === 'undefined') {
      onStatus('fallback');
      return () => undefined;
    }

    const token = localStorage.getItem('token') || sessionStorage.getItem('token');
    if (!token) {
      onStatus('fallback');
      return () => undefined;
    }

    let stopped = false;
    let controller = new AbortController();

    const connectStream = async () => {
      while (!stopped) {
        try {
          onStatus('connecting');
          controller = new AbortController();

          const response = await fetch(`${environment.apiBase}/chat/events`, {
            headers: {
              Authorization: `Bearer ${token}`
            },
            signal: controller.signal
          });

          if (!response.ok || !response.body) {
            throw new Error(`Chat stream failed with status ${response.status}`);
          }

          onStatus('online');
          await this.readStream(response.body, onMessage, onTyping);
        } catch (error) {
          if (stopped) {
            return;
          }

          onStatus('fallback');
          await this.waitBeforeRetry();
        }
      }
    };

    void connectStream();

    return () => {
      stopped = true;
      controller.abort();
    };
  }

  private async readStream(
    body: ReadableStream<Uint8Array>,
    onMessage: (event: RealtimeMessageEvent) => void,
    onTyping?: (event: RealtimeTypingEvent) => void
  ): Promise<void> {
    const reader = body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) {
          break;
        }

        buffer += decoder.decode(value, { stream: true });
        const chunks = buffer.split('\n\n');
        buffer = chunks.pop() || '';

        for (const chunk of chunks) {
          this.parseEventChunk(chunk, onMessage, onTyping);
        }
      }
    } finally {
      reader.releaseLock();
    }
  }

  private parseEventChunk(
    chunk: string,
    onMessage: (event: RealtimeMessageEvent) => void,
    onTyping?: (event: RealtimeTypingEvent) => void
  ): void {
    const lines = chunk.split('\n').map(line => line.trim());
    const eventName = lines.find(line => line.startsWith('event:'))?.replace('event:', '').trim();
    const dataLines = lines
      .filter(line => line.startsWith('data:'))
      .map(line => line.replace('data:', '').trim());

    if (!eventName || dataLines.length === 0) {
      return;
    }

    try {
      const payload = JSON.parse(dataLines.join('\n'));

      if (eventName === 'message:new') {
        onMessage(payload as RealtimeMessageEvent);
        return;
      }

      if (eventName === 'typing:update') {
        onTyping?.(payload as RealtimeTypingEvent);
      }
    } catch (error) {
      console.warn('Evenement temps reel ignore:', error);
    }
  }

  private waitBeforeRetry(): Promise<void> {
    return new Promise(resolve => window.setTimeout(resolve, 5000));
  }
}
