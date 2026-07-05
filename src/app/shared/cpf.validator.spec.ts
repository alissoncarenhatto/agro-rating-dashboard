import { FormControl } from '@angular/forms';
import { cpfValidator } from './cpf.validator';

describe('cpfValidator', () => {
  it('accepts a valid CPF from the seed file', () => {
    const control = new FormControl('83863794052');
    expect(cpfValidator(control)).toBeNull();
  });

  it('rejects invalid verifier digits', () => {
    const control = new FormControl('83863794053');
    expect(cpfValidator(control)).toEqual({ cpf: true });
  });

  it('rejects repeated digits', () => {
    const control = new FormControl('11111111111');
    expect(cpfValidator(control)).toEqual({ cpf: true });
  });
});
