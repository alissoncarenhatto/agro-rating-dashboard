# API Mock — Instruções (anexo do desafio)

Este pacote acompanha o desafio e contém:

- `db.json` — 50 operações de crédito com dados realistas (todos os CPFs são **válidos** pelo algoritmo oficial e únicos)
- `models.ts` — contrato de dados que sua aplicação deve utilizar

## Subindo a API com json-server

```bash
npm i -g json-server
json-server --watch db.json --port 3000 --delay 800
```

O `--delay 800` simula latência de rede — sua UI deve lidar bem com estados de loading.

## Endpoints disponíveis

| Método | Rota | Uso |
|---|---|---|
| GET | `/operacoes?_page=1&_limit=10` | Listagem paginada (total vem no header `X-Total-Count`) |
| GET | `/operacoes/:id` | Detalhe |
| GET | `/operacoes?produtor.cpf=39053344705` | Verificação de CPF duplicado (validação assíncrona) |
| POST | `/operacoes` | Criar operação |
| PATCH | `/operacoes/:id` | Aprovar/reprovar (atualizar `status`, `historico` e `atualizadaEm`) |

Filtros/ordenação do json-server que podem ajudar: `q=` (full-text), `_sort=scoreRisco&_order=desc`, `scoreRisco_gte=`, `scoreRisco_lte=`, `status=`.

Você pode filtrar/ordenar no "servidor" (query params do json-server) ou no cliente — justifique a escolha no README do seu projeto.

## Autenticação

O json-server não possui auth. O login é **simulado no front**: qualquer e-mail válido + senha com 6+ caracteres retorna uma `SessaoAutenticada` mock (gere o token como preferir). O interceptor deve anexar `Authorization: Bearer <token>` em todas as chamadas e tratar 401 redirecionando para `/login`. Para testar o fluxo de 401, simule a expiração do token (campo `expiraEm`).

## Alternativa: MSW

Se preferir usar Mock Service Worker em vez do json-server, importe o `db.json` como seed dos seus handlers e mantenha os mesmos contratos de `models.ts` — incluindo o envelope `RespostaPaginada`.

## Regras de negócio a respeitar

1. Aprovar/reprovar só é permitido quando `status === 'em_analise'`
2. Toda mudança de status adiciona um `EventoHistorico` (responsável = usuário logado)
3. Nova operação entra com `status: 'em_analise'`, `scoreRisco` pode ser gerado aleatoriamente (0–1000) pelo seu service, e o primeiro evento do histórico é criado automaticamente
4. CPF duplicado (já existente em outra operação) deve ser bloqueado no formulário via validação assíncrona
