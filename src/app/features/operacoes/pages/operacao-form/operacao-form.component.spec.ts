import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { OperacaoFormComponent } from './operacao-form.component';

describe('OperacaoFormComponent', () => {
  let fixture: ComponentFixture<OperacaoFormComponent>;
  let component: OperacaoFormComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [OperacaoFormComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(OperacaoFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('formats requested amount as BRL while preserving the numeric value in reais', () => {
    const input = document.createElement('input');
    input.value = '10000';

    component.maskCurrency({ target: input } as unknown as Event);

    expect(component.form.controls.valorSolicitado.value).toContain('10.000,00');
    expect(component.parseCurrency()).toBe(10000);
    expect(component.form.controls.valorSolicitado.valid).toBeTrue();
  });
});
