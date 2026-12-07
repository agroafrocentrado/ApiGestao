# ApiGestao
app para gestão de apiário 
# 🐝 Apiário — Gestão Simples (MVP)

App web (PWA) para gestão de apiário com registro por voz, baseado na cartilha
SEBRAE/SENAR *Gestão e Planejamento do Apiário*.

Este README é o manual do desenvolvedor. Se algo quebrar, comece pela seção
**"Resolução de problemas"**.

---

## 1. O que o MVP faz (e não faz)

| Faz | Não faz (ainda) |
|---|---|
| Registro por voz (pt-BR) ou texto | Integração com WhatsApp |
| Confirmação falada e visual antes de salvar | Login / contas de usuário |
| Cadastro de colmeias e lembrete de rainha (365 dias) | Sincronização entre aparelhos |
| Tela Meu Dinheiro: COE, COT, ponto de equilíbrio | Interpretação por IA (usa regras simples) |
| Alto contraste, texto grande, leitura em voz alta | Banco de dados na nuvem |
| Funciona offline depois da primeira abertura | Relatório em PDF/imagem |
| Backup em arquivo (exportar) | |

**Importante:** os dados ficam apenas no navegador de cada pessoa (localStorage).
Limpar os dados do navegador apaga tudo. Use o botão **Exportar backup** nos Ajustes.

---

## 2. Estrutura do projeto

| Arquivo | Responsabilidade | Quando mexer |
|---|---|---|
| `index.html` | Casca da página e ordem de carregamento dos scripts | Quase nunca |
| `css/style.css` | Aparência, tamanho de botões, alto contraste | Ajustes visuais |
| `js/storage.js` | Salvar e carregar dados (localStorage) | Mudar o formato dos dados |
| `js/parser.js` | **Interpreta a frase falada** (vira um registro) | Ensinar novas frases ou palavras |
| `js/finance.js` | **Fórmulas de COE, COT, ponto de equilíbrio** | Ajustar cálculos (sempre com teste) |
| `js/app.js` | Telas, eventos, voz, confirmação | Novas telas ou comportamento |
| `sw.js` | Cache offline (service worker) | Ao publicar uma atualização (ver seção 6) |
| `manifest.webmanifest` | Nome e ícone para "Instalar app" | Mudar nome ou cores |
| `tests/*.test.js` | Testes automatizados das regras | Sempre que mudar parser ou finance |

Regra de ouro: **antes de mudar uma regra, escreva um teste para o caso.** Assim você
descobre rapidamente se outra coisa quebrou.

---

## 3. Pré-requisitos

- **Git**: https://git-scm.com/downloads (teste com `git --version`)
- **Conta no GitHub**: https://github.com
- **Node.js 18 ou superior** (só para rodar os testes): https://nodejs.org (teste com `node --version`)
- **Editor de código**: recomendado VS Code
- **Navegador**: Google Chrome (Android ou desktop) para testar a voz

---

## 4. Rodar no seu computador

Na pasta do projeto:

```bash
python3 -m http.server 8000
```

Abra **http://localhost:8000** no Chrome.

O microfone funciona em `localhost` mesmo sem HTTPS. Em um celular, o microfone
exige HTTPS, por isso use o link do GitHub Pages para testar voz no celular.

Para parar o servidor: `Ctrl + C`.

---

## 5. Rodar os testes

```bash
npm test
```

Saída esperada: todos os testes com `ok`, e no final `fail 0`.

Se um teste falhar, a mensagem mostra o valor esperado e o recebido. Corrija a
regra ou, se a regra mudou de propósito, atualize o teste.

---

## 6. Publicar no GitHub Pages (passo a passo)

### 6.1 Criar o repositório no GitHub

1. Entre em https://github.com e clique em **+ > New repository**.
2. Nome: `apiario-app`.
3. Visibilidade: **Public** (no plano gratuito, o Pages só funciona em repositório público).
4. **Não** marque "Add a README" (o projeto já tem um).
5. Clique em **Create repository** e deixe a página aberta.

### 6.2 Enviar o código pelo terminal

Na pasta do projeto (substitua `SEU_USUARIO`):

```bash
git init -b main
git add .
git commit -m "MVP inicial do app de apiário"
git remote add origin https://github.com/SEU_USUARIO/apiario-app.git
git push -u origin main
```

Na primeira vez, o Git pode pedir identificação:

```bash
git config --global user.name "Seu Nome"
git config --global user.email "seu@email.com"
```

Se o `git push` pedir senha, use um **Personal Access Token** (GitHub > Settings >
Developer settings > Personal access tokens) no lugar da senha.

**Sem Git?** Na página do repositório, clique em **Add file > Upload files**, arraste
todos os arquivos (mantendo as pastas `css`, `js` e `tests`) e clique em **Commit changes**.

