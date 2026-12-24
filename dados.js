import { mudou } from './nuvem.js';
// Única parte que sabe onde os dados ficam. Trocar aqui para usar um banco.
const CHAVE = 'minhas-metas-v1';

const exemplos = [
  { id: 'e1', prazo: 'curto', texto: 'Primeiros 20k na conta', alvo: 20000, atual: 12563.65, feita: false },
  { id: 'e2', prazo: 'curto', texto: 'Abrir meu MEI', feita: true, feitaEm: '2026-12-23T18:42' },
  { id: 'e3', prazo: 'curto', texto: 'Voltar a treinar de forma constante', alvo: 20, atual: 7, unidade: 'treinos', feita: false },
  { id: 'e4', prazo: 'medio', texto: 'Mobiliar minha casa', feita: false },
  { id: 'e5', prazo: 'longo', texto: 'Premiação de 100K da Hotmart', feita: false },
];

// Quem já abriu a versão anterior ganha os campos novos nos exemplos
function completar(m) {
  const ex = exemplos.find((e) => e.id === m.id && e.texto === m.texto);
  if (ex?.unidade && m.alvo === undefined) Object.assign(m, { alvo: ex.alvo, atual: ex.atual, unidade: ex.unidade });
  if (ex?.feitaEm && m.feita && m.feitaEm === undefined) m.feitaEm = ex.feitaEm;
  return m;
}

export function carregar() {
  try {
    const salvo = JSON.parse(localStorage.getItem(CHAVE));
    if (Array.isArray(salvo)) return salvo.map(completar);
  } catch {}
  return structuredClone(exemplos);
}

export function salvar(metas) {
  try { localStorage.setItem(CHAVE, JSON.stringify(metas)); mudou(); } catch {}
}

const CHAVE_PERFIL = 'minhas-metas-perfil-v1';
const perfilPadrao = { nome: 'Luiz', frase: 'Sua jornada, no seu ritmo', foto: '', animar: true, tema: 'padrao', tamanho: 'medio', automatico: true };

export function carregarPerfil() {
  try { return { ...perfilPadrao, ...JSON.parse(localStorage.getItem(CHAVE_PERFIL)) }; } catch {}
  return { ...perfilPadrao };
}

// Devolve false quando o navegador não deixa guardar
export function salvarPerfil(perfil) {
  try { localStorage.setItem(CHAVE_PERFIL, JSON.stringify(perfil)); mudou(); return true; } catch { return false; }
}

const CHAVE_DIAS = 'minhas-metas-dias-v1';

export function carregarDias(exemplo) {
  try {
    const salvo = JSON.parse(localStorage.getItem(CHAVE_DIAS));
    if (Array.isArray(salvo)) return salvo;
  } catch {}
  return exemplo;
}

export function salvarDias(dias) {
  try { localStorage.setItem(CHAVE_DIAS, JSON.stringify(dias)); mudou(); } catch {}
}
