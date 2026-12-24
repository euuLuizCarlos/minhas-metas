export const $ = (id) => document.getElementById(id);
const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

// Aceita "20.000,00", "20000" e "R$ 1.500"
export const numero = (s) => {
  const t = s.replace(/[R$\s.]/g, '').replace(',', '.');
  return t === '' ? 0 : Number(t);
};
export const paraCampo = (n) => n ? n.toLocaleString('pt-BR', { maximumFractionDigits: 2 }) : '';

export function el(tag, props = {}, ...filhos) {
  const n = Object.assign(document.createElement(tag), props);
  n.append(...filhos);
  return n;
}

export function icone(nome) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg'), use = document.createElementNS(ns, 'use');
  svg.setAttribute('class', 'ico');
  use.setAttribute('href', '#i-' + nome);
  svg.append(use);
  return svg;
}

// Barra chanfrada; a largura do preenchimento vem em %
export function medidor(p) {
  const barra = el('div', { className: 'barra' }, el('i'));
  barra.firstChild.style.width = p + '%';
  return barra;
}

export function progresso(m) {
  const atual = m.atual || 0;
  const resto = Math.max(0, m.alvo - atual);
  const f = (n) => m.unidade ? n.toLocaleString('pt-BR') : brl.format(n);
  return {
    p: Math.max(0, Math.min(100, Math.floor((atual / m.alvo) * 100))),
    resumo: `${f(atual)} de ${f(m.alvo)}${m.unidade ? ' ' + m.unidade : ''}`,
    falta: `Faltam ${f(resto)}${m.unidade ? ' ' + m.unidade : ''}`,
  };
}