### 6.3 Ativar o GitHub Pages

1. No repositório, vá em **Settings > Pages**.
2. Em **Build and deployment > Source**, escolha **Deploy from a branch**.
3. Em **Branch**, escolha **main** e **/ (root)**. Clique em **Save**.
4. Aguarde de 1 a 3 minutos e atualize a página.
5. O endereço aparece no topo: `https://SEU_USUARIO.github.io/apiario-app/`

Abra esse link. O app deve aparecer.

### 6.4 Testar no celular

- **Android (Chrome):** abra o link > menu ⋮ > **Instalar app** (ou *Adicionar à tela inicial*).
- **iPhone (Safari):** abra o link > botão Compartilhar > **Adicionar à Tela de Início**.
  O reconhecimento de voz no iPhone é limitado. Se não funcionar, use a opção de digitar.
- Na primeira vez que tocar no microfone, **permita o uso do microfone**.

### 6.5 Publicar atualizações

Sempre que mudar o código:

```bash
git add .
git commit -m "descreva a mudança"
git push
```

**Obrigatório:** o app guarda uma cópia offline dos arquivos. Para que os usuários
recebam a versão nova, aumente o número da versão do cache em `sw.js`:

```js
const CACHE = 'apiario-v2';   // era v1: incremente sempre que publicar
```

Depois, faça commit e push de novo. Sem isso, os testes continuarão vendo a versão antiga.

---

## 7. Roteiro de teste de aceitação (manual)

Faça na ordem e marque cada item. Use dados fictícios.

- [ ] A tela inicial mostra exatamente 3 botões grandes: Registrar, Meu Apiário, Meu Dinheiro.
- [ ] **Registrar** > digite `Hoje colhi 20 quilos de mel` > aparece "Colheita de 20 quilos". Clique em **Sim, salvar**.
- [ ] Digite `Gastei 50 reais com cera` > salve > em **Meu Dinheiro**, o custo passa a mostrar R$ 50,00.
- [ ] Digite `Gastei com cera` (sem valor) > aparece "Falta informar: o valor pago" e o botão Salvar não aparece.
- [ ] **Meu Apiário** > adicione a colmeia `1`. Ela aparece com 🟡 (sem registro de rainha).
- [ ] Digite `Troquei a rainha da colmeia 1, custou 15 reais` > salve > a colmeia passa para 🟢.
- [ ] Digite `Vendi 10 potes de 500 gramas por 120 reais` > salve > em Meu Dinheiro, aparecem 5 kg vendidos.
- [ ] No celular (Chrome), toque no microfone e diga uma frase. O app mostra e lê a interpretação.
- [ ] Diga "sim" após a leitura: o registro é salvo pela voz.
- [ ] Em Ajustes, ative **Alto contraste**: as cores mudam e o texto continua legível.
- [ ] Em Ajustes, clique em **Exportar backup**: um arquivo `.json` é baixado.
- [ ] Desligue o Wi-Fi e recarregue a página: o app continua abrindo.

---

## 8. Resolução de problemas

Siga a ordem: **(1)** identifique o sintoma, **(2)** veja a causa provável,
**(3)** aplique a solução, **(4)** se persistir, use a seção 9 para investigar.

| Sintoma | Causa provável | Solução |
|---|---|---|
| Link do Pages dá erro 404 | Pages não ativado, branch errada ou arquivo fora da raiz | Settings > Pages: branch `main`, pasta `/ (root)`. Confirme que `index.html` está na raiz do repositório. |
| Página do Pages não atualiza após push | Cache do navegador ou do service worker | Aumente `CACHE` em `sw.js` e faça push. No Chrome: F12 > Application > Service Workers > **Unregister**, depois recarregue com `Ctrl+Shift+R`. |
| Tela em branco | Erro de JavaScript | Abra F12 > Console. A primeira mensagem vermelha indica o arquivo e a linha. |
| Botão do microfone não faz nada | Navegador sem suporte ou permissão negada | Veja a mensagem na tela. No Chrome: cadeado na barra de endereço > Microfone > Permitir. Use a opção de digitar se necessário. |
| Voz reconhece palavras erradas | Limite do reconhecimento | Corrija no campo de texto ou fale mais devagar e perto do celular. Para ensinar uma nova forma de falar, veja a seção 10. |
| Frase é entendida como "O que foi feito?" | Palavra-chave não reconhecida | Adicione a palavra em `tipoDe()` no `parser.js` e crie um teste (seção 10). |
| Valor ou kg saem errados | Número por extenso ou unidade não reconhecida | Rode `npm test`. Adicione o caso em `tests/parser.test.js`. |
| Dados sumiram | localStorage é por navegador e por endereço | Limpeza do navegador ou outro aparelho apaga/não mostra os dados. Use **Exportar backup** regularmente. Se o dado estava corrompido, o app guarda uma cópia com a chave `apiario.v1.backup-…` (veja no Console). |
| Meu Dinheiro mostra valores estranhos | Registros de outro ano ou sem categoria | Só entram registros do ano atual. Confira a data no card de confirmação. |
| `npm test` falha com "Cannot find module" | Caminho errado no teste | Confirme que os testes estão em `tests/` e que `js/parser.js` existe. |
| `npm test` não roda | Node ausente ou muito antigo | `node --version` deve mostrar 18 ou superior. |
| `git push` pede senha e recusa | Autenticação por senha não existe mais no GitHub | Use Personal Access Token (seção 6.2). |
| Pages publicado mas link sem CSS/JS | Caminhos absolutos (`/css/...`) | Use sempre caminhos relativos (`css/style.css`). O projeto já está assim. |
| Instalar app não aparece | Acesso sem HTTPS ou sem manifest válido | Use o link do Pages (HTTPS). Verifique `manifest.webmanifest` no navegador (F12 > Application > Manifest). |
| Funciona no PC, não no iPhone | Safari tem suporte limitado à voz | Teste a versão de texto. Anote o modelo e versão do iOS para investigar. |

