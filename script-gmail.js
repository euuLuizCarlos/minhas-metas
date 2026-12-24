// Gera o código que o dono cola no Google Apps Script
import { URL_API, CHAVE_API } from './nuvem.js';

export const codigo = (chave) => `// Minhas Metas: lê os e-mails de transferência do Nubank e envia para o app.
const CHAVE_SECRETA = '${chave}';
const REMETENTE = 'todomundo@nubank.com.br';
const ASSUNTOS = {
  'Você recebeu uma transferência pelo Pix': 'entrada',
  'Transferência realizada com sucesso': 'saida',
};

function extrair(assunto, texto) {
  const tipo = ASSUNTOS[assunto];
  const valor = texto.match(/Valor\\s+(?:enviado|recebido)[\\s*|]*R\\$\\s*([\\d.]+,\\d{2})/);
  if (!tipo || !valor) return null;
  const nome = texto.match(tipo === 'entrada'
    ? /Pix de\\s+\\*?([\\s\\S]+?)\\s*\\*?\\s*e o valor/
    : /transferência para\\s+\\*?([\\s\\S]+?)\\s*\\*?\\s*foi realizada/);
  return {
    tipo: tipo,
    valor: Number(valor[1].replace(/\\./g, '').replace(',', '.')),
    contraparte: nome ? nome[1].replace(/\\s+/g, ' ').trim() : null,
  };
}

function lerNubank() {
  const busca = 'from:' + REMETENTE + ' newer_than:30d';
  const itens = [];
  for (let inicio = 0; ; inicio += 100) {
    const conversas = GmailApp.search(busca, inicio, 100);
    conversas.forEach(function (conversa) {
      conversa.getMessages().forEach(function (m) {
        if (m.getFrom().indexOf(REMETENTE) === -1) return;
        const dado = extrair(m.getSubject(), m.getPlainBody());
        if (!dado) return;
        dado.msg_id = m.getId();
        dado.quando = m.getDate().toISOString();
        itens.push(dado);
      });
    });
    if (conversas.length < 100) break;
  }
  for (let i = 0; i === 0 || i < itens.length; i += 200) {
    const r = UrlFetchApp.fetch('${URL_API}/rest/v1/rpc/ingerir', {
      method: 'post',
      contentType: 'application/json',
      headers: { apikey: '${CHAVE_API}' },
      payload: JSON.stringify({ p_chave: CHAVE_SECRETA, p_itens: itens.slice(i, i + 200) }),
      muteHttpExceptions: true,
    });
    if (r.getResponseCode() !== 200) throw new Error('Falha ao enviar: ' + r.getContentText());
  }
  console.log(itens.length + ' e-mails lidos');
}

// Rode esta função uma vez
function configurar() {
  ScriptApp.getProjectTriggers().forEach(function (t) { ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('lerNubank').timeBased().everyHours(12).create();
  lerNubank();
}
`;
