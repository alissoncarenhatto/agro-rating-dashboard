import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { CredenciaisLogin, SessaoAutenticada } from '../shared/models';

const STORAGE_KEY = 'agro-rating-session';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly router = inject(Router);
  readonly sessao = signal<SessaoAutenticada | null>(this.loadSession());
  readonly isAuthenticated = computed(() => {
    const sessao = this.sessao();
    return !!sessao && sessao.expiraEm > Date.now();
  });

  login(credenciais: CredenciaisLogin): SessaoAutenticada {
    const sessao: SessaoAutenticada = {
      token: crypto.randomUUID(),
      usuario: {
        nome: credenciais.email.split('@')[0],
        email: credenciais.email,
      },
      expiraEm: Date.now() + 1000 * 60 * 60 * 4,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sessao));
    this.sessao.set(sessao);
    return sessao;
  }

  logout(): void {
    localStorage.removeItem(STORAGE_KEY);
    this.sessao.set(null);
    this.router.navigateByUrl('/login');
  }

  private loadSession(): SessaoAutenticada | null {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    try {
      const sessao = JSON.parse(raw) as SessaoAutenticada;
      return sessao.expiraEm > Date.now() ? sessao : null;
    } catch {
      return null;
    }
  }
}