---

## 9. Como investigar sozinho (caixa de ferramentas)

1. **Console (F12 > Console):** mostra erros em vermelho com arquivo e linha.
2. **Aba Network (F12 > Network):** mostra se algum arquivo deu 404. Recarregue a página e procure linhas vermelhas.
3. **Aba Application (F12 > Application):**
   - *Local Storage*: veja os dados salvos (chave `apiario.v1`).
   - *Service Workers*: veja se a versão está atualizada ou se há erro.
   - *Manifest*: confira o manifesto.
4. **Testar a lógica sem a interface:** rode `npm test`. Se a regra está certa nos testes, o problema é de tela ou de voz.
5. **Lighthouse (F12 > Lighthouse):** rode a categoria *Accessibility* para achar problemas de contraste e de rótulos.
6. **Ao pedir ajuda, envie:** o passo a passo para reproduzir, o navegador e versão, o aparelho, e o texto de erro do Console (print de tela).

---

## 10. Como mudar regras com segurança

**Ensinar uma nova frase ou palavra (parser):**
1. Em `js/parser.js`, edite `tipoDe()` (tipo do registro) ou `CATEGORIAS` (categoria de despesa).
2. Adicione um teste em `tests/parser.test.js`:
   ```js
   test('nova forma de falar', () => {
     const p = Parser.parse('Frase nova aqui 30 reais');
     assert.equal(p.tipo, 'despesa');
     assert.equal(p.valor, 30);
   });
   ```
3. Rode `npm test`. Só publique se tudo passar.

**Mudar fórmulas financeiras (finance):**
1. Em `js/finance.js`, altere a fórmula.
2. Atualize `tests/finance.test.js` com o novo resultado esperado e explique a mudança no commit.
3. Documente a fonte. A base é a cartilha SEBRAE/SENAR (ver nota abaixo).

**Mudar textos e telas (app.js):** procure a função da tela (`telaInicio`, `telaRegistrar`,
`telaApiario`, `telaDinheiro`, `telaAjustes`) e edite o HTML retornado.

**Nota sobre as fórmulas.** As fórmulas seguem a cartilha: COE é a soma dos custos do
ciclo; COT = COE + depreciação (valor ÷ vida útil) + encargos (33% da mão de obra) +
CSSR (2,2% da receita) + pró-labore + juros (8,75% a.a. sobre 50% do COE). O ponto de
equilíbrio é custo ÷ preço por kg. A cartilha tem uma inconsistência: no exemplo, os juros
aparecem como R$ 96,43 porque usam COE de R$ 2.204,00, mas o COE usado no restante do
exemplo é R$ 2.254,00. Com R$ 2.254,00, os juros são R$ 98,61. O código usa a fórmula
correta, e o teste documenta isso.

---

## 11. Roadmap (próximas etapas)

1. **Piloto:** 3 a 5 produtores testando com dados reais e feedback por áudio.
2. **Backend:** Supabase (banco e autenticação), com login por telefone (código por SMS ou WhatsApp).
3. **WhatsApp:** API oficial da Meta, áudio → transcrição → mesmo parser → confirmação por áudio.
4. **Relatórios:** imagem e PDF com emojis e pictogramas, enviados pelo WhatsApp.
5. **IA:** substituir parte das regras por um modelo de linguagem para frases mais livres, mantendo a confirmação obrigatória.

---

## Licença e créditos

Fórmulas e conceitos baseados em *Gestão e Planejamento do Apiário* (SEBRAE/SENAR-AR/SP/Agroafro Consultoria Tech).
Verifique os direitos de uso antes de publicar o conteúdo da cartilha em qualquer forma.