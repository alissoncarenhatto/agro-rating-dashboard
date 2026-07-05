import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { OperacoesApiService } from '../../../../core/operacoes-api.service';
import { Operacao } from '../../../../shared/models';
import { OperacoesListComponent } from './operacoes-list.component';

const operacao: Operacao = {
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

describe('OperacoesListComponent', () => {
  let fixture: ComponentFixture<OperacoesListComponent>;
  let component: OperacoesListComponent;
  let api: jasmine.SpyObj<OperacoesApiService>;
  let router: Router;

  beforeEach(async () => {
    api = jasmine.createSpyObj<OperacoesApiService>('OperacoesApiService', ['listar']);
    api.listar.and.returnValue(of({ itens: [operacao], total: 1, pagina: 2, tamanhoPagina: 10 }));

    await TestBed.configureTestingModule({
      imports: [OperacoesListComponent],
      providers: [
        provideRouter([]),
        { provide: OperacoesApiService, useValue: api },
      ],
    }).compileComponents();

    router = TestBed.inject(Router);
    spyOn(router, 'navigate').and.resolveTo(true);
    fixture = TestBed.createComponent(OperacoesListComponent);
    component = fixture.componentInstance;
  });

  it('builds API filters from the current filter form state', fakeAsync(() => {
    let total = 0;
    component.filters.patchValue({
      busca: 'ana',
      status: 'em_analise',
      scoreMin: '200',
      scoreMax: '900',
      ordenarPor: 'valorSolicitado',
      direcao: 'asc',
      pagina: 1,
    });

    component.vm$.subscribe((vm) => (total = vm.total));

    tick(300);

    expect(total).toBe(1);
    expect(api.listar).toHaveBeenCalledWith(
      jasmine.objectContaining({
        busca: 'ana',
        status: 'em_analise',
        scoreMin: 200,
        scoreMax: 900,
        ordenarPor: 'valorSolicitado',
        direcao: 'asc',
        pagina: 1,
      }),
    );
    expect(router.navigate).toHaveBeenCalledWith(
      [],
      jasmine.objectContaining({
        queryParams: jasmine.objectContaining({ busca: 'ana', scoreMin: 200, scoreMax: 900 }),
        replaceUrl: true,
      }),
    );
  }));

  it('changes sorting and resets pagination', () => {
    component.filters.patchValue({ pagina: 3 });
    component.sort('valorSolicitado');

    expect(component.filters.controls.ordenarPor.value).toBe('valorSolicitado');
    expect(component.filters.controls.direcao.value).toBe('desc');
    expect(component.filters.controls.pagina.value).toBe(1);
  });

  it('keeps the stream alive with an empty result when the API fails', fakeAsync(() => {
    api.listar.and.returnValue(throwError(() => new Error('API offline')));
    let total = 1;

    component.vm$.subscribe((vm) => (total = vm.total));
    tick(300);

    expect(total).toBe(0);
    expect(component.loading$.value).toBeFalse();
  }));
});
