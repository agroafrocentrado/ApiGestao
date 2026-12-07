const test = require('node:test');
const assert = require('node:assert/strict');
const Parser = require('../js/parser.js');

test('colheita em quilos', () => {
  const p = Parser.parse('Hoje colhi 20 quilos de mel');
  assert.equal(p.tipo, 'colheita');
  assert.equal(p.kg, 20);
  assert.deepEqual(p.faltando, []);
});

test('despesa com valor em dígitos e categoria Cera', () => {
  const p = Parser.parse('Gastei 50 reais com cera');
  assert.equal(p.tipo, 'despesa');
  assert.equal(p.valor, 50);
  assert.equal(p.categoria, 'Cera');
});

test('despesa com número por extenso', () => {
  const p = Parser.parse('Gastei vinte e cinco reais com açúcar');
  assert.equal(p.valor, 25);
  assert.equal(p.categoria, 'Açúcar');
});

test('valor decimal com vírgula', () => {
  const p = Parser.parse('Vendi 5 quilos por 21,25 reais');
  assert.equal(p.tipo, 'venda');
  assert.equal(p.kg, 5);
  assert.equal(p.valor, 21.25);
});

test('troca de rainha com colmeia por extenso e valor', () => {
  const p = Parser.parse('Troquei a rainha da colmeia doze, custou quinze reais');
  assert.equal(p.tipo, 'manejo');
  assert.equal(p.subtipo, 'troca_rainha');
  assert.equal(p.colmeia, 12);
  assert.equal(p.valor, 15);
  assert.deepEqual(p.faltando, []);
});

test('troca de rainha sem número da colmeia pede a informação', () => {
  const p = Parser.parse('Troquei a rainha');
  assert.ok(p.faltando.includes('o número da colmeia'));
});

test('venda em potes de 500 gramas com valor', () => {
  const p = Parser.parse('Vendi 10 potes de 500 gramas por 120 reais');
  assert.equal(p.tipo, 'venda');
  assert.equal(p.kg, 5);
  assert.equal(p.valor, 120);
  assert.deepEqual(p.faltando, []);
});

test('venda sem valor pede o valor recebido', () => {
  const p = Parser.parse('Vendi 10 quilos');
  assert.ok(p.faltando.includes('o valor recebido'));
});

test('investimento com R$ e dígitos', () => {
  const p = Parser.parse('Comprei 3 caixas por R$ 360');
  assert.equal(p.tipo, 'investimento');
  assert.equal(p.valor, 360);
});

test('ontem muda a data e reconhece diária como mão de obra', () => {
  const p = Parser.parse('ontem gastei 30 reais com diária');
  assert.equal(p.data, Parser.dataISO(-1));
  assert.equal(p.categoria, 'Mão de obra');
});

test('suplementação alimentar', () => {
  const p = Parser.parse('Alimentei as abelhas com 5 kg de açúcar');
  assert.equal(p.tipo, 'manejo');
  assert.equal(p.subtipo, 'suplementacao');
  assert.equal(p.kg, 5);
});

test('frase não entendida', () => {
  const p = Parser.parse('Olá, tudo bem');
  assert.equal(p.tipo, 'desconhecido');
  assert.ok(p.faltando.includes('o que foi feito'));
});