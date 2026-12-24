import { carregar, salvar } from './dados.js';
import { $, el, icone, medidor, numero, paraCampo, progresso } from './ui.js';
import { desenharPainel, limparDias } from './painel.js';
import { iniciarPerfil, desenharPerfil } from './perfil.js';
import { aplicarFinancas, desenharDinheiro } from './financas.js';
import { iniciarAcesso } from './acesso.js';

const PRAZOS = { curto: 'Curto', medio: 'Médio', longo: 'Longo' };
let metas = carregar(), aba = 'curto', editando = null, excluindo = null;

function desenhar() {
  aplicarFinancas(metas);
  desenharDinheiro();
  const feitas = metas.filter((m) => m.feita).length;
  const pct = metas.length ? Math.round((feitas / metas.length) * 100) : 0;
  $('contagem').textContent = `${feitas} de ${metas.length} metas alcançadas`;
  $('pct').textContent = pct + '%';
  $('arco').style.strokeDasharray = `${pct} 100`;
  [...$('segmentos').children].forEach((s, i) => {
    s.firstChild.style.width = Math.max(0, Math.min(100, (pct - i * 20) * 5)) + '%';
  });

  $('abas').replaceChildren(...Object.entries(PRAZOS).map(([chave, nome]) => {
    const b = el('button', { className: 'hud' }, icone(chave), `${nome} (${metas.filter((m) => m.prazo === chave).length})`);
    b.setAttribute('aria-pressed', chave === aba);
    b.onclick = () => { aba = chave; desenhar(); };
    return b;
  }));

  const visiveis = metas.filter((m) => m.prazo === aba);
  $('lista').replaceChildren(...(visiveis.length ? visiveis.map(item)
    : [el('li', { className: 'vazio', textContent: 'Nenhuma meta aqui ainda.' })]));
  desenharPainel(metas);
  desenharPerfil(metas);
}

function item(m) {
  const check = el('button', { className: 'check', textContent: m.feita ? '✓' : '' });
  check.setAttribute('aria-label', m.feita ? 'Desmarcar' : 'Concluir');
  check.onclick = () => {
    m.feita = !m.feita;
    m.feitaEm = m.feita ? new Date().toISOString() : null;
    persistir();
  };

  const meio = el('div', { className: 'meio' }, el('span', { className: 'nome', textContent: m.texto }));
  if (m.alvo && !m.feita) {
    const { p, resumo, falta } = progresso(m);
    meio.append(el('span', { className: 'info' }, `${p}% • ${resumo} • `, el('b', { textContent: falta })), medidor(p));
  }

  const editar = el('button', {}, icone('editar'));
  editar.setAttribute('aria-label', 'Editar');
  editar.onclick = () => abrirEditor(m);
  const apagar = el('button', {}, icone('lixo'));
  apagar.setAttribute('aria-label', 'Excluir');
  apagar.onclick = () => { excluindo = m.id; $('confirma').showModal(); };

  return el('li', { className: 'hud item' + (m.feita ? ' feita' : '') }, check, meio,
    el('div', { className: 'icones' }, editar, apagar));
}

function persistir() { salvar(metas); desenhar(); }

function abrirEditor(m) {
  editando = m?.id ?? null;
  $('tituloForm').textContent = m ? 'Editar meta' : 'Nova meta';
  $('texto').value = m?.texto ?? '';
  $('prazo').value = m?.prazo ?? aba;
  $('unidade').value = m?.unidade ?? '';
  $('alvo').value = paraCampo(m?.alvo);
  $('atual').value = paraCampo(m?.atual);
  $('fonte').value = m?.fonte ?? '';
  $('desde').value = m?.desde ?? new Date().toLocaleDateString('en-CA');
  ajustarFonte();
  $('erro').textContent = '';
  $('editor').showModal();
}

// meta automática não pede valor atual nem unidade
function ajustarFonte() {
  const fonte = $('fonte').value;
  $('atual').closest('label').hidden = $('unidade').closest('label').hidden = !!fonte;
  $('campoDesde').hidden = fonte !== 'faturamento' && fonte !== 'lucro';
}
$('fonte').onchange = ajustarFonte;
$('prazo').append(...Object.entries(PRAZOS).map(([value, textContent]) => el('option', { value, textContent })));
$('nova').onclick = () => abrirEditor();
$('cancelar').onclick = () => $('editor').close();
$('form').onsubmit = (e) => {
  e.preventDefault();
  const texto = $('texto').value.trim();
  const alvo = numero($('alvo').value), atual = numero($('atual').value);
  if (!texto) return void ($('erro').textContent = 'Escreva a meta.');
  if (![alvo, atual].every((v) => Number.isFinite(v) && v >= 0))
    return void ($('erro').textContent = 'Confira os números.');
  const fonte = $('fonte').value;
  if (fonte && !alvo) return void ($('erro').textContent = 'Meta automática precisa de um alvo em R$.');
  const dados = { texto, prazo: $('prazo').value, alvo, atual, unidade: fonte ? '' : $('unidade').value.trim(), fonte, desde: $('desde').value || new Date().toLocaleDateString('en-CA') };
  const existente = metas.find((m) => m.id === editando);
  if (existente) Object.assign(existente, dados);
  else metas.push({ id: Date.now().toString(36), feita: false, ...dados });
  aba = dados.prazo;
  $('editor').close();
  persistir();
};
$('nao').onclick = () => $('confirma').close();
$('sim').onclick = () => { metas = metas.filter((m) => m.id !== excluindo); $('confirma').close(); persistir(); };

$('menu').querySelectorAll('button').forEach((b) => {
  b.onclick = () => {
    const tela = b.dataset.tela;
    $('menu').querySelectorAll('button').forEach((o) => o.removeAttribute('aria-current'));
    b.setAttribute('aria-current', 'page');
    $('titulo').textContent = tela === 'Metas' ? 'MINHAS METAS' : tela.toUpperCase();
    $('telaPainel').hidden = tela !== 'Painel';
    $('telaMetas').hidden = tela !== 'Metas';
    $('telaPerfil').hidden = tela !== 'Perfil';
    desenhar();
    scrollTo(0, 0);
  };
});

iniciarPerfil({
  metas: () => metas,
  trocar: (novas) => { metas = novas; persistir(); },
  apagarTudo: () => { limparDias(); metas = []; persistir(); },
  atualizar: desenhar,
});
desenhar();
// atualiza data e tema quando o app volta para a tela
document.addEventListener('visibilitychange', () => { if (!document.hidden) desenhar(); });
try { navigator.serviceWorker?.register('sw.js').catch(() => {}); } catch {}
iniciarAcesso(desenhar);
