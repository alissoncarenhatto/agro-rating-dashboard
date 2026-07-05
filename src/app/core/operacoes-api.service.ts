import { HttpClient, HttpParams, HttpResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import {
  DecisaoOperacaoPayload,
  FiltrosOperacao,
  NovaOperacaoPayload,
  Operacao,
  RespostaPaginada,
} from '../shared/models';
import { AuthService } from './auth.service';

const API_URL = 'http://localhost:3000';
const DEFAULT_PAGE_SIZE = 10;

@Injectable({ providedIn: 'root' })
export class OperacoesApiService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);

  listar(filtros: FiltrosOperacao): Observable<RespostaPaginada<Operacao>> {
    const pagina = filtros.pagina ?? 1;
    const tamanhoPagina = filtros.tamanhoPagina ?? DEFAULT_PAGE_SIZE;
    let params = new HttpParams()
      .set('_page', pagina)
      .set('_limit', tamanhoPagina);

    if (filtros.status) params = params.set('status', filtros.status);
    if (filtros.busca) params = params.set('q', filtros.busca);
    if (filtros.scoreMin != null) params = params.set('scoreRisco_gte', filtros.scoreMin);
    if (filtros.scoreMax != null) params = params.set('scoreRisco_lte', filtros.scoreMax);
    if (filtros.ordenarPor) params = params.set('_sort', filtros.ordenarPor);
    if (filtros.direcao) params = params.set('_order', filtros.direcao);

    return this.http
      .get<Operacao[]>(`${API_URL}/operacoes`, { params, observe: 'response' })
      .pipe(map((response) => this.toEnvelope(response, pagina, tamanhoPagina)));
  }

  buscarPorId(id: number): Observable<Operacao> {
    return this.http.get<Operacao>(`${API_URL}/operacoes/${id}`);
  }

  existeCpf(cpf: string): Observable<boolean> {
    const params = new HttpParams().set('produtor.cpf', cpf);
    return this.http
      .get<Operacao[]>(`${API_URL}/operacoes`, { params })
      .pipe(map((operacoes) => operacoes.length > 0));
  }

  criar(payload: NovaOperacaoPayload): Observable<Operacao> {
    const now = new Date().toISOString();
    const scoreRisco = Math.floor(Math.random() * 1001);
    const codigo = `OP-${new Date().getFullYear()}-${Math.floor(Math.random() * 9000 + 1000)}`;
    const operacao: Omit<Operacao, 'id'> = {
      ...payload,
      codigo,
      scoreRisco,
      status: 'em_analise',
      criadaEm: now,
      atualizadaEm: now,
      historico: [
        {
          status: 'em_analise',
          data: now,
          responsavel: 'sistema',
          observacao: 'Operacao recebida e enviada para analise de risco.',
        },
      ],
    };
    return this.http.post<Operacao>(`${API_URL}/operacoes`, operacao);
  }

  decidir(operacao: Operacao, payload: DecisaoOperacaoPayload): Observable<Operacao> {
    if (operacao.status !== 'em_analise') {
      throw new Error('Somente operacoes em analise podem ser decididas.');
    }

    const now = new Date().toISOString();
    const responsavel = this.auth.sessao()?.usuario.email.split('@')[0] ?? 'analista';
    const atualizado: Pick<Operacao, 'status' | 'historico' | 'atualizadaEm'> = {
      status: payload.status,
      atualizadaEm: now,
      historico: [
        ...operacao.historico,
        {
          status: payload.status,
          data: now,
          responsavel,
          observacao: payload.observacao,
        },
      ],
    };

    return this.http.patch<Operacao>(`${API_URL}/operacoes/${operacao.id}`, atualizado);
  }

  private toEnvelope(
    response: HttpResponse<Operacao[]>,
    pagina: number,
    tamanhoPagina: number,
  ): RespostaPaginada<Operacao> {
    const itens = response.body ?? [];
    const total = Number(response.headers.get('X-Total-Count') ?? itens.length);
    return { itens, total, pagina, tamanhoPagina };
  }
}
