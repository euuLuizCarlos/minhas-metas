import { $, el } from './ui.js';

const TAMANHOS = { pequeno: ['Pequenos', 0.8], medio: ['Médios', 1], grande: ['Grandes', 1.28] };

// icone: desenho que substitui a mira no app inteiro; enfeite: o que sobe no fundo
const TEMAS = {
  padrao: { nome: 'Padrão', neon: '#2dff8f', bg: '#020d08' },
  natal: { nome: 'Natal', data: true, neon: '#35e07a', acento: '#ff4d5e', bg: '#120407', enfeite: '❄',
    icone: '<path d="M12 2l5 7h-3l5 7h-4l3 4H6l3-4H5l5-7H7zM12 20v3"/>' },
  anonovo: { nome: 'Ano Novo', data: true, neon: '#ffd66b', acento: '#fff1c2', bg: '#050716', enfeite: '✦',
    icone: '<path d="M12 2v6M12 16v6M2 12h6M16 12h6M5 5l4 4M15 15l4 4M19 5l-4 4M9 15l-4 4"/>' },
  pascoa: { nome: 'Páscoa', data: true, neon: '#ff9ed2', acento: '#8ff0e0', bg: '#150a1c', enfeite: '🥚',
    icone: '<path d="M12 2c4 0 7 8 7 12a7 8 0 01-14 0c0-4 3-12 7-12zM5 12l3 3 4-3 4 3 3-3"/>' },
  halloween: { nome: 'Halloween', data: true, neon: '#ff8a1f', acento: '#b86bff', bg: '#0d0414', enfeite: '🦇',
    icone: '<path d="M12 6c8-3 12 4 9 11-2 5-6 4-9 3-3 1-7 2-9-3C0 10 4 3 12 6zM12 6c0-3 1-4 3-4M7 11l3 2H7zM17 11l-3 2h3zM7 16l3 1 2-1 2 1 3-1"/>' },
  carnaval: { nome: 'Carnaval', data: true, neon: '#ff4fd8', acento: '#ffd23f', bg: '#0b0620', enfeite: '🎊',
    icone: '<path d="M2 7c4-3 7 1 10 1s6-4 10-1c0 7-3 11-6 11-2 0-2-3-4-3s-2 3-4 3c-3 0-6-4-6-11zM6 11h3M15 11h3"/>' },
  junina: { nome: 'Festa Junina', data: true, neon: '#ffb02e', acento: '#ff5a36', bg: '#150904', enfeite: '✹',
    icone: '<path d="M12 2c1 5 6 6 6 11a6 6 0 01-12 0c0-3 2-4 3-6 0 2 1 3 2 3 1-3 0-5 1-8zM3 22l18-3M3 19l18 3"/>' },
  gelo: { nome: 'Azul Gelo', neon: '#3fd8ff', bg: '#020912' },
  synth: { nome: 'Roxo Synthwave', neon: '#c77dff', acento: '#ff5fa2', bg: '#0b0316' },
  alerta: { nome: 'Vermelho Alerta', neon: '#ff5468', bg: '#110305' },
  ouro: { nome: 'Ouro', neon: '#f5c542', bg: '#0d0a02' },
  mono: { nome: 'Branco Stealth', neon: '#e6edf3', bg: '#07090b' },
};

// Domingo de Páscoa (cálculo do calendário gregoriano)
function pascoa(ano) {
  const a = ano % 19, b = Math.floor(ano / 100), c = ano % 100;
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const n = h + l - 7 * Math.floor((a + 11 * h + 22 * l) / 451) + 114;
  return new Date(ano, Math.floor(n / 31) - 1, (n % 31) + 1);
}

export function temaDaData(hoje = new Date()) {
  const mes = hoje.getMonth() + 1, dia = hoje.getDate();
  // dias em relação à Páscoa, sem depender de horário
  const delta = Math.round((Date.UTC(hoje.getFullYear(), mes - 1, dia)
    - Date.UTC(hoje.getFullYear(), pascoa(hoje.getFullYear()).getMonth(), pascoa(hoje.getFullYear()).getDate())) / 864e5);
  if ((mes === 12 && dia >= 27) || (mes === 1 && dia <= 2)) return 'anonovo';
  if (mes === 12 && dia <= 26) return 'natal';
  if (delta >= -50 && delta <= -46) return 'carnaval'; // sábado à quarta de cinzas
  if (delta >= -7 && delta <= 0) return 'pascoa'; // semana santa
  if (mes === 6) return 'junina';
  if (mes === 10 && dia >= 25) return 'halloween';
  return null;
}

let miraPadrao, aplicado;

export function aplicarAparencia({ tema: escolhido, tamanho, automatico }) {
  const tema = (automatico && temaDaData()) || escolhido;
  const raiz = document.documentElement.style;
  const escala = (TAMANHOS[tamanho] ?? TAMANHOS.medio)[1];
  raiz.setProperty('--i', escala);
  raiz.setProperty('--pilha', escala > 1 ? 'column' : 'row'); // ícones grandes: editar e excluir empilhados
  if (tema === aplicado) return;
  aplicado = tema;
  const t = TEMAS[tema] ?? TEMAS.padrao;
  raiz.setProperty('--neon', t.neon);
  raiz.setProperty('--bg', t.bg);
  t.acento ? raiz.setProperty('--acento', t.acento) : raiz.removeProperty('--acento');
  document.querySelector('meta[name=theme-color]').content = t.bg;
  const mira = $('i-mira');
  miraPadrao ??= mira.innerHTML;
  mira.innerHTML = t.icone ?? miraPadrao;
  document.querySelectorAll('.particulas i').forEach((p) => {
    p.textContent = t.enfeite ?? '';
    p.classList.toggle('enfeite', !!t.enfeite);
  });
}

export function montarOpcoes(perfil, mudar) {
  const botao = (nome, ativo, mudanca, ...antes) => {
    const b = el('button', { type: 'button' }, ...antes, nome);
    b.setAttribute('aria-pressed', ativo);
    b.onclick = () => mudar(mudanca);
    return b;
  };
  $('tamanhos').replaceChildren(...Object.entries(TAMANHOS).map(([k, [nome]]) =>
    botao(nome, perfil.tamanho === k, { tamanho: k })));
  const emUso = (perfil.automatico && temaDaData()) || perfil.tema;
  $('automatico').checked = perfil.automatico;
  $('automatico').onchange = () => mudar({ automatico: $('automatico').checked });
  const grupo = (data) => Object.entries(TEMAS).filter(([, t]) => !!t.data === data).map(([k, t]) => {
    const cor = el('i');
    cor.style.background = `linear-gradient(135deg, ${t.neon} 50%, ${t.acento ?? t.bg} 50%)`;
    // escolher outro tema durante uma data desliga o automático
    const desliga = temaDaData() && temaDaData() !== k ? { automatico: false } : {};
    return botao(t.nome, emUso === k, { tema: k, ...desliga }, cor);
  });
  $('temasDatas').replaceChildren(...grupo(true));
  $('temasCores').replaceChildren(...grupo(false));
}
