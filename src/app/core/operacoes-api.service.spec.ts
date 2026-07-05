import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Operacao } from '../shared/models';
import { AuthService } from './auth.service';
import { OperacoesApiService } from './operacoes-api.service';

const operacao: Operacao = {
  id: 1,
  codigo: 'OP-2026-0001',
  produtor: { nome: 'Jose Silva', cpf: '83863794052', municipio: 'Sorriso', uf: 'MT' },
  cultura: 'soja',
  areaHectares: 100,
  valorSolicitado: 100000,
  scoreRisco: 700,
  status: 'em_analise',
  safra: '2026/2027',
  criadaEm: '2026-01-01T10:00:00-03:00',
  atualizadaEm: '2026-01-01T10:00:00-03:00',
  historico: [{ status: 'em_analise', data: '2026-01-01T10:00:00-03:00', responsavel: 'sistema', observacao: 'Criada' }],
};

describe('OperacoesApiService', () => {
  let service: OperacoesApiService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    service = TestBed.inject(OperacoesApiService);
    http = TestBed.inject(HttpTestingController);
    TestBed.inject(AuthService).login({ email: 'ana@example.com', senha: '123456' });
  });

  afterEach(() => {
    http.verify();
    localStorage.clear();
  });

  it('adapts json-server pagination headers to RespostaPaginada', () => {
    service.listar({ pagina: 2, tamanhoPagina: 10, status: 'em_analise' }).subscribe((resposta) => {
      expect(resposta).toEqual({ itens: [operacao], total: 50, pagina: 2, tamanhoPagina: 10 });
    });

    const req = http.expectOne((request) =>
      request.url === 'http://localhost:3000/operacoes' &&
      request.params.get('_page') === '2' &&
      request.params.get('status') === 'em_analise',
    );
    req.flush([operacao], { headers: { 'X-Total-Count': '50' } });
  });

  it('sends status decision with a new timeline event', () => {
    service.decidir(operacao, { status: 'aprovada', observacao: 'Aprovada em teste' }).subscribe();

    const req = http.expectOne('http://localhost:3000/operacoes/1');
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body.status).toBe('aprovada');
    expect(req.request.body.historico.length).toBe(2);
    expect(req.request.body.historico[1].responsavel).toBe('ana');
    req.flush({ ...operacao, ...req.request.body });
  });
});
