import * as nuvem from './nuvem.js';
import { aplicar, saldo, somar } from './calculos.js';
import { codigo } from './script-gmail.js';
import { $, el, numero, paraCampo } from './ui.js';

const brl = (n) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const dia = (d) => new Date(d).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
const CACHE = 'metas-financas';
let conta = null, lista = [], redesenhar = () => {};
try { ({ conta, lista } = JSON.parse(localStorage.getItem(CACHE)) ?? { conta, lista }); } catch {}

export const aplicarFinancas = (metas) => aplicar(metas, conta, lista);

export function desenharDinheiro() {
  $('dinheiro').hidden = !conta;
  if (!conta) return;
  const inicioMes = new Date(); inicioMes.setDate(1); inicioMes.setHours(0, 0, 0, 0);
  const mes = somar(lista, inicioMes);
  $('saldo').textContent = brl(saldo(conta, lista));
  $('entradasMes').textContent = brl(mes.entradas);
  $('saidasMes').textContent = brl(mes.saidas);
  $('leitura').textContent = conta.ultima_leitura ? `E-mails lidos em ${dia(conta.ultima_leitura)}` : 'Gmail ainda não conectado';
}

function desenharMovimentos() {
  $('listaMov').replaceChildren(...(lista.length ? lista.slice(0, 100).map((t) => {
    const b = el('button', { textContent: t.ignorar ? 'Contar' : 'Ignorar' });
    b.onclick = async () => {
      b.disabled = true;
      try { await nuvem.ignorar(t.msg_id, !t.ignorar); await atualizar(); desenharMovimentos(); }
      catch { b.disabled = false; $('avisoMov').textContent = 'Sem conexão. Tente de novo.'; }
    };
    return el('li', { className: t.ignorar ? 'ignorada' : '' },
      el('div', {}, el('strong', { textContent: `${t.tipo === 'entrada' ? '+' : '−'} ${brl(Number(t.valor))}` }),
        el('small', { textContent: `${dia(t.quando)} • ${t.contraparte ?? 'sem nome'}` })), b);
  }) : [el('li', { textContent: 'Nenhuma movimentação ainda.' })]));
}

export async function atualizar() {
  [conta, lista] = await Promise.all([nuvem.conta(), nuvem.transacoes()]);
  localStorage.setItem(CACHE, JSON.stringify({ conta, lista }));
  redesenhar();
}

export function iniciarFinancas(aoMudar) {
  redesenhar = aoMudar;
  $('verMov').onclick = () => { $('avisoMov').textContent = ''; desenharMovimentos(); $('dMov').showModal(); };
  $('corrigir').onclick = () => { $('novoSaldo').value = paraCampo(saldo(conta, lista)); $('avisoSaldo').textContent = ''; $('dSaldo').showModal(); };
  $('formSaldo').onsubmit = async (e) => {
    e.preventDefault();
    const valor = numero($('novoSaldo').value);
    if (!Number.isFinite(valor)) return void ($('avisoSaldo').textContent = 'Confira o valor.');
    try { await nuvem.editarConta({ saldo_inicial: valor, saldo_em: new Date().toISOString() }); await atualizar(); $('dSaldo').close(); }
    catch { $('avisoSaldo').textContent = 'Não consegui salvar. Tente de novo.'; }
  };
  $('conectar').onclick = () => { $('codigo').value = ''; $('avisoGmail').textContent = ''; $('dGmail').showModal(); };
  $('gerar').onclick = async () => {
    const chave = Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) => b.toString(16).padStart(2, '0')).join('');
    const hash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(chave))), (b) => b.toString(16).padStart(2, '0')).join('');
    try { await nuvem.editarConta({ token_hash: hash }); } catch { return void ($('avisoGmail').textContent = 'Não consegui gerar. Tente de novo.'); }
    $('codigo').value = codigo(chave);
    try { await navigator.clipboard.writeText($('codigo').value); $('avisoGmail').textContent = 'Código copiado.'; }
    catch { $('codigo').select(); $('avisoGmail').textContent = 'Selecione o texto e copie.'; }
  };
  $('sair').onclick = () => { localStorage.removeItem(CACHE); nuvem.sair(); };
}
