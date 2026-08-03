/**
 * Régua de cobrança: qual contato fazer, com quem, em que dia e por qual canal.
 *
 * A régua é declarativa — uma lista de etapas ancoradas no vencimento — para que
 * a política de cobrança possa ser auditada e ajustada sem reescrever código.
 * Dias negativos são preventivos (antes do vencimento), positivos são de mora.
 */

import { type IsoDate, addDays, daysBetween, today } from './dates.ts';
import { type Receivable, diasAtraso, estaAtivo } from './receivable.ts';

export const CANAIS = ['whatsapp', 'sms', 'email', 'ligacao', 'carta', 'juridico'] as const;
export type Canal = (typeof CANAIS)[number];

export interface EtapaRegua {
  id: string;
  /** Dias relativos ao vencimento: -3 = três dias antes; +7 = sete dias após. */
  diasRelativos: number;
  canal: Canal;
  objetivo: string;
  /** Etapas de contato ativo não são disparadas para quem pediu opt-out. */
  exigeConsentimento: boolean;
}

/** Régua padrão da Capital, calibrada para ticket de clínica. */
export const REGUA_PADRAO: readonly EtapaRegua[] = [
  {
    id: 'lembrete-previo',
    diasRelativos: -3,
    canal: 'whatsapp',
    objetivo: 'Lembrar do vencimento e oferecer link de pagamento',
    exigeConsentimento: true,
  },
  {
    id: 'vence-hoje',
    diasRelativos: 0,
    canal: 'whatsapp',
    objetivo: 'Avisar que vence hoje',
    exigeConsentimento: true,
  },
  {
    id: 'atraso-imediato',
    diasRelativos: 1,
    canal: 'whatsapp',
    objetivo: 'Comunicar atraso e reenviar cobrança atualizada',
    exigeConsentimento: true,
  },
  {
    id: 'atraso-5',
    diasRelativos: 5,
    canal: 'sms',
    objetivo: 'Reforçar cobrança em canal alternativo',
    exigeConsentimento: true,
  },
  {
    id: 'contato-humano',
    diasRelativos: 10,
    canal: 'ligacao',
    objetivo: 'Entender o motivo do atraso e ofertar parcelamento',
    exigeConsentimento: false,
  },
  {
    id: 'oferta-acordo',
    diasRelativos: 20,
    canal: 'email',
    objetivo: 'Enviar proposta formal de acordo com simulação',
    exigeConsentimento: true,
  },
  {
    id: 'negociacao-final',
    diasRelativos: 30,
    canal: 'ligacao',
    objetivo: 'Última tentativa de acordo antes de medida formal',
    exigeConsentimento: false,
  },
  {
    id: 'notificacao-formal',
    diasRelativos: 45,
    canal: 'carta',
    objetivo: 'Notificar formalmente sobre risco de negativação',
    exigeConsentimento: false,
  },
  {
    id: 'encaminhamento',
    diasRelativos: 60,
    canal: 'juridico',
    objetivo: 'Encaminhar para negativação ou cobrança terceirizada',
    exigeConsentimento: false,
  },
] as const;

export interface ContextoRegua {
  referencia?: IsoDate;
  regua?: readonly EtapaRegua[];
  /** IDs de etapas já executadas para este título. */
  executadas?: readonly string[];
  /** Paciente autorizou contato ativo (WhatsApp/SMS/e-mail). */
  consentimento?: boolean;
}

export interface AcaoAgendada {
  etapa: EtapaRegua;
  agendadaPara: IsoDate;
  /** Dias entre a data agendada e a referência. Negativo = atrasada. */
  emDias: number;
}

function ordenar(regua: readonly EtapaRegua[]): EtapaRegua[] {
  return [...regua].sort((a, b) => a.diasRelativos - b.diasRelativos);
}

/** Agenda completa da régua para o título, independente do que já rodou. */
export function agendaRegua(
  titulo: Receivable,
  regua: readonly EtapaRegua[] = REGUA_PADRAO,
  referencia: IsoDate = today(),
): AcaoAgendada[] {
  return ordenar(regua).map((etapa) => {
    const agendadaPara = addDays(titulo.vencimentoEm, etapa.diasRelativos);
    return {
      etapa,
      agendadaPara,
      emDias: daysBetween(referencia, agendadaPara),
    };
  });
}

/**
 * Etapas que já venceram, ainda não foram executadas e são permitidas pelo
 * consentimento do paciente. Ordenadas da mais antiga para a mais recente.
 */
export function acoesPendentes(titulo: Receivable, contexto: ContextoRegua = {}): AcaoAgendada[] {
  if (!estaAtivo(titulo)) return [];
  const referencia = contexto.referencia ?? today();
  const executadas = new Set(contexto.executadas ?? []);
  const consentimento = contexto.consentimento ?? true;

  return agendaRegua(titulo, contexto.regua ?? REGUA_PADRAO, referencia)
    .filter((acao) => acao.emDias <= 0)
    .filter((acao) => !executadas.has(acao.etapa.id))
    .filter((acao) => consentimento || !acao.etapa.exigeConsentimento)
    .sort((a, b) => a.emDias - b.emDias);
}

/** A ação mais atrasada — o que a operação deve fazer agora com este título. */
export function proximaAcao(
  titulo: Receivable,
  contexto: ContextoRegua = {},
): AcaoAgendada | undefined {
  return acoesPendentes(titulo, contexto)[0];
}

/**
 * Intensidade da cobrança, usada para priorizar fila do CRC.
 * Combina tempo de atraso e valor: título antigo e alto vem primeiro.
 */
export function prioridadeCobranca(titulo: Receivable, referencia: IsoDate = today()): number {
  if (!estaAtivo(titulo)) return 0;
  const dias = diasAtraso(titulo, referencia);
  if (dias === 0) return 0;
  const saldoEmReais = (titulo.valorOriginal - titulo.valorPago) / 100;
  // Peso decrescente após 90 dias: recuperação cai e o custo do contato não.
  const decaimento = dias <= 90 ? 1 : 90 / dias;
  return Math.round(saldoEmReais * Math.log10(dias + 1) * decaimento);
}
