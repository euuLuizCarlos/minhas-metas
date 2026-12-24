// Tela de entrada e primeira sincronização
import * as nuvem from './nuvem.js';
import { carregar, salvar, salvarDias } from './dados.js';
import { atualizar, iniciarFinancas } from './financas.js';
import { $ } from './ui.js';

// Na primeira vez, sobe as metas sem o progresso de exemplo
function limparExemplos() {
  const metas = carregar();
  for (const m of metas) {
    if (m.id === 'e1') Object.assign(m, { fonte: 'saldo', atual: 0 });
    if (m.id === 'e3' && m.atual === 7) Object.assign(m, { alvo: 0, atual: 0, unidade: '' });
    if (m.id === 'e2') m.feitaEm = null;
  }
  salvar(metas);
  salvarDias([]);
}

function pedirLogin() {
  const d = $('dEntrar');
  d.oncancel = (e) => e.preventDefault();
  d.showModal();
  const tentar = async (acao) => {
    const email = $('email').value.trim(), senha = $('senha').value;
    if (!email || senha.length < 8) return void ($('avisoEntrar').textContent = 'Informe o e-mail e uma senha de 8 caracteres ou mais.');
    $('avisoEntrar').textContent = 'Aguarde...';
    try {
      await acao(email, senha);
      if (nuvem.sessao()) location.reload();
      else $('avisoEntrar').textContent = 'Conta criada. Confirme pelo link no seu e-mail e depois toque em Entrar.';
    } catch (e) { $('avisoEntrar').textContent = e.message; }
  };
  $('formEntrar').onsubmit = (e) => { e.preventDefault(); tentar(nuvem.entrar); };
  $('criar').onclick = () => tentar(nuvem.cadastrar);
}

export async function iniciarAcesso(redesenhar) {
  iniciarFinancas(redesenhar);
  if (!nuvem.sessao()) return pedirLogin();
  const puxar = async () => {
    try {
      if (await nuvem.sincronizar(limparExemplos)) return void location.reload();
      await atualizar();
    } catch {} // sem internet: segue com a última cópia
  };
  document.addEventListener('visibilitychange', () => { if (!document.hidden) puxar(); });
  addEventListener('online', puxar);
  await puxar();
}
