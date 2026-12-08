// Telas, eventos, voz, navegação e confirmação.
(function () {
  'use strict';

  const $app = document.getElementById('app');
  let db = Store.carregar();
  let tela = 'inicio';
  let historico = [];      // pilha de telas para o botão Voltar
  let rascunho = null;     // registro interpretado, aguardando confirmação
  let aviso = '';          // mensagem curta mostrada na tela
  let textoInicial = '';   // frase pré-preenchida pelos atalhos
  let colmeiaAtual = null; // número da colmeia aberta na tela de detalhe

  // ---------- utilidades ----------
  const salvar = () => Store.salvar(db);
  const brl = (v) => (v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const kg = (v) => (v || 0).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' kg';
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const fmtData = (iso) => (iso ? iso.split('-').reverse().join('/') : '');
  const diasDesde = (iso) => (iso ? (Date.now() - new Date(iso + 'T00:00:00').getTime()) / 86400000 : Infinity);
  const rainhaVencida = (c) => diasDesde(c.ultimaTrocaRainha) > 365;
  const doAno = (r) => (r.data || '').startsWith(String(new Date().getFullYear()));
  const numPositivo = (v, padrao) => {
    const n = parseFloat(String(v).replace(',', '.'));
    return Number.isFinite(n) && n > 0 ? n : padrao;
  };
  const buscarColmeia = (n) => db.colmeias.find((c) => c.numero === n);

  // Frases-modelo dos atalhos. O produtor só troca o ___ pelo número.
  const MODELOS = {
    colheita: () => 'Hoje colhi ___ quilos de mel',
    venda: () => 'Vendi ___ quilos por ___ reais',
    gasto: () => 'Gastei ___ reais com ___',
    investimento: () => 'Comprei ___ por ___ reais',
    rainha: (n) => `Troquei a rainha da colmeia ${n ?? '___'} e custou ___ reais`,
    suplemento: (n) => `Alimentei a colmeia ${n ?? '___'} com ___ quilos de açúcar`,
    colheitaColmeia: (n) => `Colhi ___ quilos de mel da colmeia ${n ?? '___'}`
  };

  // ---------- voz ----------
  function falar(texto) {
    if (!('speechSynthesis' in window)) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(texto);
    u.lang = 'pt-BR';
    u.rate = 0.9;
    speechSynthesis.speak(u);
  }

  function ouvir(onResult, onError, onStart) {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      onError('sem-suporte');
      return;
    }
    const r = new SR();
    r.lang = 'pt-BR';
    r.interimResults = false;
    r.maxAlternatives = 1;
    r.onstart = () => onStart && onStart();
    r.onresult = (e) => onResult(e.results[0][0].transcript);
    r.onerror = (e) => onError(e.error);
    r.start();
  }

  const MSG_VOZ = {
    'not-allowed': 'Permita o uso do microfone nas configurações do navegador.',
    'service-not-allowed': 'Permita o uso do microfone nas configurações do navegador.',
    'no-speech': 'Não ouvi nada. Tente de novo, mais perto do celular.',
    'network': 'Sem conexão para reconhecer a voz. Digite a mensagem.',
    'sem-suporte': 'Seu navegador não tem reconhecimento de voz. Use a opção de digitar.'
  };
  const erroVoz = (codigo) => {
    aviso = MSG_VOZ[codigo] || 'Não consegui ouvir. Tente de novo ou digite.';
    render();
  };

  // ---------- navegação ----------
  function irPara(nome) {
    if (nome === 'inicio') historico = [];
    else if (nome !== tela) historico.push(tela);
    if (nome !== 'registrar') rascunho = null;
    tela = nome;
    render();
  }

  function voltar() {
    const anterior = historico.pop() || 'inicio';
    if (anterior !== 'registrar') rascunho = null;
    tela = anterior;
    render();
  }

  function preencher(modelo, numero) {
    const fn = MODELOS[modelo];
    textoInicial = fn ? fn(numero) : '';
    rascunho = null;
    aviso = 'Troque o ___ pelo número, ou fale a frase toda.';
    irPara('registrar');
  }

  // ---------- regras ----------
  function processar(texto, origem) {
    rascunho = Parser.parse(texto, { potesKg: db.config.potesKg });
    rascunho.origem = origem;
    textoInicial = '';
    const fala = rascunho.faltando.length
      ? `Não consegui entender ${rascunho.faltando.join(' e ')}. ${rascunho.resumo}.`
      : `Entendi: ${rascunho.resumo}. Diga sim para salvar, ou corrija.`;
    falar(fala);
    render();
  }

  function salvarRascunho() {
    if (!rascunho) return;
    if (rascunho.faltando.length) {
      aviso = 'Ainda falta informar: ' + rascunho.faltando.join(' e ') + '.';
      return render();
    }
    const p = rascunho;
    const reg = {
      id: Store.novoId(),
      tipo: p.tipo,
      subtipo: p.subtipo,
      colmeia: p.colmeia,
      kg: p.kg,
      valor: p.valor,
      categoria: p.categoria,
      data: p.data,
      texto: p.texto,
      origem: p.origem,
      criadoEm: new Date().toISOString()
    };
    db.registros.push(reg);

    if (reg.colmeia) {
      let c = buscarColmeia(reg.colmeia);
      if (!c) {
        c = { id: Store.novoId(), numero: reg.colmeia, ultimaTrocaRainha: null };
        db.colmeias.push(c);
      }
      if (reg.tipo === 'manejo' && reg.subtipo === 'troca_rainha') {
        c.ultimaTrocaRainha = reg.data;
      }
    }

    salvar();
    rascunho = null;
    historico = [];
    tela = 'inicio';
    aviso = 'Anotado com sucesso.';
    falar('Anotado!' + (p.tipo === 'manejo' && p.subtipo === 'troca_rainha' ? ' Vou te lembrar de trocar a rainha daqui a um ano.' : ''));
    render();
  }

  function calculosAno() {
    const regs = db.registros.filter(doAno);
    const somaTipo = (lista, f) => lista.filter(f).reduce((s, r) => s + (r.valor || 0), 0);
    const receita = somaTipo(regs, (r) => r.tipo === 'venda');
    const coe = somaTipo(regs, (r) => r.tipo === 'despesa' || r.tipo === 'manejo');
    const maoObra = somaTipo(regs, (r) => r.tipo === 'despesa' && r.categoria === 'Mão de obra');
    const investimento = db.registros
      .filter((r) => r.tipo === 'investimento')
      .reduce((s, r) => s + (r.valor || 0), 0);
    const kgVendido = regs.filter((r) => r.tipo === 'venda').reduce((s, r) => s + (r.kg || 0), 0);

    const c = Finance.calcular({
      coe,
      receita,
      investimento,
      maoObra,
      colmeias: db.colmeias.length || 1,
      precoKg: db.config.precoKg,
      vidaUtil: db.config.vidaUtil,
      rerMensal: db.config.rerMensal
    });
    return { ...c, kgVendido, regsCount: regs.length };
  }

  function textoDinheiro(k) {
    const cfg = db.config;
    const falta = Math.max(0, k.peCotKg - k.kgVendido);
    return [
      `Este ano você gastou ${brl(k.coe)} com o dia a dia do apiário.`,
      `Contando o desgaste das caixas e o seu trabalho, o custo total é ${brl(k.cot)}.`,
      `Para não ficar no prejuízo, você precisa vender cerca de ${kg(k.peCotKg)} de mel por ano.`,
      `Isso dá cerca de ${Math.ceil(k.peCotKg / cfg.potesKg)} potes de ${Math.round(cfg.potesKg * 1000)} gramas.`,
      `Você já vendeu ${kg(k.kgVendido)}.`,
      falta > 0 ? `Faltam ${kg(falta)} para pagar tudo.` : 'Você já passou do ponto de equilíbrio.'
    ];
  }

  // ---------- telas ----------
  function telaInicio() {
    const lembretes = db.colmeias.filter(rainhaVencida).length;
    return `
      <h1>O que você quer fazer?</h1>
      <div class="grade">
        <button class="tile principal" data-go="registrar">
          <span class="emoji" aria-hidden="true">🎤</span><span>Registrar</span>
        </button>
        <button class="tile" data-go="apiario">
          <span class="emoji" aria-hidden="true">🐝</span>
          <span>Meu Apiário</span>
          ${lembretes ? `<small class="selo">${lembretes} rainha(s)</small>` : ''}
        </button>
        <button class="tile wide" data-go="dinheiro">
          <span class="emoji" aria-hidden="true">💰</span><span>Meu Dinheiro</span>
        </button>
      </div>
      <button class="link" data-go="ajustes">⚙️ Ajustes</button>`;
  }

  function telaRegistrar() {
    if (rascunho) return cardConfirmacao();
    const atalhos = [
      ['colheita', '🍯', 'Colheita'],
      ['venda', '🛒', 'Venda'],
      ['gasto', '💰', 'Gasto'],
      ['investimento', '🏗️', 'Compra'],
      ['rainha', '👑', 'Rainha'],
      ['suplemento', '🍬', 'Açúcar']
    ];
    return `
      <h1>Registrar</h1>
      <button class="mic" data-acao="falar" aria-label="Tocar para falar">🎤</button>
      <p class="dica">Toque no microfone e fale, ou escolha um atalho:</p>
      <div class="grade">
        ${atalhos.map(([m, e, n]) => `
          <button class="tile" data-modelo="${m}">
            <span class="emoji" aria-hidden="true">${e}</span><span>${n}</span>
          </button>`).join('')}
      </div>
      <form data-form="texto" class="campo">
        <label for="txt">Ou digite aqui:</label>
        <input id="txt" name="txt" autocomplete="off" value="${esc(textoInicial)}" placeholder="Ex.: gastei 50 reais com cera">
        <button class="grande" type="submit">Enviar</button>
      </form>`;
  }

  function cardConfirmacao() {
    const p = rascunho;
    const falta = p.faltando.length;
    return `
      <h1>Confirme</h1>
      <div class="card">
        <p class="resumo">${esc(p.resumo)}</p>
        ${falta
          ? `<p class="alerta">Falta informar: ${esc(p.faltando.join(' e '))}. Corrija abaixo.</p>`
          : '<p>Está certo?</p>'}
      </div>
      ${falta ? '' : `<button class="grande principal" data-acao="salvar">✅ Sim, salvar</button>`}
      <button class="grande" data-acao="ouvirResposta">🎤 Responder com voz</button>
      <form data-form="corrigir" class="campo">
        <label for="corr">Corrigir ou completar:</label>
        <input id="corr" name="corr" value="${esc(p.texto)}" autocomplete="off">
        <button class="grande" type="submit">Atualizar</button>
      </form>
      <button class="link" data-acao="cancelar">Cancelar</button>`;
  }

  function telaApiario() {
    const lista = [...db.colmeias].sort((a, b) => a.numero - b.numero);
    const cards = lista.length
      ? `<div class="grade">${lista.map((c) => `
          <button class="tile" data-colmeia="${c.numero}">
            <span class="emoji" aria-hidden="true">${rainhaVencida(c) ? '🟡' : '🟢'}</span>
            <span>Colmeia ${c.numero}</span>
            <small>${c.ultimaTrocaRainha ? 'Rainha ' + fmtData(c.ultimaTrocaRainha) : 'sem rainha registrada'}</small>
          </button>`).join('')}</div>`
      : '<p>Nenhuma colmeia ainda. Adicione abaixo.</p>';
    return `
      <h1>Meu Apiário</h1>
      <p>Total: <strong>${lista.length}</strong> colmeia(s). Toque em uma colmeia para ver as ações.</p>
      ${cards}
      <form data-form="colmeia" class="campo">
        <label for="num">Número da nova colmeia:</label>
        <input id="num" name="num" type="number" min="1" inputmode="numeric" required>
        <button class="grande principal" type="submit">Adicionar colmeia</button>
      </form>`;
  }

  function telaColmeia() {
    const c = buscarColmeia(colmeiaAtual);
    if (!c) return '<p>Colmeia não encontrada.</p>';
    const regs = db.registros.filter((r) => r.colmeia === c.numero).slice(-5).reverse();
    return `
      <h1>Colmeia ${c.numero}</h1>
      <p>${c.ultimaTrocaRainha ? 'Última troca de rainha: ' + fmtData(c.ultimaTrocaRainha) : 'Rainha: sem registro'}</p>
      <div class="grade">
        <button class="tile" data-modelo="rainha" data-num="${c.numero}">
          <span class="emoji" aria-hidden="true">👑</span><span>Troquei a rainha</span>
        </button>
        <button class="tile" data-modelo="suplemento" data-num="${c.numero}">
          <span class="emoji" aria-hidden="true">🍬</span><span>Dei açúcar</span>
        </button>
        <button class="tile wide" data-modelo="colheitaColmeia" data-num="${c.numero}">
          <span class="emoji" aria-hidden="true">🍯</span><span>Tirei mel desta colmeia</span>
        </button>
      </div>
      <h2>Últimos registros</h2>
      <ul class="lista">
        ${regs.length
          ? regs.map((r) => `<li class="item">${esc(r.texto)} <small>${fmtData(r.data)}</small></li>`).join('')
          : '<li>Nenhum registro ainda.</li>'}
      </ul>
      <button class="grande" data-acao="remover" data-num="${c.numero}">🗑️ Remover esta colmeia</button>`;
  }

  function telaDinheiro() {
    const k = calculosAno();
    if (k.regsCount === 0) {
      return `
        <h1>Meu Dinheiro</h1>
        <p>Ainda não há registros neste ano. Comece registrando uma colheita ou venda.</p>
        <button class="grande principal" data-go="registrar">🎤 Registrar agora</button>`;
    }
    const prog = k.peCotKg ? Math.min(1, k.kgVendido / k.peCotKg) : 0;
    const cheios = Math.round(prog * 20);
    const barra = '🍯'.repeat(cheios) + '⬜'.repeat(20 - cheios);
    const [cor, frase] = k.receita >= k.cot
      ? ['verde', 'Sobrou dinheiro depois de pagar tudo. 🎉']
      : k.receita >= k.coe
        ? ['amarelo', 'Cobriu o dia a dia, mas ainda não cobriu tudo.']
        : ['vermelho', 'Faltou dinheiro até para o dia a dia.'];
    return `
      <h1>Meu Dinheiro</h1>
      <div class="semaforo ${cor}" role="status">${frase}</div>
      <div class="card">
        <p class="potes" aria-label="${Math.round(prog * 100)} por cento do necessário já vendido">${barra}</p>
        <ul class="lista">${textoDinheiro(k).map((l) => `<li>${esc(l)}</li>`).join('')}</ul>
      </div>
      <button class="grande principal" data-acao="ouvirDinheiro">🔊 Ouvir resumo</button>
      <p><small>Números de ${new Date().getFullYear()}. Preço e tamanho do pote podem ser ajustados em Ajustes.</small></p>`;
  }

  function telaAjustes() {
    const c = db.config;
    return `
      <h1>Ajustes</h1>
      <form data-form="ajustes" class="campo">
        <label for="precoKg">Preço médio de venda do mel (R$ por kg)</label>
        <input id="precoKg" name="precoKg" type="number" step="0.01" min="0" value="${c.precoKg}">
        <label for="potesKg">Tamanho do pote (kg)</label>
        <input id="potesKg" name="potesKg" type="number" step="0.01" min="0.01" value="${c.potesKg}">
        <label for="vidaUtil">Vida útil das caixas (anos)</label>
        <input id="vidaUtil" name="vidaUtil" type="number" min="1" value="${c.vidaUtil}">
        <label for="rerMensal">Seu pró-labore mensal (R$)</label>
        <input id="rerMensal" name="rerMensal" type="number" min="0" value="${c.rerMensal}">
        <label><input type="checkbox" name="altoContraste" ${c.altoContraste ? 'checked' : ''}> Alto contraste</label>
        <button class="grande principal" type="submit">Salvar ajustes</button>
      </form>
      <button class="grande" data-acao="exportar">📤 Exportar backup (arquivo)</button>
      <button class="grande" data-acao="apagar">🗑️ Apagar todos os dados</button>`;
  }

  const TELAS = {
    inicio: telaInicio,
    registrar: telaRegistrar,
    apiario: telaApiario,
    colmeia: telaColmeia,
    dinheiro: telaDinheiro,
    ajustes: telaAjustes
  };

  function render() {
    const cabecalho = tela === 'inicio'
      ? ''
      : '<button class="voltar" data-acao="voltar">⬅️ Voltar</button>';
    $app.innerHTML = cabecalho +
      (TELAS[tela] || telaInicio)() +
      (aviso ? `<p class="aviso" role="status">${esc(aviso)}</p>` : '');
    aviso = '';
    const titulo = $app.querySelector('h1');
    if (titulo) {
      titulo.setAttribute('tabindex', '-1');
      titulo.focus();
    }
  }

  // ---------- eventos ----------
  function onClick(e) {
    const go = e.target.closest('[data-go]');
    if (go) return irPara(go.dataset.go);

    const colm = e.target.closest('[data-colmeia]');
    if (colm) {
      colmeiaAtual = parseInt(colm.dataset.colmeia, 10);
      return irPara('colmeia');
    }

    const mod = e.target.closest('[data-modelo]');
    if (mod) return preencher(mod.dataset.modelo, mod.dataset.num ? parseInt(mod.dataset.num, 10) : undefined);

    const btn = e.target.closest('[data-acao]');
    if (!btn) return;

    switch (btn.dataset.acao) {
      case 'voltar':
        voltar();
        break;

      case 'falar':
        ouvir(
          (texto) => processar(texto, 'voz'),
          erroVoz,
          () => { aviso = 'Ouvindo... fale agora.'; render(); }
        );
        break;

      case 'ouvirResposta':
        if (!rascunho) return;
        ouvir(
          (fala) => {
            const n = norm(fala);
            if (/\b(sim|salvar|isso|certo|ok)\b/.test(n)) return salvarRascunho();
            if (/\b(nao|cancelar|corrigir)\b/.test(n)) {
              aviso = 'Tudo bem. Corrija no campo abaixo.';
              return render();
            }
            processar(`${rascunho.texto} ${fala}`, rascunho.origem);
          },
          erroVoz,
          () => { aviso = 'Ouvindo sua resposta...'; render(); }
        );
        break;

      case 'salvar':
        salvarRascunho();
        break;

      case 'cancelar':
        rascunho = null;
        aviso = 'Cancelado.';
        render();
        break;

      case 'remover': {
        const n = parseInt(btn.dataset.num, 10);
        if (confirm(`Remover a colmeia ${n}? Os registros dela continuam guardados.`)) {
          db.colmeias = db.colmeias.filter((c) => c.numero !== n);
          salvar();
          aviso = `Colmeia ${n} removida.`;
          voltar();
        }
        break;
      }

      case 'ouvirDinheiro':
        falar(textoDinheiro(calculosAno()).join(' '));
        break;

      case 'exportar': {
        const blob = new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `apiario-backup-${Parser.dataISO(0)}.json`;
        a.click();
        URL.revokeObjectURL(a.href);
        break;
      }

      case 'apagar':
        if (confirm('Tem certeza? Isso apaga todos os registros e colmeias deste aparelho.')) {
          db = Store.vazio();
          salvar();
          historico = [];
          tela = 'inicio';
          aviso = 'Dados apagados.';
          render();
        }
        break;
    }
  }

  function onSubmit(e) {
    e.preventDefault();
    const f = e.target;
    switch (f.dataset.form) {
      case 'texto': {
        const v = f.txt.value.trim();
        if (v) processar(v, 'texto');
        break;
      }
      case 'corrigir': {
        const v = f.corr.value.trim();
        if (v) processar(v, rascunho ? rascunho.origem : 'texto');
        break;
      }
      case 'colmeia': {
        const n = parseInt(f.num.value, 10);
        if (!(n > 0)) break;
        if (buscarColmeia(n)) {
          aviso = 'Essa colmeia já existe.';
        } else {
          db.colmeias.push({ id: Store.novoId(), numero: n, ultimaTrocaRainha: null });
          salvar();
          aviso = `Colmeia ${n} adicionada.`;
        }
        render();
        break;
      }
      case 'ajustes': {
        db.config = {
          precoKg: numPositivo(f.precoKg.value, 4.25),
          potesKg: numPositivo(f.potesKg.value, 0.5),
          vidaUtil: numPositivo(f.vidaUtil.value, 5),
          rerMensal: numPositivo(f.rerMensal.value, 25),
          altoContraste: f.altoContraste.checked
        };
        salvar();
        document.body.classList.toggle('alto-contraste', db.config.altoContraste);
        aviso = 'Ajustes salvos.';
        render();
        break;
      }
    }
  }

  // ---------- início ----------
  document.body.classList.toggle('alto-contraste', !!db.config.altoContraste);
  document.addEventListener('click', onClick);
  document.addEventListener('submit', onSubmit);
  render();

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch((err) => console.warn('Service worker não registrado:', err));
  }
})();
