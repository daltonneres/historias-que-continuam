/* Funções comuns das páginas internas (Painel dos Grupos e Painel do Sorteio). */
const $ = id => document.getElementById(id);

/* ---------- Acesso por PIN (vale para todas as páginas internas, até fechar o navegador) ---------- */
function protegerPagina(aoEntrar) {
  const painel = $('painel');
  if (sessionStorage.getItem('hqc_logado')) { painel.style.display = ''; aoEntrar(); return; }

  painel.style.display = 'none';
  const login = document.createElement('div');
  login.className = 'cartao login';
  login.innerHTML = `
    <div class="centro"><img src="assets/logo.png" alt="" style="width:140px"></div>
    <h2 class="centro">${document.title.split(' — ')[0]}</h2>
    <label for="pin">Senha</label>
    <input type="password" id="pin" inputmode="numeric" maxlength="12">
    <p class="erro" id="erro-pin"></p>
    <div class="botoes">
      <button class="secundario" onclick="location.href='index.html'">← Formulário</button>
      <button class="grande" id="btn-entrar">Entrar</button>
    </div>`;
  document.body.prepend(login);

  const entrar = () => {
    if ($('pin').value === pinAtual()) {
      sessionStorage.setItem('hqc_logado', '1');
      login.remove();
      painel.style.display = '';
      aoEntrar();
    } else { $('erro-pin').textContent = 'Senha incorreta.'; }
  };
  $('btn-entrar').onclick = entrar;
  $('pin').addEventListener('keydown', e => { if (e.key === 'Enter') entrar(); });
  $('pin').focus();
}

// Sair: fecha o acesso e volta para o formulário (o tablet fica pronto para o público)
function sair() { sessionStorage.removeItem('hqc_logado'); location.href = 'index.html'; }

/* ---------- Abas ---------- */
function ativarAbas(aoTrocar) {
  document.querySelectorAll('.abas button').forEach(b => b.addEventListener('click', () => {
    document.querySelectorAll('.abas button').forEach(x => x.classList.toggle('ativa', x === b));
    document.querySelectorAll('.aba').forEach(a => a.classList.toggle('ativa', a.id === 'aba-' + b.dataset.aba));
    if (aoTrocar) aoTrocar();
  }));
}

/* ---------- Utilidades ---------- */
function excluirItem(chave, id, depois) {
  if (!confirm('Confirma a exclusão?')) return;
  DB.gravar(chave, DB.ler(chave).filter(x => x.id !== id));
  depois();
}

function limparDados(chave, descricao, depois) {
  if (prompt(`Isso vai apagar ${descricao}. Para confirmar, digite APAGAR:`) !== 'APAGAR') return;
  DB.gravar(chave, []);
  depois();
}

function baixarCSV(nomeArquivo, cabecalho, linhas) {
  const esc = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
  const csv = '﻿' + [cabecalho, ...linhas].map(l => l.map(esc).join(';')).join('\r\n');
  baixar(nomeArquivo, csv, 'text/csv;charset=utf-8');
}

function baixar(nome, conteudo, tipo) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([conteudo], { type: tipo }));
  a.download = nome;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function copiarTelefones(lista) {
  const tels = lista.map(r => '+55' + soDigitos(r.telefone));
  if (!tels.length) return alert('Nenhum telefone na lista.');
  navigator.clipboard.writeText(tels.join('\n'))
    .then(() => alert(tels.length + ' telefone(s) copiado(s).'))
    .catch(() => prompt('Copie os telefones:', tels.join(', ')));
}

/* ---------- Backup (sempre de TODOS os dados: grupos + sorteio) ---------- */
function exportarBackup() {
  const dados = {};
  [DB.CAMPANHA, DB.SORTEIO, DB.PREMIOS, DB.GANHADORES, DB.PATROCINADORES].forEach(k => dados[k] = DB.ler(k));
  const hoje = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
  baixar(`backup-historias-que-continuam-${hoje}.json`, JSON.stringify(dados, null, 2), 'application/json');
}

