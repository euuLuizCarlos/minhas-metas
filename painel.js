import { carregarDias, salvarDias, carregarPerfil } from './dados.js';
import { $, el, icone, medidor, progresso } from './ui.js';

const SEMANA = ['SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB', 'DOM'];
export const diasNaSemana = () => diasDaSemana().filter((d) => ativos.includes(chaveDia(d))).length;
export const limparDias = () => { ativos = []; salvarDias(ativos); };
const chaveDia = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const curto = (d) => `${d.getDate()} ${d.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '')}`.toUpperCase();

function diasDaSemana() {
  const hoje = new Date();
  const segunda = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() - ((hoje.getDay() + 6) % 7));
  return SEMANA.map((_, i) => new Date(segunda.getFullYear(), segunda.getMonth(), segunda.getDate() + i));
}

// Exemplo da primeira abertura: os dias já passados, até três
const hojeChave = chaveDia(new Date());
export let ativos = carregarDias(diasDaSemana().map(chaveDia).filter((d) => d < hojeChave).slice(0, 3));

const quando = (m) => {
  if (!m.feitaEm) return 'Data não registrada';
  const d = new Date(m.feitaEm);
  return `${curto(d)} ${d.getFullYear()} • ${d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;
};

function ritmo() {
  const dias = diasDaSemana();
  const total = dias.filter((d) => ativos.includes(chaveDia(d))).length;
  $('ativos').replaceChildren(icone('agenda'), `${total} ${total === 1 ? 'dia ativo' : 'dias ativos'}`);
  $('semana').replaceChildren(...dias.map((d, i) => {
    const chave = chaveDia(d), ativo = ativos.includes(chave);
    const b = el('button', { disabled: chave > chaveDia(new Date()) }, el('span', { textContent: SEMANA[i] }),
      el('i', {}, ...(ativo ? [icone('check')] : [])));
    b.setAttribute('aria-pressed', ativo);
    b.setAttribute('aria-label', `${SEMANA[i]} ${curto(d)}`);
    b.onclick = () => {
      ativos = ativo ? ativos.filter((x) => x !== chave) : [...ativos, chave];
      salvarDias(ativos);
      ritmo();
    };
    return b;
  }));
}

export function desenharPainel(metas) {
  const agora = new Date(), h = agora.getHours();
  $('ola').textContent = `${h >= 5 && h < 12 ? 'Bom dia' : h >= 12 && h < 18 ? 'Boa tarde' : 'Boa noite'}, ${carregarPerfil().nome}`;
  $('hoje').textContent = `${agora.toLocaleDateString('pt-BR', { weekday: 'long' }).toUpperCase()}, ${curto(agora)}`;

  const feitas = metas.filter((m) => m.feita);
  $('pContagem').textContent = `${feitas.length} de ${metas.length} metas concluídas`;
  // o anel é uma cópia do que já existe na aba Metas
  const anel = document.querySelector('.resumo .anel').cloneNode(true);
  anel.querySelectorAll('[id]').forEach((n) => { n.setAttribute('class', n.id); n.removeAttribute('id'); });
  $('pAnel').replaceChildren(...anel.childNodes);

  const andamento = metas.filter((m) => !m.feita && m.alvo).slice(0, 2);
  $('andamento').replaceChildren(...(andamento.length ? andamento.map((m) => {
    const { p, resumo, falta } = progresso(m);
    const meio = el('div', { className: 'meio' }, el('span', { className: 'nome', textContent: m.texto }),
      el('span', { className: 'info', textContent: resumo }));
    if (!m.unidade) meio.append(el('span', { className: 'info' }, el('b', { textContent: falta })));
    return el('li', { className: 'hud alvo' },
      el('div', { className: 'hud emblema' }, icone(m.unidade ? 'pulso' : 'moedas')),
      meio, el('span', { className: 'hud selo', textContent: p + '%' }), medidor(p));
  }) : [el('li', { className: 'vazio', textContent: 'Adicione um alvo a uma meta para acompanhar aqui.' })]));

  ritmo();

  const ordem = [...feitas].sort((a, b) => new Date(b.feitaEm || 0) - new Date(a.feitaEm || 0));
  const ultima = ordem[0];
  $('conquista').replaceChildren(...(ultima ? [icone('trofeu'), el('div', {},
    el('strong', { textContent: ultima.texto }), el('span', {}, icone('agenda'), quando(ultima)))]
    : [el('p', { className: 'vazio', textContent: 'Sua primeira conquista vai aparecer aqui.' })]));
  $('listaHistorico').replaceChildren(...(ordem.length ? ordem.map((m) =>
    el('li', {}, el('strong', { textContent: m.texto }), el('small', { textContent: quando(m) })))
    : [el('li', { textContent: 'Nada concluído ainda.' })]));
}

$('verHistorico').onclick = () => $('historico').showModal();
$('fecharHistorico').onclick = () => $('historico').close();
