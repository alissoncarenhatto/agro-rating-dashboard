# AgroRating Dashboard

Painel Angular para análise de operações de crédito rural. A aplicação consome uma API mock em `json-server`, protege as rotas de operações com login fake e cobre listagem, filtros, detalhe, decisão e cadastro.

## Stack

- Node 22.14.0
- Angular CLI 19.2.8
- Angular 19 com standalone components
- TypeScript 5.7
- Tailwind CSS 4
- Karma/Jasmine para testes unitários

## Setup

```bash
npm install
npm run api
```

Em outro terminal:

```bash
npm start
```

A aplicação roda em `http://localhost:4200` e a API mock em `http://localhost:3000`.

Login: qualquer e-mail válido e senha com 6+ caracteres.

## Scripts

```bash
npm start       # Angular dev server
npm run api     # json-server com delay de 800ms
npm run build   # build de produção
npm test        # testes unitários em Chrome Headless
```

## Arquitetura

Usei `core/shared/features` para separar fronteiras:

- `core`: auth fake, guard, interceptor, tema, feedback de erro e `OperacoesApiService`.
- `shared`: contratos do desafio, validadores e componentes reutilizáveis.
- `features/auth`: login.
- `features/operacoes`: listagem, detalhe e formulário.

As rotas usam lazy loading com standalone components e `ChangeDetectionStrategy.OnPush`. O estado global pequeno ficou em services com signals (`AuthService`, `ErrorService`, `ThemeService`) porque o domínio não pede uma store pesada. Para listagem usei RxJS: query params, debounce, cancelamento com `switchMap`, tratamento de erro no stream e resposta paginada vinda do header `X-Total-Count`.

O service adapta o contrato do `json-server` para `RespostaPaginada<Operacao>`, mantendo a API isolada da UI. A decisão de aprovar/reprovar usa atualização otimista no detalhe e rollback em caso de erro.

## Funcionalidades

- `/login`: autenticação simulada.
- `/operacoes`: tabela paginada, filtros combináveis, busca com debounce, ordenação e query params.
- `/operacoes/:id`: dados completos, score visual, timeline e botões de aprovação/reprovação quando aplicável.
- `/operacoes/nova`: reactive form tipado, CPF com algoritmo oficial, verificação assíncrona de duplicidade, máscara de moeda, validações de valor/área/cultura e feedback de erro por campo.
- Modal próprio de confirmação com foco inicial, Escape para fechar e contenção básica de foco.
- Interceptor HTTP com token bearer e normalização de erro.
- Dark mode com CSS custom properties e preferência persistida em `localStorage`.
- UI própria com Tailwind CSS e ícones `lucide-angular`.

## Testes

Cobertura significativa nos pontos pedidos:

- `cpf.validator.spec.ts`: CPF válido, dígito inválido e repetição.
- `operacoes-api.service.spec.ts`: envelope paginado e decisão com histórico.
- `login.component.spec.ts`: interação de formulário e criação de sessão.
- `operacoes-list.component.spec.ts`: filtros convertidos para chamada da API, ordenação e fallback de erro.
- `operacao-detail.component.spec.ts`: carregamento por rota, atualização otimista e rollback.
- `operacao-form.component.spec.ts`: máscara e parsing do valor solicitado.

Resultado local:

```bash
TOTAL: 14 SUCCESS
```

## Trade-offs

- Mantive UI própria com Tailwind em vez de Angular Material para reduzir dependência visual e mostrar a estrutura do app.
- A busca por nome usa `q` do `json-server`; em uma API real eu preferiria endpoint dedicado com busca normalizada no backend.
- A máscara de moeda foi mantida local ao formulário para não aumentar o escopo do desafio. Em produção eu extrairia para uma diretiva testada com cenários de cursor, colagem e locale.
- O login fake usa `localStorage`, aceitável para mock. Uma aplicação real precisaria lidar com refresh token, expiração no backend e armazenamento mais rigoroso.
- A tabela compartilhada cobre o necessário para o desafio; em produto real eu evoluiria para ordenação com indicação visual, colunas configuráveis e estados de skeleton.
