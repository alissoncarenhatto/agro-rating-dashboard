import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class ErrorService {
  readonly mensagem = signal<string | null>(null);
  private timer?: number;

  show(mensagem: string): void {
    this.mensagem.set(mensagem);
    window.clearTimeout(this.timer);
    this.timer = window.setTimeout(() => this.mensagem.set(null), 5000);
  }
}
