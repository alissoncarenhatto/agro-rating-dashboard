import { AbstractControl, AsyncValidatorFn, ValidationErrors, ValidatorFn } from '@angular/forms';
import { map, of, timer, switchMap } from 'rxjs';
import { OperacoesApiService } from '../core/operacoes-api.service';

export function onlyDigits(value: unknown): string {
  return String(value ?? '').replace(/\D/g, '');
}

export const cpfValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const cpf = onlyDigits(control.value);
  if (!cpf) return null;
  if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return { cpf: true };

  const calcDigit = (base: string, factor: number) => {
    const total = base
      .split('')
      .reduce((sum, digit) => sum + Number(digit) * factor--, 0);
    const mod = (total * 10) % 11;
    return mod === 10 ? 0 : mod;
  };

  const digit1 = calcDigit(cpf.slice(0, 9), 10);
  const digit2 = calcDigit(cpf.slice(0, 10), 11);
  return digit1 === Number(cpf[9]) && digit2 === Number(cpf[10]) ? null : { cpf: true };
};

export function cpfDuplicadoValidator(api: OperacoesApiService): AsyncValidatorFn {
  return (control: AbstractControl) => {
    const cpf = onlyDigits(control.value);
    if (!cpf || cpf.length !== 11 || cpfValidator(control)) return of(null);

    return timer(350).pipe(
      switchMap(() => api.existeCpf(cpf)),
      map((existe) => (existe ? { cpfDuplicado: true } : null)),
    );
  };
}
