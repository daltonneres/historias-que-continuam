/* Funções compartilhadas — tudo fica salvo no navegador (localStorage), sem banco de dados. */
const DB = {
  CAMPANHA: 'hqc_campanha',
  SORTEIO: 'hqc_sorteio',
  PREMIOS: 'hqc_premios',
  GANHADORES: 'hqc_ganhadores',
  PATROCINADORES: 'hqc_patrocinadores',
  PIN: 'hqc_pin',

  ler(chave, padrao = []) {
    try {
      const v = localStorage.getItem(chave);
      return v ? JSON.parse(v) : padrao;
    } catch { return padrao; }
  },
  gravar(chave, valor) {
    try {
      localStorage.setItem(chave, JSON.stringify(valor));
      return true;
    } catch (e) {
      alert('Não foi possível salvar (o armazenamento do navegador pode estar cheio). Faça um backup no painel.');
      return false;
    }
  }
};

/* Senha do painel interno (pode ser trocada em Configurações) */
const PIN_PADRAO = '263246';
function pinAtual() { return DB.ler(DB.PIN, PIN_PADRAO); }

const GRUPO_DOADORES = 'Grupo dos Doadores';
const GRUPO_PROJETO = 'Projeto Histórias que Continuam';

function novoId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function soDigitos(s) { return (s || '').replace(/\D/g, ''); }

function formatarTelefone(valor) {
  const d = soDigitos(valor).slice(0, 11);
  if (d.length <= 2) return d.length ? '(' + d : '';
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

function telefoneValido(valor) {
  const d = soDigitos(valor);
  return d.length === 10 || d.length === 11;
}

function aplicarMascara(input) {
  input.addEventListener('input', () => { input.value = formatarTelefone(input.value); });
}

function nomeValido(nome) {
  return (nome || '').trim().replace(/\s+/g, ' ').length >= 3;
}

function limparNome(nome) {
  return (nome || '').trim().replace(/\s+/g, ' ');
}

function primeiroNome(nome) { return limparNome(nome).split(' ')[0]; }

function dataHora(iso) {
  return new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
}

function escapar(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/* Patrocinadores: os cadastrados no painel + os do arquivo assets/patrocinadores.js */
function listarPatrocinadores() {
  // id pelo nome (e não pela posição), para os prêmios não trocarem de patrocinador se a lista for reordenada
  const doArquivo = (window.PATROCINADORES_FIXOS || []).map(p => ({ id: 'fixo:' + p.nome, fixo: true, ...p }));
  return [...doArquivo, ...DB.ler(DB.PATROCINADORES)];
}

/* Faixa de patrocinadores rolando continuamente. Sem logo (ou logo que não carrega) = mostra só o nome. */
function renderizarPatrocinadores(elemento) {
  const lista = listarPatrocinadores();
  if (!elemento) return;
  if (!lista.length) { elemento.style.display = 'none'; return; }
  elemento.style.display = '';

  // "fundo": cor do cartão para logos que já vêm com fundo colorido (ex.: imagens quadradas do Instagram)
  // "subtitulo": mostra a logo ao lado do nome + subtítulo (ex.: brasão da cidade + nome + cargo)
  const cartao = p => p.subtitulo
    ? `<div class="patro com-texto" title="${escapar(p.nome)}">${p.logo ? `<img src="${escapar(p.logo)}" alt="">` : ''}
        <div><b>${escapar(p.nome)}</b><small>${escapar(p.subtitulo)}</small></div></div>`
    : `<div class="patro${p.fundo ? ' com-fundo' : ''}" title="${escapar(p.nome)}"${p.fundo ? ` style="background:${escapar(p.fundo)}"` : ''}>${p.logo
    ? `<img src="${escapar(p.logo)}" alt="${escapar(p.nome)}" onerror="this.replaceWith(Object.assign(document.createElement('span'),{textContent:this.alt}))">`
    : `<span>${escapar(p.nome)}</span>`}</div>`;

  // Repete a lista até encher a largura da tela; depois duplica para o loop não ter "pulo"
  const repeticoes = Math.max(1, Math.ceil(10 / lista.length));
  const metade = Array.from({ length: repeticoes }, () => lista.map(cartao).join('')).join('');
  const qtd = lista.length * repeticoes;

  elemento.innerHTML = `<h3>Patrocinadores</h3>
    <div class="faixa"><div class="trilho" style="--duracao:${qtd * 3}s">${metade}${metade}</div></div>`;
}

/* Funciona sem internet depois do primeiro acesso (só quando publicado em https) */
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
