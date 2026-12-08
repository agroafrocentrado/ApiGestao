// Interpreta frases ditas ou digitadas e devolve um registro estruturado.
// Não grava nada: quem grava é o app, depois da confirmação do produtor.
(function (root) {
  'use strict';

  // Números por extenso (sem acento, pois o texto é normalizado)
  const PALAVRAS_NUM = {
    zero: 0, um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5,
    seis: 6, sete: 7, oito: 8, nove: 9, dez: 10, onze: 11, doze: 12,
    treze: 13, catorze: 14, quatorze: 14, quinze: 15, dezesseis: 16,
    dezessete: 17, dezoito: 18, dezenove: 19, vinte: 20, trinta: 30,
    quarenta: 40, cinquenta: 50, sessenta: 60, setenta: 70, oitenta: 80,
    noventa: 90, cem: 100, cento: 100, duzentos: 200, duzentas: 200,
    trezentos: 300, quinhentos: 500, mil: 1000
  };

  const KG = ['kg', 'kgs', 'quilo', 'quilos', 'quilograma', 'quilogramas', 'kilo', 'kilos'];
  const POTE = ['pote', 'potes'];
  const REAIS = ['reais', 'real'];
  const GRAMAS = ['gramas', 'grama'];
  const IGNORA_APOS_COLMEIA = ['numero', 'n', 'no'];
  const INVESTIMENTO = /caixa|enxame|macacao|equipamento|freezer|centrifuga|fumigador|formao|balanca|colmeia/;

  // Categorias de despesa (ordem importa: a primeira que bater vence)
  const CATEGORIAS = [
    ['Mão de obra', /diaria|mao de obra|ajudante|trabalhador|pagamento/],
    ['Cera', /\bcera\b/],
    ['Açúcar', /acucar|xarope|suplement|alimenta/],
    ['Rainha', /rainha/],
    ['Combustível', /combust|gasolina|diesel/],
    ['Embalagens', /pote|embalag|vidro|tampa|rotulo/],
    ['Transporte', /frete|transporte|caminhao/],
    ['Limpeza', /limpeza|sabao|detergente/],
    ['Energia e água', /energia|luz|agua/]
  ];

  const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

  function dataISO(deslocamentoDias = 0) {
    const d = new Date();
    d.setDate(d.getDate() + deslocamentoDias);
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${mm}-${dd}`;
  }

  // Normaliza o texto e separa em palavras
  function preparar(texto) {
    const s = norm(texto)
      .replace(/r\$\s*(\d+(?:[.,]\d+)?)/g, '$1 reais')   // "R$ 50" -> "50 reais"
      .replace(/(\d),(\d)/g, '$1.$2')                    // "4,25" -> "4.25"
      .replace(/(\d+)\s?(g|gr)\b/g, '$1 gramas')         // "500g" -> "500 gramas"
      .replace(/(\d+)\s?kgs?\b/g, '$1 kg');              // "20kg" -> "20 kg"
    return s.split(/\s+/).map((t) => t.replace(/[^a-z0-9.]/g, '')).filter(Boolean);
  }

  const ehNumeroDigitos = (t) => /^\d+(\.\d+)?$/.test(t);
  const ehPalavraNumero = (t) => Object.prototype.hasOwnProperty.call(PALAVRAS_NUM, t);

  // Soma uma lista de palavras numéricas: "vinte e cinco" -> ["vinte", "cinco"] -> 25
  function somaPalavras(partes) {
    let total = 0;
    let atual = 0;
    for (const w of partes) {
      const n = PALAVRAS_NUM[w];
      if (n === 1000) {
        total += (atual || 1) * 1000;
        atual = 0;
      } else {
        atual += n;
      }
    }
    return total + atual;
  }

  // Número que TERMINA na posição i (ex.: "quinze" antes de "reais")
  function numeroTerminaEm(tk, i) {
    if (i < 0) return null;
    if (ehNumeroDigitos(tk[i])) return { valor: parseFloat(tk[i]), inicio: i };
    if (!ehPalavraNumero(tk[i])) return null;
    let j = i;
    const partes = [];
    while (j >= 0 && (ehPalavraNumero(tk[j]) || tk[j] === 'e')) {
      if (tk[j] !== 'e') partes.unshift(tk[j]);
      j--;
    }
    return { valor: somaPalavras(partes), inicio: j + 1 };
  }

  // Número que COMEÇA na posição i (ex.: "doze" depois de "colmeia")
  function numeroComecaEm(tk, i) {
    if (i >= tk.length) return null;
    if (ehNumeroDigitos(tk[i])) return { valor: parseFloat(tk[i]), fim: i };
    if (!ehPalavraNumero(tk[i])) return null;
    let j = i;
    const partes = [];
    while (j < tk.length && (ehPalavraNumero(tk[j]) || (tk[j] === 'e' && j + 1 < tk.length && ehPalavraNumero(tk[j + 1])))) {
      if (tk[j] !== 'e') partes.push(tk[j]);
      j++;
    }
    return { valor: somaPalavras(partes), fim: j - 1 };
  }

  // Acha "<número> <unidade>" e devolve o número
  function achar(tk, unidades) {
    for (let i = 0; i < tk.length; i++) {
      if (unidades.includes(tk[i])) {
        const n = numeroTerminaEm(tk, i - 1);
        if (n) return { valor: n.valor, idx: n.inicio };
      }
    }
    return null;
  }

  // "colmeia 12", "colmeia número doze"
  function colmeia(tk) {
    const i = tk.indexOf('colmeia');
    if (i < 0) return null;
    let k = i + 1;
    while (k < tk.length && IGNORA_APOS_COLMEIA.includes(tk[k])) k++;
    const n = numeroComecaEm(tk, k);
    return n ? Math.round(n.valor) : null;
  }

  function tipoDe(s) {
    if (/\brainha/.test(s)) return ['manejo', 'troca_rainha'];
    if (/comprei|investi|paguei|gastei|custou|gasto|despesa/.test(s)) {
      if (INVESTIMENTO.test(s) && /comprei|investi|paguei|gastei|custou/.test(s)) return ['investimento', null];
      return ['despesa', null];
    }
    if (/suplement|alimentei|xarope/.test(s)) return ['manejo', 'suplementacao'];
    if (/\bvend/.test(s)) return ['venda', null];
    if (/colhi|colheita|extrai|tirei|produzi/.test(s)) return ['colheita', null];
    return ['desconhecido', null];
  }

  function categoriaDe(s) {
    for (const [nome, re] of CATEGORIAS) {
      if (re.test(s)) return nome;
    }
    return 'Outros';
  }

  const brl = (v) => (v == null ? '' : v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }));
  const kgTxt = (v) => (v == null ? 'quantidade não informada' : `${v.toLocaleString('pt-BR', { maximumFractionDigits: 2 })} quilos`);

  // Frase curta para o produtor ouvir e confirmar
  function descrever(p) {
    const cl = p.colmeia ? ` da colmeia ${p.colmeia}` : '';
    const val = p.valor != null ? ` (${brl(p.valor)})` : '';
    switch (p.tipo) {
      case 'colheita':
        return `Colheita de ${kgTxt(p.kg)}${cl}`;
      case 'venda':
        return `Venda de ${kgTxt(p.kg)}${p.valor != null ? ` por ${brl(p.valor)}` : ''}`;
      case 'despesa':
        return `Gasto com ${String(p.categoria).toLowerCase()}: ${brl(p.valor) || 'valor não informado'}`;
      case 'investimento':
        return `Investimento em ${String(p.categoria).toLowerCase()}: ${brl(p.valor) || 'valor não informado'}`;
      case 'manejo':
        if (p.subtipo === 'troca_rainha') {
          return `Troca de rainha${p.colmeia ? cl : ''}${val}`;
        }
        return `Suplementação alimentar${cl}${val}`;
      default:
        return 'Não entendi';
    }
  }

  function parse(texto, opts = {}) {
    const original = String(texto || '').trim();
    const tk = preparar(original);
    const s = tk.join(' ');
    const [tipo, subtipo] = tipoDe(s);

    const p = {
      tipo,
      subtipo,
      colmeia: colmeia(tk),
      kg: null,
      valor: null,
      categoria: null,
      data: dataISO(/\bontem\b/.test(s) ? -1 : 0),
      texto: original,
      origem: null,
      faltando: [],
      resumo: ''
    };

    const v = achar(tk, REAIS);
    if (v) p.valor = v.valor;

    const q = achar(tk, KG);
    if (q) {
      p.kg = q.valor;
    } else {
      const pote = achar(tk, POTE);
      if (pote) {
        const g = achar(tk, GRAMAS);
        const kgPorPote = g ? g.valor / 1000 : (opts.potesKg || 0.5);
        p.kg = Math.round(pote.valor * kgPorPote * 100) / 100;
      }
    }

    if (tipo === 'despesa') p.categoria = categoriaDe(s);
    if (tipo === 'investimento') p.categoria = 'Caixas e equipamentos';
    if (tipo === 'manejo') p.categoria = subtipo === 'troca_rainha' ? 'Rainha' : 'Açúcar';

    if (tipo === 'desconhecido') p.faltando.push('o que foi feito');
    if (tipo === 'colheita' && p.kg == null) p.faltando.push('a quantidade em quilos');
    if (tipo === 'venda') {
      if (p.kg == null) p.faltando.push('a quantidade vendida');
      if (p.valor == null) p.faltando.push('o valor recebido');
    }
    if ((tipo === 'despesa' || tipo === 'investimento') && p.valor == null) p.faltando.push('o valor pago');
    if (subtipo === 'troca_rainha' && p.colmeia == null) p.faltando.push('o número da colmeia');

    p.resumo = descrever(p);
    return p;
  }

  root.Parser = { parse, descrever, dataISO, preparar };
  if (typeof module !== 'undefined') module.exports = root.Parser;
})(typeof window !== 'undefined' ? window : globalThis);