function importarBackup(arquivo, depois) {
  const leitor = new FileReader();
  leitor.onload = () => {
    try {
      const dados = JSON.parse(leitor.result);
      // Pessoas: junta sem duplicar telefone
      [DB.CAMPANHA, DB.SORTEIO].forEach(k => {
        const atual = DB.ler(k);
        const tels = new Set(atual.map(x => soDigitos(x.telefone)));
        (dados[k] || []).forEach(x => { if (!tels.has(soDigitos(x.telefone))) { atual.push(x); tels.add(soDigitos(x.telefone)); } });
        DB.gravar(k, atual);
      });
      // Prêmios e patrocinadores: junta sem duplicar id
      [DB.PREMIOS, DB.PATROCINADORES].forEach(k => {
        const atual = DB.ler(k);
        const ids = new Set(atual.map(x => x.id));
        (dados[k] || []).forEach(x => { if (!ids.has(x.id)) atual.push(x); });
        DB.gravar(k, atual);
      });
      const g = DB.ler(DB.GANHADORES);
      (dados[DB.GANHADORES] || []).forEach(x => {
        if (!g.some(y => y.premioId === x.premioId && soDigitos(y.telefone) === soDigitos(x.telefone))) g.push(x);
      });
      DB.gravar(DB.GANHADORES, g);
      alert('Backup importado com sucesso.');
      depois();
    } catch { alert('Arquivo de backup inválido.'); }
  };
  leitor.readAsText(arquivo);
}

function trocarPin(input) {
  const p = input.value.trim();
  if (p.length < 4) return alert('A senha precisa ter pelo menos 4 caracteres.');
  DB.gravar(DB.PIN, p);
  input.value = '';
  alert('Senha alterada (vale para todo o painel interno).');
}

/* Bloco de Configurações igual nos dois painéis */
function montarConfiguracoes(elemento, botoesLimpar, depois) {
  elemento.innerHTML = `
    <div class="painel">
      <h2>Backup dos dados</h2>
      <p>Os dados ficam salvos <b>apenas neste navegador, neste computador</b>. O backup leva tudo (grupos e sorteio). Faça com frequência — e antes de limpar o histórico do navegador.</p>
      <div class="botoes">
        <button id="cfg-backup">Baixar backup (.json)</button>
        <label class="botao secundario" style="margin:0;background:#e6f1e3;color:var(--verde-escuro)">
          Restaurar / juntar backup <input type="file" id="cfg-arquivo" accept=".json" style="display:none">
        </label>
      </div>
      <p class="dica">“Restaurar / juntar” soma os cadastros do arquivo aos que já existem (sem duplicar telefones) — use para juntar os dados de outro computador/tablet.</p>
    </div>
    <div class="painel">
      <h2>Trocar senha</h2>
      <div class="linha-form">
        <div><label for="cfg-pin">Nova senha</label><input type="password" id="cfg-pin" inputmode="numeric" maxlength="12"></div>
        <button id="cfg-salvar-pin">Salvar senha</button>
      </div>
    </div>
    <div class="painel">
      <h2>Limpar dados</h2>
      <div class="botoes" id="cfg-limpar"></div>
    </div>`;
  $('cfg-backup').onclick = exportarBackup;
  $('cfg-arquivo').onchange = e => { if (e.target.files[0]) importarBackup(e.target.files[0], depois); e.target.value = ''; };
  $('cfg-salvar-pin').onclick = () => trocarPin($('cfg-pin'));
  botoesLimpar.forEach(([texto, chave, descricao]) => {
    const b = document.createElement('button');
    b.className = 'perigo';
    b.textContent = texto;
    b.onclick = () => limparDados(chave, descricao, depois);
    $('cfg-limpar').appendChild(b);
  });
}
