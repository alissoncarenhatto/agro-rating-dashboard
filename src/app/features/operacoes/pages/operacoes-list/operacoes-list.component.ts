import { AsyncPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { LucideChevronLeft, LucideChevronRight, LucidePlus } from '@lucide/angular';
import { BehaviorSubject, catchError, combineLatest, debounceTime, defer, distinctUntilChanged, finalize, map, of, pairwise, shareReplay, startWith, switchMap, tap } from 'rxjs';
import { OperacoesApiService } from '../../../../core/operacoes-api.service';
import { TableColumn, TableComponent } from '../../../../shared/components/table/table.component';
import { CampoOrdenacao, FiltrosOperacao, Operacao, STATUS_LABELS, StatusOperacao } from '../../../../shared/models';

@Component({
  selector: 'app-operacoes-list',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    AsyncPipe,
    LucideChevronLeft,
    LucideChevronRight,
    LucidePlus,
    TableComponent,
  ],
  templateUrl: './operacoes-list.component.html',
  styleUrl: './operacoes-list.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OperacoesListComponent {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly api = inject(OperacoesApiService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly refresh$ = new BehaviorSubject<void>(undefined);
  readonly statusLabels = STATUS_LABELS;
  readonly statusOptions: StatusOperacao[] = ['em_analise', 'aprovada', 'reprovada'];
  readonly loading$ = new BehaviorSubject<boolean>(false);
  readonly columns: TableColumn<Operacao>[] = [
    { key: 'codigo', header: 'Código', cell: (op) => op.codigo },
    { key: 'produtor', header: 'Produtor', cell: (op) => op.produtor.nome },
    { key: 'cultura', header: 'Cultura', cell: (op) => op.cultura },
    {
      key: 'valorSolicitado',
      header: 'Valor',
      sortable: 'valorSolicitado',
      cell: (op) => this.currencyFormatter.format(op.valorSolicitado),
    },
    {
      key: 'scoreRisco',
      header: 'Score',
      sortable: 'scoreRisco',
      cell: (op) => op.scoreRisco,
      className: () => 'score',
    },
    {
      key: 'status',
      header: 'Status',
      cell: (op) => this.statusLabels[op.status],
      badge: (op) => ({ text: this.statusLabels[op.status], className: op.status }),
    },
    { key: 'criadaEm', header: 'Criada em', cell: (op) => this.formatDate(op.criadaEm) },
  ];
  readonly trackOperacao = (op: Operacao) => op.id;
  private readonly currencyFormatter = new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });

  readonly filters = this.fb.nonNullable.group({
    busca: [''],
    status: [''],
    scoreMin: ['0'],
    scoreMax: ['1000'],
    ordenarPor: ['scoreRisco'],
    direcao: ['desc'],
    pagina: [1],
    tamanhoPagina: [10],
  });

  readonly vm$ = combineLatest([
    defer(() =>
      this.filters.valueChanges.pipe(
        startWith(this.filters.getRawValue()),
        debounceTime(300),
        distinctUntilChanged((a, b) => JSON.stringify(a) === JSON.stringify(b)),
      ),
    ),
    this.refresh$,
  ]).pipe(
    map(([raw]) => this.toFiltros(raw)),
    tap((filtros) => this.syncUrl(filtros)),
    tap(() => this.loading$.next(true)),
    switchMap((filtros) =>
      this.api.listar(filtros).pipe(
        catchError(() =>
          of({
            itens: [],
            total: 0,
            pagina: filtros.pagina ?? 1,
            tamanhoPagina: filtros.tamanhoPagina ?? 10,
          }),
        ),
        finalize(() => this.loading$.next(false)),
      ),
    ),
    shareReplay({ bufferSize: 1, refCount: true }),
  );

  constructor() {
    const q = this.route.snapshot.queryParamMap;
    this.filters.patchValue({
      busca: q.get('busca') ?? '',
      status: q.get('status') ?? '',
      scoreMin: q.get('scoreMin') ?? '0',
      scoreMax: q.get('scoreMax') ?? '1000',
      ordenarPor: q.get('ordenarPor') ?? 'scoreRisco',
      direcao: q.get('direcao') ?? 'desc',
      pagina: Number(q.get('pagina') ?? 1),
    });

    this.filters.valueChanges
      .pipe(
        startWith(this.filters.getRawValue()),
        pairwise(),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(([previous, value]) => {
        const filterChanged =
          previous.busca !== value.busca ||
          previous.status !== value.status ||
          previous.scoreMin !== value.scoreMin ||
          previous.scoreMax !== value.scoreMax ||
          previous.ordenarPor !== value.ordenarPor ||
          previous.direcao !== value.direcao;

        if (filterChanged && value.pagina !== 1) {
          this.filters.patchValue({ pagina: 1 }, { emitEvent: false });
        }
      });
  }

  sort(campo: CampoOrdenacao): void {
    const atual = this.filters.getRawValue();
    const direcao = atual.ordenarPor === campo && atual.direcao === 'desc' ? 'asc' : 'desc';
    this.filters.patchValue({ ordenarPor: campo, direcao, pagina: 1 });
  }

  page(pagina: number): void {
    this.filters.patchValue({ pagina });
  }

  openOperacao(operacao: Operacao): void {
    this.router.navigate(['/operacoes', operacao.id]);
  }

  sortTable(campo: string): void {
    this.sort(campo as CampoOrdenacao);
  }

  setScoreMin(value: string): void {
    const min = Math.min(Number(value), Number(this.filters.controls.scoreMax.value));
    this.filters.patchValue({ scoreMin: String(min), pagina: 1 });
  }

  setScoreMax(value: string): void {
    const max = Math.max(Number(value), Number(this.filters.controls.scoreMin.value));
    this.filters.patchValue({ scoreMax: String(max), pagina: 1 });
  }

  scoreRangeStart(): string {
    return `${Number(this.filters.controls.scoreMin.value) / 10}%`;
  }

  scoreRangeEnd(): string {
    return `${Number(this.filters.controls.scoreMax.value) / 10}%`;
  }

  totalPages(total: number, tamanhoPagina: number): number {
    return Math.max(1, Math.ceil(total / tamanhoPagina));
  }

  private toFiltros(raw: typeof this.filters.value): FiltrosOperacao {
    return {
      busca: raw.busca?.trim() || undefined,
      status: (raw.status || undefined) as StatusOperacao | undefined,
      scoreMin: raw.scoreMin === '' ? undefined : Number(raw.scoreMin),
      scoreMax: raw.scoreMax === '' ? undefined : Number(raw.scoreMax),
      ordenarPor: raw.ordenarPor as CampoOrdenacao,
      direcao: raw.direcao as 'asc' | 'desc',
      pagina: Number(raw.pagina ?? 1),
      tamanhoPagina: Number(raw.tamanhoPagina ?? 10),
    };
  }

  private syncUrl(filtros: FiltrosOperacao): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: filtros,
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  private formatDate(value: string): string {
    return new Intl.DateTimeFormat('pt-BR').format(new Date(value));
  }
}
