import { Routes } from '@angular/router';
import { authGuard } from './core/auth.guard';

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () =>
      import('./features/auth/pages/login/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'operacoes',
    canActivate: [authGuard],
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./features/operacoes/pages/operacoes-list/operacoes-list.component').then(
            (m) => m.OperacoesListComponent,
          ),
      },
      {
        path: 'nova',
        data: { backLink: { label: 'Voltar', commands: ['/operacoes'] } },
        loadComponent: () =>
          import('./features/operacoes/pages/operacao-form/operacao-form.component').then(
            (m) => m.OperacaoFormComponent,
          ),
      },
      {
        path: ':id',
        data: { backLink: { label: 'Voltar', commands: ['/operacoes'] } },
        loadComponent: () =>
          import('./features/operacoes/pages/operacao-detail/operacao-detail.component').then(
            (m) => m.OperacaoDetailComponent,
          ),
      },
    ],
  },
  { path: '', pathMatch: 'full', redirectTo: 'operacoes' },
  { path: '**', redirectTo: 'operacoes' },
];
