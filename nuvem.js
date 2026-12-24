// Conversa com o Supabase. A chave abaixo é pública; quem protege os dados são as regras do banco.
export const URL_API = 'https://mlzleojmvybzvoihxsqa.supabase.co';
export const CHAVE_API = 'sb_publishable_c_lsJQxO6ekQx_XENWhHRg_Pocr4q8O';

const SESSAO = 'metas-sessao';
const SUJO = 'metas-pendente';
const ITENS = { metas: 'minhas-metas-v1', dias: 'minhas-metas-dias-v1', perfil: 'minhas-metas-perfil-v1' };

const ler = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
export const sessao = () => ler(SESSAO);
export const sair = () => { [SESSAO, SUJO, ...Object.values(ITENS)].forEach((k) => localStorage.removeItem(k)); location.reload(); };

async function chamar(caminho, { metodo = 'GET', corpo, token, headers = {} } = {}) {
  const r = await fetch(URL_API + caminho, {
    method: metodo,
    headers: { apikey: CHAVE_API, 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }), ...headers },
    body: corpo && JSON.stringify(corpo),
  });
  const texto = await r.text();
  const dados = texto ? JSON.parse(texto) : null;
  if (!r.ok) throw Object.assign(new Error(dados?.msg || dados?.error_description || dados?.message || `Erro ${r.status}`), { status: r.status });
  return dados;
}

function guardar(s) {
  localStorage.setItem(SESSAO, JSON.stringify({ token: s.access_token, renovar: s.refresh_token, expira: Date.now() + (s.expires_in - 60) * 1000, id: s.user.id }));
}

export async function entrar(email, senha) {
  guardar(await chamar('/auth/v1/token?grant_type=password', { metodo: 'POST', corpo: { email, password: senha } }));
}
export async function cadastrar(email, senha) {
  const r = await chamar('/auth/v1/signup', { metodo: 'POST', corpo: { email, password: senha } });
  if (r.access_token) guardar(r);
}

async function api(caminho, opcoes = {}) {
  let s = sessao();
  if (!s) throw new Error('Sem sessão');
  if (Date.now() > s.expira) {
    try {
      guardar(await chamar('/auth/v1/token?grant_type=refresh_token', { metodo: 'POST', corpo: { refresh_token: s.renovar } }));
    } catch (e) {
      if (e.status === 400 || e.status === 401) { localStorage.removeItem(SESSAO); location.reload(); }
      throw e;
    }
    s = sessao();
  }
  return chamar('/rest/v1/' + caminho, { ...opcoes, token: s.token });
}

const local = () => Object.fromEntries(Object.entries(ITENS).map(([nome, k]) => [nome, ler(k)]));

export async function enviar() {
  await api('estado?on_conflict=user_id', {
    metodo: 'POST', headers: { Prefer: 'resolution=merge-duplicates' },
    corpo: { user_id: sessao().id, dados: local(), atualizado_em: new Date().toISOString() },
  });
  localStorage.removeItem(SUJO);
}

let espera;
export function mudou() {
  if (!sessao()) return;
  localStorage.setItem(SUJO, '1');
  clearTimeout(espera);
  espera = setTimeout(() => enviar().catch(() => {}), 800);
}

// Devolve true quando trouxe algo novo da nuvem e a tela precisa recarregar
export async function sincronizar(primeiraVez) {
  if (localStorage.getItem(SUJO)) { await enviar(); return false; }
  const [linha] = await api('estado?select=dados');
  if (!linha) { primeiraVez(); await enviar(); return true; }
  let trocou = false;
  for (const [nome, k] of Object.entries(ITENS)) {
    const valor = linha.dados[nome];
    if (valor != null && JSON.stringify(valor) !== JSON.stringify(ler(k))) { localStorage.setItem(k, JSON.stringify(valor)); trocou = true; }
  }
  return trocou;
}

export const conta = async () => (await api('conta?select=saldo_inicial,saldo_em,ultima_leitura'))[0];
export const editarConta = (campos) => api(`conta?user_id=eq.${sessao().id}`, { metodo: 'PATCH', corpo: campos });
export async function transacoes() {
  const todas = [];
  for (let i = 0; ; i += 1000) {
    const parte = await api(`transacoes?select=msg_id,tipo,valor,quando,contraparte,ignorar&order=quando.desc,msg_id&limit=1000&offset=${i}`);
    todas.push(...parte);
    if (parte.length < 1000) return todas;
  }
}
export const ignorar = (msgId, valor) => api(`transacoes?msg_id=eq.${encodeURIComponent(msgId)}`, { metodo: 'PATCH', corpo: { ignorar: valor } });
