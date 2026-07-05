import { CurrencyPipe, DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { catchError, of, switchMap, tap } from 'rxjs';
import { ErrorService } from '../../../../core/error.service';
import { OperacoesApiService } from '../../../../core/operacoes-api.service';
import { ConfirmDialogComponent } from '../../../../shared/components/confirm-dialog/confirm-dialog.component';
import { Operacao, STATUS_LABELS } from '../../../../shared/models';

@Component({
  selector: 'app-operacao-detail',
  imports: [CurrencyPipe, DatePipe, ConfirmDialogComponent],
  templateUrl: './operacao-detail.component.html',
  styleUrl: './operacao-detail.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OperacaoDetailComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(OperacoesApiService);
  private readonly errors = inject(ErrorService);
  private readonly destroyRef = inject(DestroyRef);
  readonly statusLabels = STATUS_LABELS;
  readonly operacao = signal<Operacao | null>(null);
  readonly decisaoPendente = signal<'aprovada' | 'reprovada' | null>(null);

  constructor() {
    this.route.paramMap
      .pipe(
        switchMap((params) => this.api.buscarPorId(Number(params.get('id')))),
        tap((operacao) => this.operacao.set(operacao)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe();
  }

  abrirConfirmacao(status: 'aprovada' | 'reprovada'): void {
    this.decisaoPendente.set(status);
  }

  cancelarConfirmacao(): void {
    this.decisaoPendente.set(null);
  }

  confirmarDecisao(operacao: Operacao): void {
    const status = this.decisaoPendente();
    if (!status) return;
    this.decisaoPendente.set(null);

    const anterior = operacao;
    const observacao = status === 'aprovada'
      ? 'Operacao aprovada apos analise do score e garantias.'
      : 'Operacao reprovada apos analise de risco.';
    const otimista: Operacao = {
      ...operacao,
      status,
      atualizadaEm: new Date().toISOString(),
      historico: [...operacao.historico, { status, data: new Date().toISOString(), responsavel: 'voce', observacao }],
    };
    this.operacao.set(otimista);

    this.api.decidir(operacao, { status, observacao })
      .pipe(
        tap((atualizada) => this.operacao.set(atualizada)),
        catchError(() => {
          this.operacao.set(anterior);
          this.errors.show('Nao foi possivel atualizar a operacao. Alteracao revertida.');
          return of(null);
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe();
  }
}
