/**
 * Serviços de aplicação da Vittae Capital.
 *
 * Orquestra domínio e persistência e é o único lugar que escreve estado. Relógio
 * e gerador de IDs são injetados para que todo comportamento seja determinístico
 * em teste — data e aleatoriedade nunca são lidas do ambiente aqui dentro.
 */

import { type Cents, add, assertCents } from '../domain/money.ts';
import { type IsoDate, assertIsoDate, competencia, today } from '../domain/dates.ts';
import {
  type Encargos,
  type PoliticaEncargos,
  POLITICA_PADRAO,
  type Receivable,
  ReceivableError,
  calcularEncargos,
  criarReceivable,
  encerrar,
  estaAtivo,
  registrarPagamento,
} from '../domain/receivable.ts';
import {
  InstallmentError,
  type PlanoParcelamento,
  type PoliticaParcelamento,
  POLITICA_PARCELAMENTO_PADRAO,
  montarPlano,
  simularOpcoes,
} from '../domain/installment.ts';
import {
  type AcaoAgendada,
  type EtapaRegua,
  REGUA_PADRAO,
  prioridadeCobranca,
  proximaAcao,
} from '../domain/collection.ts';
import { type ProjecaoFluxo, type OpcoesProjecao, projetarFluxo } from '../domain/cashflow.ts';
import { type IndicadoresCarteira, calcularIndicadores, receitaSobreRecuperado } from '../domain/kpi.ts';
import { ConflictError, NotFoundError, ValidationError } from './errors.ts';
import type {
  Acordo,
  Clinica,
  EventoCobranca,
  Paciente,
  Pagamento,
  Repository,
} from './repository.ts';

export interface ServiceDeps {
  repo: Repository;
  /** Relógio do sistema. Injetado para tornar o serviço determinístico. */
  clock?: () => IsoDate;
  /** Gerador de identificadores. */
  ids?: (prefixo: string) => string;
  politicaEncargos?: PoliticaEncargos;
  politicaParcelamento?: PoliticaParcelamento;
  regua?: readonly EtapaRegua[];
}

export interface ItemFila {
  titulo: Receivable;
  paciente: Paciente | undefined;
  encargos: Encargos;
  prioridade: number;
  acao: AcaoAgendada | undefined;
}

export interface Repasse {
  clinicaId: string;
  competencia: string;
  recuperado: Cents;
  taxaCapital: Cents;
  repasseClinica: Cents;
  pagamentos: number;
}

let contador = 0;

function idPadrao(prefixo: string): string {
  contador += 1;
  return `${prefixo}_${Date.now().toString(36)}${contador.toString(36).padStart(3, '0')}`;
}

export class CapitalService {
  readonly #repo: Repository;
  readonly #clock: () => IsoDate;
  readonly #ids: (prefixo: string) => string;
  readonly #politicaEncargos: PoliticaEncargos;
  readonly #politicaParcelamento: PoliticaParcelamento;
  readonly #regua: readonly EtapaRegua[];

  constructor(deps: ServiceDeps) {
    this.#repo = deps.repo;
    this.#clock = deps.clock ?? today;
    this.#ids = deps.ids ?? idPadrao;
    this.#politicaEncargos = deps.politicaEncargos ?? POLITICA_PADRAO;
    this.#politicaParcelamento = deps.politicaParcelamento ?? POLITICA_PARCELAMENTO_PADRAO;
    this.#regua = deps.regua ?? REGUA_PADRAO;
  }

  // ---------------------------------------------------------------- cadastros

  cadastrarClinica(input: { nome: string; documento: string; takeRate: number }): Clinica {
    if (input.nome.trim() === '') {
      throw new ValidationError('nome da clínica é obrigatório');
    }
    if (input.takeRate < 0 || input.takeRate > 0.5) {
      throw new ValidationError(`take rate de ${input.takeRate} fora da faixa aceita (0 a 0,5)`);
    }
    const clinica: Clinica = {
      id: this.#ids('cli'),
      nome: input.nome.trim(),
      documento: input.documento,
      takeRate: input.takeRate,
      criadaEm: this.#clock(),
    };
    this.#repo.salvarClinica(clinica);
    return clinica;
  }

  listarClinicas(): Clinica[] {
    return this.#repo.listarClinicas();
  }

  listarPacientes(clinicaId: string): Paciente[] {
    this.#exigirClinica(clinicaId);
    return this.#repo.listarPacientes(clinicaId);
  }

