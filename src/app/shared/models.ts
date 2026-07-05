/**
 * =====================================================================
 * AgroRating Dashboard — Contrato de Dados (models.ts)
 * =====================================================================
 * Este arquivo define as interfaces/types que a aplicação DEVE utilizar.
 * Ele reflete exatamente a estrutura do `db.json` fornecido.
 *
 * Você pode reorganizar em múltiplos arquivos (ex.: por feature),
 * mas os contratos não devem ser alterados — apenas estendidos se
 * necessário para tipos internos da sua aplicação.
 * =====================================================================
 */

// ---------------------------------------------------------------------
// Enums / union types de domínio
// ---------------------------------------------------------------------

export type StatusOperacao = 'em_analise' | 'aprovada' | 'reprovada';

export type Cultura =
  | 'soja'
  | 'milho'
  | 'algodao'
  | 'cana_de_acucar'
  | 'cafe'
  | 'trigo';

/** Rótulos para exibição na UI (use como preferir: pipe, map, etc.) */
export const CULTURA_LABELS: Record<Cultura, string> = {
  soja: 'Soja',
  milho: 'Milho',
  algodao: 'Algodão',
  cana_de_acucar: 'Cana-de-açúcar',
  cafe: 'Café',
  trigo: 'Trigo',
};

export const STATUS_LABELS: Record<StatusOperacao, string> = {
  em_analise: 'Em análise',
  aprovada: 'Aprovada',
  reprovada: 'Reprovada',
};

// ---------------------------------------------------------------------
// Entidades
// ---------------------------------------------------------------------

export interface Produtor {
  nome: string;
  /** CPF sem formatação: 11 dígitos numéricos em string (ex.: "39053344705") */
  cpf: string;
  municipio: string;
  /** Sigla da UF (ex.: "MT") */
  uf: string;
}

export interface EventoHistorico {
  status: StatusOperacao;
  /** ISO 8601 com offset (ex.: "2026-05-14T09:32:00-03:00") */
  data: string;
  /** Login do analista ou "sistema" */
  responsavel: string;
  observacao: string;
}

export interface Operacao {
  id: number;
  /** Código de negócio no formato "OP-2026-0001" */
  codigo: string;
  produtor: Produtor;
  cultura: Cultura;
  areaHectares: number;
  /** Valor em BRL. Regra de negócio: 10.000 <= valor <= 50.000.000 */
  valorSolicitado: number;
  /** Inteiro de 0 a 1000 */
  scoreRisco: number;
  status: StatusOperacao;
  /** Ex.: "2025/2026" */
  safra: string;
  criadaEm: string;
  atualizadaEm: string;
  /** Ordenado do evento mais antigo para o mais recente */
  historico: EventoHistorico[];
}

// ---------------------------------------------------------------------
// Payloads de escrita
// ---------------------------------------------------------------------

/**
 * Payload do formulário de nova operação (POST /operacoes).
 * id, codigo, scoreRisco, status, datas e historico são
 * responsabilidade do "backend" (mock): a UI não os envia.
 */
export interface NovaOperacaoPayload {
  produtor: Produtor;
  cultura: Cultura;
  areaHectares: number;
  valorSolicitado: number;
  safra: string;
}

/** Payload de aprovação/reprovação (PATCH /operacoes/:id) */
export interface DecisaoOperacaoPayload {
  status: Exclude<StatusOperacao, 'em_analise'>;
  observacao: string;
}

// ---------------------------------------------------------------------
// Listagem: filtros, ordenação e paginação
// ---------------------------------------------------------------------

export type CampoOrdenacao = 'valorSolicitado' | 'scoreRisco';
export type DirecaoOrdenacao = 'asc' | 'desc';

/**
 * Estado dos filtros da listagem.
 * DEVE ser refletido/hidratado a partir dos query params da URL.
 * Todos os campos são opcionais; ausência = sem filtro.
 */
export interface FiltrosOperacao {
  /** Busca por nome do produtor (case/acento-insensitive, com debounce) */
  busca?: string;
  status?: StatusOperacao;
  /** Faixa de score (0–1000) */
  scoreMin?: number;
  scoreMax?: number;
  ordenarPor?: CampoOrdenacao;
  direcao?: DirecaoOrdenacao;
  /** Página atual (1-based) */
  pagina?: number;
  /** Itens por página. Default sugerido: 10 */
  tamanhoPagina?: number;
}

/**
 * Envelope de resposta paginada.
 * Obs.: json-server retorna o total no header `X-Total-Count` quando se
 * usa `_page`/`_limit` — seu service deve montar este envelope a partir
 * da resposta HTTP. Se usar outro mock, mantenha este contrato na
 * fronteira do service.
 */
export interface RespostaPaginada<T> {
  itens: T[];
  total: number;
  pagina: number;
  tamanhoPagina: number;
}

// ---------------------------------------------------------------------
// Autenticação (simulada)
// ---------------------------------------------------------------------

export interface CredenciaisLogin {
  /** E-mail válido */
  email: string;
  /** Mínimo 6 caracteres */
  senha: string;
}

export interface SessaoAutenticada {
  /** Token mock (string opaca). Enviar como "Authorization: Bearer <token>" */
  token: string;
  usuario: {
    nome: string;
    email: string;
  };
  /** Epoch em ms do vencimento do token */
  expiraEm: number;
}

// ---------------------------------------------------------------------
// Erros HTTP
// ---------------------------------------------------------------------

/** Formato de erro que o interceptor deve normalizar para a UI */
export interface ErroApi {
  status: number;
  mensagem: string;
  /** Erros de validação por campo, quando aplicável */
  campos?: Record<string, string>;
}
