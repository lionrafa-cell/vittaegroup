/**
 * Persistência da carteira.
 *
 * A interface é o contrato que o serviço enxerga; a implementação em memória é
 * suficiente para piloto e testes. A troca por PostgreSQL (CAP-11) deve
 * acontecer aqui, sem tocar em domínio ou HTTP.
 *
 * Toda leitura é escopada por clínica: o `clinicaId` é parâmetro obrigatório,
 * não filtro opcional, para que vazamento entre clínicas seja erro de compilação.
 */

import type { IsoDate } from '../domain/dates.ts';
import type { Cents } from '../domain/money.ts';
import type { Canal } from '../domain/collection.ts';
import type { Receivable } from '../domain/receivable.ts';
import type { PlanoParcelamento } from '../domain/installment.ts';

export interface Clinica {
  id: string;
  nome: string;
  documento: string;
  /** Percentual retido pela Capital sobre o valor recuperado. */
  takeRate: number;
  criadaEm: IsoDate;
}

export interface Paciente {
  id: string;
  clinicaId: string;
  nome: string;
  telefone?: string;
  email?: string;
  /** Autorização para contato ativo. Sem ela, só canais não-eletivos rodam. */
  consentimentoContato: boolean;
}

export interface Pagamento {
  id: string;
  clinicaId: string;
  receivableId: string;
  valor: Cents;
  pagoEm: IsoDate;
  meio: 'pix' | 'boleto' | 'cartao' | 'dinheiro' | 'transferencia';
}

export interface Acordo {
  id: string;
  clinicaId: string;
  /** Título vencido que originou a renegociação. */
  receivableOrigemId: string;
  plano: PlanoParcelamento;
  /** Títulos-parcela gerados pelo acordo. */
  parcelaIds: string[];
  fechadoEm: IsoDate;
}

export interface EventoCobranca {
  id: string;
  clinicaId: string;
  receivableId: string;
  etapaId: string;
  canal: Canal;
  resultado: 'enviado' | 'falhou' | 'respondeu' | 'sem_resposta' | 'acordo';
  ocorridoEm: IsoDate;
  observacao?: string;
}

export interface Repository {
  salvarClinica(clinica: Clinica): void;
  buscarClinica(id: string): Clinica | undefined;
  listarClinicas(): Clinica[];

  salvarPaciente(paciente: Paciente): void;
  buscarPaciente(clinicaId: string, id: string): Paciente | undefined;
  listarPacientes(clinicaId: string): Paciente[];

  salvarReceivable(titulo: Receivable): void;
  buscarReceivable(clinicaId: string, id: string): Receivable | undefined;
  listarReceivables(clinicaId: string): Receivable[];

  salvarPagamento(pagamento: Pagamento): void;
  listarPagamentos(clinicaId: string): Pagamento[];

  salvarAcordo(acordo: Acordo): void;
  listarAcordos(clinicaId: string): Acordo[];

  salvarEvento(evento: EventoCobranca): void;
  listarEventos(clinicaId: string, receivableId?: string): EventoCobranca[];
}

/** Índice por clínica sobre uma coleção de entidades escopadas. */
class ColecaoEscopada<T extends { id: string; clinicaId: string }> {
  readonly #porId = new Map<string, T>();
  readonly #porClinica = new Map<string, Set<string>>();

  salvar(item: T): void {
    this.#porId.set(this.#chave(item.clinicaId, item.id), { ...item });
    const indice = this.#porClinica.get(item.clinicaId) ?? new Set<string>();
    indice.add(item.id);
    this.#porClinica.set(item.clinicaId, indice);
  }

  buscar(clinicaId: string, id: string): T | undefined {
    const item = this.#porId.get(this.#chave(clinicaId, id));
    return item === undefined ? undefined : { ...item };
  }

  listar(clinicaId: string): T[] {
    const ids = this.#porClinica.get(clinicaId);
    if (ids === undefined) return [];
    const itens: T[] = [];
    for (const id of ids) {
      const item = this.#porId.get(this.#chave(clinicaId, id));
      if (item !== undefined) itens.push({ ...item });
    }
    return itens;
  }

  #chave(clinicaId: string, id: string): string {
    return `${clinicaId}::${id}`;
  }
}

export class InMemoryRepository implements Repository {
  readonly #clinicas = new Map<string, Clinica>();
  readonly #pacientes = new ColecaoEscopada<Paciente>();
  readonly #receivables = new ColecaoEscopada<Receivable>();
  readonly #pagamentos = new ColecaoEscopada<Pagamento>();
  readonly #acordos = new ColecaoEscopada<Acordo>();
  readonly #eventos = new ColecaoEscopada<EventoCobranca>();

  salvarClinica(clinica: Clinica): void {
    this.#clinicas.set(clinica.id, { ...clinica });
  }

  buscarClinica(id: string): Clinica | undefined {
    const clinica = this.#clinicas.get(id);
    return clinica === undefined ? undefined : { ...clinica };
  }

  listarClinicas(): Clinica[] {
    return [...this.#clinicas.values()].map((clinica) => ({ ...clinica }));
  }

  salvarPaciente(paciente: Paciente): void {
    this.#pacientes.salvar(paciente);
  }

  buscarPaciente(clinicaId: string, id: string): Paciente | undefined {
    return this.#pacientes.buscar(clinicaId, id);
  }

  listarPacientes(clinicaId: string): Paciente[] {
    return this.#pacientes.listar(clinicaId);
  }

  salvarReceivable(titulo: Receivable): void {
    this.#receivables.salvar(titulo);
  }

  buscarReceivable(clinicaId: string, id: string): Receivable | undefined {
    return this.#receivables.buscar(clinicaId, id);
  }

  listarReceivables(clinicaId: string): Receivable[] {
    return this.#receivables.listar(clinicaId);
  }

  salvarPagamento(pagamento: Pagamento): void {
    this.#pagamentos.salvar(pagamento);
  }

  listarPagamentos(clinicaId: string): Pagamento[] {
    return this.#pagamentos.listar(clinicaId);
  }

  salvarAcordo(acordo: Acordo): void {
    this.#acordos.salvar(acordo);
  }

  listarAcordos(clinicaId: string): Acordo[] {
    return this.#acordos.listar(clinicaId);
  }

  salvarEvento(evento: EventoCobranca): void {
    this.#eventos.salvar(evento);
  }

  listarEventos(clinicaId: string, receivableId?: string): EventoCobranca[] {
    const eventos = this.#eventos.listar(clinicaId);
    return receivableId === undefined
      ? eventos
      : eventos.filter((evento) => evento.receivableId === receivableId);
  }
}
