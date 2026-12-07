const test = require('node:test');
const assert = require('node:assert/strict');
const Finance = require('../js/finance.js');

// Exemplo da cartilha (50 colmeias, mel e própolis), com juros calculados
// sobre 50% do COE de R$ 2.254,00 (a cartilha usa R$ 1.102,00 por engano,
// resultando em R$ 96,43; aqui o valor correto é R$ 98,61).
const exemplo = {
  coe: 2254,
  investimento: 11496.2,
  vidaUtil: 5,
  maoObra: 540,
  receita: 8265,
  rerMensal: 25,
  precoKg: 4.25,
  colmeias: 50
};

test('depreciação linear: investimento ÷ vida útil', () => {
  const r = Finance.calcular(exemplo);
  assert.ok(Math.abs(r.cdep - 2299.24) < 0.01);
});

test('encargos (33%) e CSSR (2,2%)', () => {
  const r = Finance.calcular(exemplo);
  assert.ok(Math.abs(r.encargos - 178.2) < 0.01);
  assert.ok(Math.abs(r.cssr - 181.83) < 0.01);
});

test('COT soma todas as parcelas', () => {
  const r = Finance.calcular(exemplo);
  assert.ok(Math.abs(r.juros - 98.61) < 0.01);
  assert.ok(Math.abs(r.cot - 5311.88) < 0.05);
});

test('ponto de equilíbrio do COE em kg e por colmeia', () => {
  const r = Finance.calcular(exemplo);
  assert.ok(Math.abs(r.peCoeKg - 530.35) < 0.05);
  assert.ok(Math.abs(r.peCoeKgPorColmeia - 10.6) < 0.01);
});

test('resultado financeiro sobre COE e COT', () => {
  const r = Finance.calcular(exemplo);
  assert.equal(r.resultadoCoe, 8265 - 2254);
  assert.ok(Math.abs(r.resultadoCot - (8265 - 5311.88)) < 0.05);
});

test('sem preço informado, ponto de equilíbrio é zero (sem divisão por zero)', () => {
  const r = Finance.calcular({ ...exemplo, precoKg: 0 });
  assert.equal(r.peCotKg, 0);
});