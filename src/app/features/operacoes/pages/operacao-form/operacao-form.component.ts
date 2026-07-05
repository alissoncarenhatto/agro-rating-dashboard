import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { OperacoesApiService } from '../../../../core/operacoes-api.service';
import { cpfDuplicadoValidator, cpfValidator, onlyDigits } from '../../../../shared/cpf.validator';
import { CULTURA_LABELS, Cultura, NovaOperacaoPayload } from '../../../../shared/models';

const VALOR_MINIMO = 10000;
const VALOR_MAXIMO = 50000000;

function parseCurrencyValue(value: string): number {
  const normalized = value.trim();
  if (!normalized) return 0;

  const withoutCurrency = normalized.replace(/[^\d,.]/g, '');
  const lastComma = withoutCurrency.lastIndexOf(',');
  const lastDot = withoutCurrency.lastIndexOf('.');
  const decimalSeparator = lastComma > lastDot ? ',' : lastDot > lastComma ? '.' : null;

  if (!decimalSeparator) return Number(withoutCurrency.replace(/\D/g, ''));

  const integerPart = withoutCurrency.slice(0, withoutCurrency.lastIndexOf(decimalSeparator)).replace(/\D/g, '');
  const decimalPart = withoutCurrency.slice(withoutCurrency.lastIndexOf(decimalSeparator) + 1).replace(/\D/g, '').padEnd(2, '0').slice(0, 2);
  return Number(`${integerPart}.${decimalPart}`);
}

function valorSolicitadoValidator(control: AbstractControl<string>): ValidationErrors | null {
  const value = parseCurrencyValue(control.value ?? '');
  if (!value) return null;
  return value >= VALOR_MINIMO && value <= VALOR_MAXIMO ? null : { valorSolicitado: true };
}

@Component({
  selector: 'app-operacao-form',
  imports: [ReactiveFormsModule],
  templateUrl: './operacao-form.component.html',
  styleUrl: './operacao-form.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OperacaoFormComponent {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(OperacoesApiService);
  private readonly router = inject(Router);
  readonly culturas = Object.keys(CULTURA_LABELS) as Cultura[];
  readonly culturaLabels = CULTURA_LABELS;
  readonly submitting = signal(false);
  readonly apiError = signal<string | null>(null);
  private readonly currencyFormatter = new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });

  readonly form = this.fb.nonNullable.group({
    nome: ['', [Validators.required, Validators.minLength(3)]],
    cpf: ['', [Validators.required, cpfValidator], [cpfDuplicadoValidator(this.api)]],
    municipio: ['', Validators.required],
    uf: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(2)]],
    cultura: ['', Validators.required],
    areaHectares: [0, [Validators.required, Validators.min(0.01)]],
    valorSolicitado: ['', [Validators.required, valorSolicitadoValidator]],
    safra: ['2026/2027', Validators.required],
  });

  maskCpf(): void {
    const digits = onlyDigits(this.form.controls.cpf.value).slice(0, 11);
    const masked = digits
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d{1,2})$/, '$1-$2');
    this.form.controls.cpf.setValue(masked, { emitEvent: false });
  }

  parseCurrency(): number {
    return parseCurrencyValue(this.form.controls.valorSolicitado.value);
  }

  maskCurrency(event: Event): void {
    const input = event.target as HTMLInputElement;
    const decimalIndex = input.value.lastIndexOf(',');
    const integerText = decimalIndex >= 0 ? input.value.slice(0, decimalIndex) : input.value;
    const value = Number(integerText.replace(/\D/g, ''));
    const formatted = value ? this.currencyFormatter.format(value) : '';
    this.form.controls.valorSolicitado.setValue(formatted);
    queueMicrotask(() => {
      const caret = formatted.lastIndexOf(',');
      input.setSelectionRange(caret >= 0 ? caret : formatted.length, caret >= 0 ? caret : formatted.length);
    });
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const valorSolicitado = this.parseCurrency();
    if (valorSolicitado < VALOR_MINIMO || valorSolicitado > VALOR_MAXIMO) {
      this.apiError.set('Valor solicitado deve ficar entre R$ 10.000 e R$ 50.000.000.');
      return;
    }

    this.submitting.set(true);
    this.apiError.set(null);
    const value = this.form.getRawValue();
    const payload: NovaOperacaoPayload = {
      produtor: {
        nome: value.nome,
        cpf: onlyDigits(value.cpf),
        municipio: value.municipio,
        uf: value.uf.toUpperCase(),
      },
      cultura: value.cultura as Cultura,
      areaHectares: Number(value.areaHectares),
      valorSolicitado,
      safra: value.safra,
    };

    this.api.criar(payload).subscribe({
      next: (operacao) => this.router.navigate(['/operacoes', operacao.id]),
      error: () => {
        this.apiError.set('Nao foi possivel cadastrar a operacao.');
        this.submitting.set(false);
      },
    });
  }
}
