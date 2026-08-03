/**
 * Carteira sintética para demonstração e exploração manual da API.
 *
 * Os números imitam o perfil de uma clínica de médio porte: ticket entre R$ 300
 * e R$ 4.000, mistura de títulos a vencer e vencidos em várias faixas de aging.
 */

import { addDays, today, type IsoDate } from './domain/dates.ts';
import { fromBRL } from './domain/money.ts';
import type { Receivable } from './domain/receivable.ts';
import type { CapitalService } from './app/service.ts';
import type { Clinica } from './app/repository.ts';

interface LinhaSeed {
  paciente: string;
  descricao: string;
  reais: number;
  /** Dias em relação a hoje: negativo é vencido. */
  vencimento: number;
  consentimento?: boolean;
}

const LINHAS: LinhaSeed[] = [
  { paciente: 'Ana Ribeiro', descricao: 'Harmonização facial — 2/3', reais: 1200, vencimento: 12 },
  { paciente: 'Ana Ribeiro', descricao: 'Harmonização facial — 3/3', reais: 1200, vencimento: 42 },
  { paciente: 'Bruno Tavares', descricao: 'Implante unitário', reais: 3800, vencimento: -3 },
  { paciente: 'Carla Menezes', descricao: 'Clareamento', reais: 780, vencimento: -22 },
  { paciente: 'Diego Moura', descricao: 'Ortodontia — mensalidade', reais: 350, vencimento: -47 },
  {
    paciente: 'Elisa Prado',
    descricao: 'Prótese sobre implante',
    reais: 2600,
    vencimento: -78,
    consentimento: false,
  },
  { paciente: 'Fábio Lins', descricao: 'Cirurgia periodontal', reais: 1950, vencimento: -132 },
  { paciente: 'Gabriela Sá', descricao: 'Limpeza e profilaxia', reais: 300, vencimento: 5 },
];

export function semear(
  service: CapitalService,
  referencia: IsoDate = today(),
): { clinica: Clinica; titulos: Receivable[] } {
  const clinica = service.cadastrarClinica({
    nome: 'Studio Vittae',
    documento: '00.000.000/0001-00',
    takeRate: 0.15,
  });

  const pacientes = new Map<string, string>();
  const titulos: Receivable[] = [];

  for (const linha of LINHAS) {
    let pacienteId = pacientes.get(linha.paciente);
    if (pacienteId === undefined) {
      const paciente = service.cadastrarPaciente({
        clinicaId: clinica.id,
        nome: linha.paciente,
        consentimentoContato: linha.consentimento ?? true,
      });
      pacienteId = paciente.id;
      pacientes.set(linha.paciente, pacienteId);
    }

    titulos.push(
      service.lancarTitulo({
        clinicaId: clinica.id,
        pacienteId,
        descricao: linha.descricao,
        valorOriginal: fromBRL(linha.reais),
        emitidoEm: addDays(referencia, linha.vencimento - 30),
        vencimentoEm: addDays(referencia, linha.vencimento),
      }),
    );
  }

  return { clinica, titulos };
}
