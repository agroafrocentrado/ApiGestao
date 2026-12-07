// Fórmulas de custo de produção da cartilha SEBRAE/SENAR.
// COE = custos do ciclo produtivo
// COT = COE + depreciação + encargos + CSSR + pró-labore + juros
(function (root) {
  'use strict';

  function calcular(o) {
    const vidaUtil = o.vidaUtil || 5;
    const colmeias = Math.max(1, o.colmeias || 1);
    const investimento = o.investimento || 0;
    const coe = o.coe || 0;
    const receita = o.receita || 0;
    const maoObra = o.maoObra || 0;
    const precoKg = o.precoKg || 0;

    const cdep = investimento / vidaUtil;           // depreciação linear
    const encargos = maoObra * 0.33;                // 33% sobre a mão de obra
    const cssr = receita * 0.022;                   // 2,2% sobre a receita bruta
    const rer = (o.rerMensal ?? 25) * 12;           // pró-labore anual
    const juros = 0.0875 * 0.5 * coe;               // 8,75% a.a. sobre 50% do COE

    const cot = coe + cdep + encargos + cssr + rer + juros;

    const pe = (custo) => (precoKg ? custo / precoKg : 0);

    return {
      coe,
      cot,
      cdep,
      encargos,
      cssr,
      rer,
      juros,
      receita,
      resultadoCoe: receita - coe,
      resultadoCot: receita - cot,
      peCoeKg: pe(coe),
      peCotKg: pe(cot),
      peCoeKgPorColmeia: pe(coe) / colmeias,
      peCotKgPorColmeia: pe(cot) / colmeias,
      indiceLucratividade: investimento ? (receita - cot) / investimento : 0
    };
  }

  root.Finance = { calcular };
  if (typeof module !== 'undefined') module.exports = root.Finance;
})(typeof window !== 'undefined' ? window : globalThis);