  cadastrarPaciente(input: {
    clinicaId: string;
    nome: string;
    telefone?: string;
    email?: string;
    consentimentoContato?: boolean;
  }): Paciente {
    this.#exigirClinica(input.clinicaId);
    if (input.nome.trim() === '') {
      throw new ValidationError('nome do paciente é obrigatório');
    }
    const paciente: Paciente = {
      id: this.#ids('pac'),
      clinicaId: input.clinicaId,
      nome: input.nome.trim(),
      consentimentoContato: input.consentimentoContato ?? true,
      ...(input.telefone === undefined ? {} : { telefone: input.telefone }),
      ...(input.email === undefined ? {} : { email: input.email }),
    };
    this.#repo.salvarPaciente(paciente);
    return paciente;
  }

  /** Registra o opt-out de contato ativo (exigência de LGPD e do CDC). */
  definirConsentimento(clinicaId: string, pacienteId: string, consentimento: boolean): Paciente {
    const paciente = this.#exigirPaciente(clinicaId, pacienteId);
    const atualizado: Paciente = { ...paciente, consentimentoContato: consentimento };
    this.#repo.salvarPaciente(atualizado);
    return atualizado;
  }

  // ----------------------------------------------------------------- carteira

  lancarTitulo(input: {
    clinicaId: string;
    pacienteId: string;
    descricao: string;
    valorOriginal: Cents;
    vencimentoEm: IsoDate;
    emitidoEm?: IsoDate;
  }): Receivable {
    this.#exigirClinica(input.clinicaId);
    this.#exigirPaciente(input.clinicaId, input.pacienteId);
    const titulo = this.#comErroDeDominio(() =>
      criarReceivable({
        id: this.#ids('tit'),
        clinicaId: input.clinicaId,
        pacienteId: input.pacienteId,
        descricao: input.descricao,
        valorOriginal: input.valorOriginal,
        emitidoEm: input.emitidoEm ?? this.#clock(),
        vencimentoEm: input.vencimentoEm,
      }),
    );
    this.#repo.salvarReceivable(titulo);
    return titulo;
  }

  listarTitulos(clinicaId: string): Receivable[] {
    this.#exigirClinica(clinicaId);
    return this.#repo.listarReceivables(clinicaId);
  }

  consultarTitulo(
    clinicaId: string,
    tituloId: string,
    referencia?: IsoDate,
  ): { titulo: Receivable; encargos: Encargos } {
    const titulo = this.#exigirTitulo(clinicaId, tituloId);
    return {
      titulo,
      encargos: calcularEncargos(titulo, referencia ?? this.#clock(), this.#politicaEncargos),
    };
  }

  registrarPagamento(input: {
    clinicaId: string;
    tituloId: string;
    valor: Cents;
    pagoEm?: IsoDate;
    meio?: Pagamento['meio'];
  }): { titulo: Receivable; pagamento: Pagamento } {
    const titulo = this.#exigirTitulo(input.clinicaId, input.tituloId);
    const pagoEm = input.pagoEm ?? this.#clock();
    assertCents(input.valor, 'valor');
    assertIsoDate(pagoEm, 'pagoEm');

    const atualizado = this.#comErroDeDominio(() =>
      registrarPagamento(titulo, input.valor, pagoEm),
    );
    const pagamento: Pagamento = {
      id: this.#ids('pag'),
      clinicaId: input.clinicaId,
      receivableId: titulo.id,
      valor: input.valor,
      pagoEm,
      meio: input.meio ?? 'pix',
    };
    this.#repo.salvarReceivable(atualizado);
    this.#repo.salvarPagamento(pagamento);
    return { titulo: atualizado, pagamento };
  }

  baixarComoPerda(clinicaId: string, tituloId: string): Receivable {
    const titulo = this.#exigirTitulo(clinicaId, tituloId);
    const atualizado = this.#comErroDeDominio(() => encerrar(titulo, 'perdido'));
    this.#repo.salvarReceivable(atualizado);
    return atualizado;
  }

  cancelarTitulo(clinicaId: string, tituloId: string): Receivable {
    const titulo = this.#exigirTitulo(clinicaId, tituloId);
    const atualizado = this.#comErroDeDominio(() => encerrar(titulo, 'cancelado'));
    this.#repo.salvarReceivable(atualizado);
    return atualizado;
  }

  // ---------------------------------------------------------------- negociação

  /** Opções de parcelamento para um título, já com encargos até a data. */
  simularAcordo(input: {
    clinicaId: string;
    tituloId: string;
    referencia?: IsoDate;
    desconto?: Cents;
    entrada?: Cents;
    primeiroVencimento?: IsoDate;
  }): { valorDevido: Cents; opcoes: PlanoParcelamento[] } {
    const titulo = this.#exigirTitulo(input.clinicaId, input.tituloId);
    if (!estaAtivo(titulo)) {
      throw new ConflictError(`título ${titulo.id} está ${titulo.status} e não pode ser negociado`);
    }
    const referencia = input.referencia ?? this.#clock();
    const encargos = calcularEncargos(titulo, referencia, this.#politicaEncargos);
    const opcoes = simularOpcoes({
      valorDevido: encargos.total,
      primeiroVencimento: input.primeiroVencimento ?? referencia,
      referencia,
      politica: this.#politicaParcelamento,
      ...(input.desconto === undefined ? {} : { desconto: input.desconto }),
      ...(input.entrada === undefined ? {} : { entrada: input.entrada }),
    });
    return { valorDevido: encargos.total, opcoes };
  }

  /**
   * Fecha o acordo: encerra o título de origem como renegociado e emite um
   * título por parcela. A entrada, quando houver, é registrada como pagamento
   * do título de origem antes do encerramento.
   */
  fecharAcordo(input: {
    clinicaId: string;
    tituloId: string;
    numeroParcelas: number;
    primeiroVencimento: IsoDate;
    entrada?: Cents;
    desconto?: Cents;
    referencia?: IsoDate;
  }): { acordo: Acordo; parcelas: Receivable[] } {
    const origem = this.#exigirTitulo(input.clinicaId, input.tituloId);
    if (!estaAtivo(origem)) {
      throw new ConflictError(`título ${origem.id} está ${origem.status} e não pode ser negociado`);
    }
    const referencia = input.referencia ?? this.#clock();
    const encargos = calcularEncargos(origem, referencia, this.#politicaEncargos);

    const plano = this.#comErroDeDominio(() =>
      montarPlano({
        valorDevido: encargos.total,
        numeroParcelas: input.numeroParcelas,
        primeiroVencimento: input.primeiroVencimento,
        referencia,
        politica: this.#politicaParcelamento,
        ...(input.entrada === undefined ? {} : { entrada: input.entrada }),
        ...(input.desconto === undefined ? {} : { desconto: input.desconto }),
      }),
    );

    let tituloOrigem = origem;
    if (plano.entrada > 0) {
      const valorEntrada = Math.min(plano.entrada, origem.valorOriginal - origem.valorPago);
      const resultado = this.registrarPagamento({
        clinicaId: input.clinicaId,
        tituloId: origem.id,
        valor: valorEntrada,
        pagoEm: referencia,
      });
      tituloOrigem = resultado.titulo;
    }

    // Entrada que quita o principal já deixa o título como pago: só encerra como
    // renegociado o que ainda tem saldo a parcelar.
    if (estaAtivo(tituloOrigem)) {
      this.#repo.salvarReceivable(encerrar(tituloOrigem, 'renegociado'));
    }

    const parcelas = plano.parcelas.map((parcela) => {
      const titulo = criarReceivable({
        id: this.#ids('tit'),
        clinicaId: input.clinicaId,
        pacienteId: origem.pacienteId,
        descricao: `Acordo ${origem.id} — parcela ${parcela.numero}/${plano.parcelas.length}`,
        valorOriginal: parcela.valor,
        emitidoEm: referencia,
        vencimentoEm: parcela.vencimentoEm,
        origemId: origem.id,
      });
      this.#repo.salvarReceivable(titulo);
      return titulo;
    });

    const acordo: Acordo = {
      id: this.#ids('acd'),
      clinicaId: input.clinicaId,
      receivableOrigemId: origem.id,
      plano,
      parcelaIds: parcelas.map((parcela) => parcela.id),
      fechadoEm: referencia,
    };
    this.#repo.salvarAcordo(acordo);
    return { acordo, parcelas };
  }

  listarAcordos(clinicaId: string): Acordo[] {
    this.#exigirClinica(clinicaId);
    return this.#repo.listarAcordos(clinicaId);
  }

  // ------------------------------------------------------------------ cobrança

  /**
   * Fila de trabalho do dia: títulos ativos com ação de régua vencida, do mais
   * prioritário para o menos. É a tela principal do operador.
   */
  filaCobranca(clinicaId: string, referencia?: IsoDate): ItemFila[] {
    this.#exigirClinica(clinicaId);
    const data = referencia ?? this.#clock();
    const eventos = this.#repo.listarEventos(clinicaId);

    return this.#repo
      .listarReceivables(clinicaId)
      .filter((titulo) => estaAtivo(titulo))
      .map((titulo) => {
        const paciente = this.#repo.buscarPaciente(clinicaId, titulo.pacienteId);
        const executadas = eventos
          .filter((evento) => evento.receivableId === titulo.id)
          .map((evento) => evento.etapaId);
        const acao = proximaAcao(titulo, {
          referencia: data,
          regua: this.#regua,
          executadas,
          consentimento: paciente?.consentimentoContato ?? false,
        });
        return {
          titulo,
          paciente,
          encargos: calcularEncargos(titulo, data, this.#politicaEncargos),
          prioridade: prioridadeCobranca(titulo, data),
          acao,
        };
      })
      .filter((item) => item.acao !== undefined)
      .sort((a, b) => b.prioridade - a.prioridade);
  }

  /** Registra a execução de uma etapa da régua — trilha de auditoria do contato. */
  registrarContato(input: {
    clinicaId: string;
    tituloId: string;
    etapaId: string;
    resultado: EventoCobranca['resultado'];
    ocorridoEm?: IsoDate;
    observacao?: string;
  }): EventoCobranca {
    const titulo = this.#exigirTitulo(input.clinicaId, input.tituloId);
    const etapa = this.#regua.find((item) => item.id === input.etapaId);
    if (etapa === undefined) {
      throw new ValidationError(`etapa "${input.etapaId}" não existe na régua configurada`);
    }
    const paciente = this.#repo.buscarPaciente(input.clinicaId, titulo.pacienteId);
    if (etapa.exigeConsentimento && paciente?.consentimentoContato !== true) {
      throw new ConflictError(
        `paciente ${titulo.pacienteId} não autorizou contato ativo: etapa "${etapa.id}" bloqueada`,
      );
    }
    const evento: EventoCobranca = {
      id: this.#ids('evt'),
      clinicaId: input.clinicaId,
      receivableId: titulo.id,
      etapaId: etapa.id,
      canal: etapa.canal,
      resultado: input.resultado,
      ocorridoEm: input.ocorridoEm ?? this.#clock(),
      ...(input.observacao === undefined ? {} : { observacao: input.observacao }),
    };
    this.#repo.salvarEvento(evento);
    return evento;
  }

  historicoCobranca(clinicaId: string, tituloId: string): EventoCobranca[] {
    this.#exigirTitulo(clinicaId, tituloId);
    return this.#repo
      .listarEventos(clinicaId, tituloId)
      .sort((a, b) => a.ocorridoEm.localeCompare(b.ocorridoEm));
  }

  // ---------------------------------------------------------------- resultados

  indicadores(clinicaId: string, referencia?: IsoDate): IndicadoresCarteira {
    this.#exigirClinica(clinicaId);
    return calcularIndicadores(this.#repo.listarReceivables(clinicaId), referencia ?? this.#clock());
  }

  fluxoDeCaixa(clinicaId: string, opcoes: OpcoesProjecao = {}): ProjecaoFluxo {
    this.#exigirClinica(clinicaId);
    return projetarFluxo(this.#repo.listarReceivables(clinicaId), {
      politica: this.#politicaEncargos,
      referencia: this.#clock(),
      ...opcoes,
    });
  }

  /** Fechamento do mês: quanto foi recuperado, quanto fica com a Capital. */
  repasse(clinicaId: string, mes?: string): Repasse {
    const clinica = this.#exigirClinica(clinicaId);
    const alvo = mes ?? competencia(this.#clock());
    const pagamentos = this.#repo
      .listarPagamentos(clinicaId)
      .filter((pagamento) => competencia(pagamento.pagoEm) === alvo);
    const recuperado = add(...pagamentos.map((pagamento) => pagamento.valor));
    const { taxaCapital, repasseClinica } = receitaSobreRecuperado(recuperado, clinica.takeRate);
    return {
      clinicaId,
      competencia: alvo,
      recuperado,
      taxaCapital,
      repasseClinica,
      pagamentos: pagamentos.length,
    };
  }

  // ------------------------------------------------------------------ privados

  #exigirClinica(clinicaId: string): Clinica {
    const clinica = this.#repo.buscarClinica(clinicaId);
    if (clinica === undefined) throw new NotFoundError('clínica', clinicaId);
    return clinica;
  }

  #exigirPaciente(clinicaId: string, pacienteId: string): Paciente {
    this.#exigirClinica(clinicaId);
    const paciente = this.#repo.buscarPaciente(clinicaId, pacienteId);
    if (paciente === undefined) throw new NotFoundError('paciente', pacienteId);
    return paciente;
  }

  #exigirTitulo(clinicaId: string, tituloId: string): Receivable {
    this.#exigirClinica(clinicaId);
    const titulo = this.#repo.buscarReceivable(clinicaId, tituloId);
    if (titulo === undefined) throw new NotFoundError('título', tituloId);
    return titulo;
  }

  /** Traduz erro de invariante de domínio em erro de aplicação com status. */
  #comErroDeDominio<T>(operacao: () => T): T {
    try {
      return operacao();
    } catch (erro) {
      if (erro instanceof ReceivableError || erro instanceof InstallmentError) {
        throw new ValidationError(erro.message);
      }
      throw erro;
    }
  }
}
