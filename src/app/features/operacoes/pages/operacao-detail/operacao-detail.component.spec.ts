import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { of, throwError } from 'rxjs';
import { ErrorService } from '../../../../core/error.service';
import { OperacoesApiService } from '../../../../core/operacoes-api.service';
import { Operacao } from '../../../../shared/models';
import { OperacaoDetailComponent } from './operacao-detail.component';

const baseOperacao: Operacao = {
  id: 1,
  codigo: 'OP-2026-0001',
  produtor: { nome: 'Ana Silva', cpf: '83863794052', municipio: 'Sorriso', uf: 'MT' },
  cultura: 'soja',
  areaHectares: 120,
  valorSolicitado: 150000,
  scoreRisco: 720,
  status: 'em_analise',
  safra: '2026/2027',
  criadaEm: '2026-01-01T10:00:00-03:00',
  atualizadaEm: '2026-01-01T10:00:00-03:00',
  historico: [{ status: 'em_analise', data: '2026-01-01T10:00:00-03:00', responsavel: 'sistema', observacao: 'Criada' }],
};

describe('OperacaoDetailComponent', () => {
  let fixture: ComponentFixture<OperacaoDetailComponent>;
  let component: OperacaoDetailComponent;
  let api: jasmine.SpyObj<OperacoesApiService>;
  let errors: jasmine.SpyObj<ErrorService>;

  beforeEach(async () => {
    api = jasmine.createSpyObj<OperacoesApiService>('OperacoesApiService', ['buscarPorId', 'decidir']);
    errors = jasmine.createSpyObj<ErrorService>('ErrorService', ['show']);
    api.buscarPorId.and.returnValue(of(structuredClone(baseOperacao)));

    await TestBed.configureTestingModule({
      imports: [OperacaoDetailComponent],
      providers: [
        {
          provide: ActivatedRoute,
          useValue: { paramMap: of(convertToParamMap({ id: '1' })) },
        },
        { provide: OperacoesApiService, useValue: api },
        { provide: ErrorService, useValue: errors },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(OperacaoDetailComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('loads the operation from the route id', () => {
    expect(api.buscarPorId).toHaveBeenCalledWith(1);
    expect(component.operacao()?.codigo).toBe('OP-2026-0001');
  });

  it('applies an optimistic decision and keeps the API response', () => {
    const atualizada: Operacao = {
      ...baseOperacao,
      status: 'aprovada',
      historico: [
        ...baseOperacao.historico,
        { status: 'aprovada', data: '2026-01-02T10:00:00-03:00', responsavel: 'ana', observacao: 'Aprovada' },
      ],
    };
    api.decidir.and.returnValue(of(atualizada));

    component.abrirConfirmacao('aprovada');
    component.confirmarDecisao(baseOperacao);

    expect(api.decidir).toHaveBeenCalledWith(baseOperacao, jasmine.objectContaining({ status: 'aprovada' }));
    expect(component.operacao()?.status).toBe('aprovada');
    expect(component.operacao()?.historico.at(-1)?.responsavel).toBe('ana');
  });

  it('rolls back the optimistic decision when the API fails', () => {
    api.decidir.and.returnValue(throwError(() => new Error('Falha')));

    component.abrirConfirmacao('reprovada');
    component.confirmarDecisao(baseOperacao);

    expect(component.operacao()?.status).toBe('em_analise');
    expect(component.operacao()?.historico.length).toBe(1);
    expect(errors.show).toHaveBeenCalled();
  });
});
