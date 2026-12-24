import { carregarPerfil, salvarPerfil } from './dados.js';
import { $, el, icone } from './ui.js';
import { ativos, diasNaSemana } from './painel.js';
import { aplicarAparencia, montarOpcoes } from './temas.js';

let perfil = carregarPerfil(), app;

const NIVEIS = [[30, 'LENDA'], [15, 'ESTRATEGISTA'], [5, 'CONSTRUTOR'], [0, 'EXPLORADOR']];
const MEDALHAS = [
  { nome: 'Primeiro passo', icone: 'passo', como: 'Conclua sua primeira meta.', ganhou: (f) => f >= 1 },
  { nome: 'Foco total', icone: 'mira', como: 'Conclua 5 metas.', ganhou: (f) => f >= 5 },
  { nome: 'Constância', icone: 'agenda', como: 'Some 7 dias ativos no ritmo.', ganhou: () => ativos.length >= 7 },
];
const doisDigitos = (n) => String(n).padStart(2, '0');

export function desenharPerfil(metas) {
  const feitas = metas.filter((m) => m.feita).length;
  $('nomePerfil').textContent = perfil.nome;
  $('frase').textContent = perfil.frase;
  $('nivel').textContent = NIVEIS.find(([min]) => feitas >= min)[1];
  $('arcoPerfil').style.strokeDasharray = `${metas.length ? (feitas / metas.length) * 100 : 0} 100`;
  $('foto').hidden = !perfil.foto;
  $('semFoto').style.display = perfil.foto ? 'none' : '';
  if (perfil.foto) $('foto').src = perfil.foto;
  $('nMetas').textContent = doisDigitos(metas.length);
  $('nFeitas').textContent = doisDigitos(feitas);
  $('rFeitas').textContent = feitas === 1 ? 'CONCLUÍDA' : 'CONCLUÍDAS';
  $('nDias').textContent = doisDigitos(diasNaSemana());
  $('medalhas').replaceChildren(...MEDALHAS.map((m) => {
    const ok = m.ganhou(feitas);
    const b = el('button', { className: ok ? 'ganha' : '' },
      el('i', {}, icone('louros'), icone(m.icone)), el('span', { textContent: m.nome }));
    b.onclick = () => { $('dica').textContent = `${m.nome}: ${m.como} ${ok ? '✓ Conquistada' : 'Ainda bloqueada'}`; };
    return b;
  }));
  document.body.classList.toggle('parado', !perfil.animar);
  aplicarAparencia(perfil);
}

// Reduz a foto antes de guardar
async function reduzir(arquivo) {
  const img = await createImageBitmap(arquivo);
  const lado = Math.min(img.width, img.height);
  const tela = el('canvas', { width: 320, height: 320 });
  tela.getContext('2d').drawImage(img, (img.width - lado) / 2, (img.height - lado) / 2, lado, lado, 0, 0, 320, 320);
  return tela.toDataURL('image/jpeg', 0.85);
}

function lerBackup(texto) {
  const lista = JSON.parse(texto);
  const valida = (m) => m && typeof m.id === 'string' && typeof m.texto === 'string'
    && ['curto', 'medio', 'longo'].includes(m.prazo)
    && [m.alvo, m.atual].every((v) => v === undefined || Number.isFinite(v));
  if (!Array.isArray(lista) || !lista.every(valida)) throw new Error('formato');
  return lista;
}

function abrirEditar() {
  $('formPerfil').reset();
  $('campoNome').value = perfil.nome;
  $('campoFrase').value = perfil.frase;
  $('erroFoto').textContent = '';
  $('dEditar').showModal();
}

export function iniciarPerfil(acoes) {
  app = acoes;
  const opcoes = () => montarOpcoes(perfil, (mudanca) => {
    perfil = { ...perfil, ...mudanca };
    salvarPerfil(perfil);
    app.atualizar();
    opcoes();
  });
  const abrir = {
    editar: abrirEditar,
    lembretes: () => $('dLembretes').showModal(),
    aparencia: () => { $('animar').checked = perfil.animar; opcoes(); $('dAparencia').showModal(); },
    privacidade: () => { $('backup').value = ''; $('aviso').textContent = ''; $('apagarTudo').textContent = 'Apagar tudo'; $('dPrivacidade').showModal(); },
  };
  document.querySelectorAll('[data-painel]').forEach((b) => { b.onclick = abrir[b.dataset.painel]; });
  document.querySelectorAll('[data-fechar]').forEach((b) => { b.onclick = () => b.closest('dialog').close(); });
  $('lapis').onclick = $('avatar').onclick = abrirEditar;

  $('formPerfil').onsubmit = async (e) => {
    e.preventDefault();
    const nome = $('campoNome').value.trim();
    if (!nome) return;
    const novo = { ...perfil, nome, frase: $('campoFrase').value.trim() };
    const arquivo = $('campoFoto').files[0];
    try { if (arquivo) novo.foto = await reduzir(arquivo); }
    catch { return void ($('erroFoto').textContent = 'Não consegui abrir essa imagem.'); }
    perfil = novo;
    if (!salvarPerfil(perfil)) return void ($('erroFoto').textContent = 'O navegador não deixou salvar.');
    $('dEditar').close();
    app.atualizar();
  };
  $('animar').onchange = () => { perfil.animar = $('animar').checked; salvarPerfil(perfil); app.atualizar(); };

  $('copiar').onclick = async () => {
    $('backup').value = JSON.stringify(app.metas());
    try { await navigator.clipboard.writeText($('backup').value); $('aviso').textContent = 'Backup copiado.'; }
    catch { $('backup').select(); $('aviso').textContent = 'Selecione o texto e copie.'; }
  };
  $('restaurar').onclick = () => {
    try { app.trocar(lerBackup($('backup').value)); $('aviso').textContent = 'Metas restauradas.'; }
    catch { $('aviso').textContent = 'Backup inválido. Nada foi alterado.'; }
  };
  // exige dois toques
  $('apagarTudo').onclick = () => {
    if ($('apagarTudo').textContent === 'Apagar tudo') return void ($('apagarTudo').textContent = 'Toque de novo para confirmar');
    perfil = { ...perfil, nome: 'Luiz', foto: '' };
    salvarPerfil(perfil);
    app.apagarTudo();
    $('dPrivacidade').close();
  };
}
