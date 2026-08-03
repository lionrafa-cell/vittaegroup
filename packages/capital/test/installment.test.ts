import test from 'node:test';
import assert from 'node:assert/strict';

import {
  InstallmentError,
  POLITICA_PARCELAMENTO_PADRAO,
  montarPlano,
  prestacaoPrice,
  simularOpcoes,
} from '../src/domain/installment.ts';

const BASE = {
  valorDevido: 100_000,
  primeiroVencimento: '2026-09-10',
  referencia: '2026-08-10',
};

test('plano de 1x cobra um período de juros pelo prazo concedido', () => {
  // Price supõe pagamento ao fim de cada período: 1x é dívida diferida por um
  // mês, não pagamento à vista. Quem paga na hora usa registrarPagamento.
  const plano = montarPlano({ ...BASE, numeroParcelas: 1 });
  assert.equal(plano.parcelas.length, 1);
  assert.equal(plano.totalParcelas, 101_990); // 100.000 × 1,0199
  assert.equal(plano.custoFinanciamento, 1_990);
  assert.equal(plano.parcelas[0]?.vencimentoEm, '2026-09-10');
});

test('a soma das parcelas sempre bate com o total do plano', () => {
  for (let n = 1; n <= POLITICA_PARCELAMENTO_PADRAO.maxParcelas; n += 1) {
    const plano = montarPlano({ ...BASE, valorDevido: 123_457, numeroParcelas: n });
    const soma = plano.parcelas.reduce((total, parcela) => total + parcela.valor, 0);
    assert.equal(soma, plano.totalParcelas, `plano de ${n}x`);
  }
});

test('resíduo de arredondamento fica nas primeiras parcelas', () => {
  const plano = montarPlano({ ...BASE, valorDevido: 100_001, numeroParcelas: 3 });
  const valores = plano.parcelas.map((parcela) => parcela.valor);
  const maior = Math.max(...valores);
  const menor = Math.min(...valores);
  assert.ok(maior - menor <= 1, 'parcelas diferem no máximo 1 centavo');
  assert.equal(valores[0], maior, 'a primeira parcela absorve o resíduo');
});

test('vencimentos são mensais a partir do primeiro', () => {
  const plano = montarPlano({
    ...BASE,
    referencia: '2026-01-10',
    primeiroVencimento: '2026-01-31',
    numeroParcelas: 4,
  });
  assert.deepEqual(
    plano.parcelas.map((parcela) => parcela.vencimentoEm),
    ['2026-01-31', '2026-02-28', '2026-03-31', '2026-04-30'],
  );
});

test('juros de financiamento aumentam o total conforme a Tabela Price', () => {
  const plano = montarPlano({ ...BASE, numeroParcelas: 12 });
  const esperado = Math.round(
    prestacaoPrice(100_000, POLITICA_PARCELAMENTO_PADRAO.jurosMensal, 12) * 12,
  );
  assert.equal(plano.totalParcelas, esperado);
  assert.ok(plano.custoFinanciamento > 0);
  assert.equal(plano.custoFinanciamento, plano.totalParcelas - 100_000);
});

test('prestacaoPrice degenera para divisão simples com juros zero', () => {
  assert.equal(prestacaoPrice(120_000, 0, 12), 10_000);
});

test('entrada e desconto reduzem o valor financiado', () => {
  const plano = montarPlano({
    ...BASE,
    numeroParcelas: 3,
    entrada: 20_000,
    desconto: 10_000,
  });
  assert.equal(plano.valorFinanciado, 70_000);
  assert.equal(plano.totalAcordo, 20_000 + plano.totalParcelas);
});

test('desconto acima do teto exige aprovação', () => {
  assert.throws(
    () => montarPlano({ ...BASE, numeroParcelas: 3, desconto: 60_000 }),
    InstallmentError,
  );
});

test('parcela abaixo do mínimo é recusada', () => {
  assert.throws(
    () => montarPlano({ ...BASE, valorDevido: 20_000, numeroParcelas: 12 }),
    InstallmentError,
  );
});

test('limites de parcelas e datas são validados', () => {
  assert.throws(() => montarPlano({ ...BASE, numeroParcelas: 0 }), InstallmentError);
  assert.throws(() => montarPlano({ ...BASE, numeroParcelas: 24 }), InstallmentError);
  assert.throws(
    () => montarPlano({ ...BASE, numeroParcelas: 3, primeiroVencimento: '2026-08-09' }),
    InstallmentError,
  );
});

test('entrada que quita o débito não gera parcelamento', () => {
  assert.throws(
    () => montarPlano({ ...BASE, numeroParcelas: 2, entrada: 100_000 }),
    InstallmentError,
  );
});

test('simularOpcoes devolve apenas planos viáveis', () => {
  const opcoes = simularOpcoes({ ...BASE, valorDevido: 30_000 });
  assert.ok(opcoes.length > 0);
  assert.ok(
    opcoes.every((plano) =>
      plano.parcelas.every(
        (parcela) => parcela.valor >= POLITICA_PARCELAMENTO_PADRAO.parcelaMinima,
      ),
    ),
    'nenhuma opção viola a parcela mínima',
  );
  assert.deepEqual(
    opcoes.map((plano) => plano.parcelas.length),
    [...opcoes.map((plano) => plano.parcelas.length)].sort((a, b) => a - b),
    'opções vêm em ordem crescente de parcelas',
  );
});
