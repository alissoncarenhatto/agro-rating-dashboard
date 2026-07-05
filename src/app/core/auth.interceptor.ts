import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from './auth.service';
import { ErrorService } from './error.service';
import { ErroApi } from '../shared/models';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const errors = inject(ErrorService);
  const sessao = auth.sessao();

  const request = sessao
    ? req.clone({ setHeaders: { Authorization: `Bearer ${sessao.token}` } })
    : req;

  return next(request).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status === 401) {
        auth.logout();
        router.navigateByUrl('/login');
      }

      const normalizado: ErroApi = {
        status: error.status || 0,
        mensagem: error.error?.mensagem ?? error.message ?? 'Erro inesperado na API.',
        campos: error.error?.campos,
      };
      errors.show(normalizado.mensagem);
      return throwError(() => normalizado);
    }),
  );
};
