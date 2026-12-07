// Persistência dos dados no navegador (localStorage).
(function (root) {
  'use strict';

  const CHAVE = 'apiario.v1';

  function vazio() {
    return {
      colmeias: [],
      registros: [],
      config: {
        precoKg: 4.25,       // R$ por kg de mel (preço médio recebido)
        potesKg: 0.5,        // kg por pote
        vidaUtil: 5,         // anos (caixas e equipamentos)
        rerMensal: 25,       // pró-labore mensal (R$)
        altoContraste: false
      }
    };
  }

  function carregar() {
    const bruto = localStorage.getItem(CHAVE);
    if (!bruto) return vazio();
    try {
      const d = JSON.parse(bruto);
      const base = vazio();
      return { ...base, ...d, config: { ...base.config, ...(d.config || {}) } };
    } catch (erro) {
      // Não apaga o dado corrompido: guarda uma cópia para investigação.
      const copia = CHAVE + '.backup-' + Date.now();
      localStorage.setItem(copia, bruto);
      console.warn('Dados corrompidos. Cópia guardada em', copia, erro);
      return vazio();
    }
  }

  function salvar(dados) {
    localStorage.setItem(CHAVE, JSON.stringify(dados));
  }

  function novoId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  root.Store = { carregar, salvar, vazio, novoId, CHAVE };
})(typeof window !== 'undefined' ? window : globalThis);