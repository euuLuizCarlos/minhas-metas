const centavos = (v) => Math.round(Number(v) * 100);

export function somar(lista, desde) {
  let entradas = 0, saidas = 0;
  for (const t of lista) {
    if (t.ignorar || new Date(t.quando) <= desde) continue;
    if (t.tipo === 'entrada') entradas += centavos(t.valor); else saidas += centavos(t.valor);
  }
  return { entradas: entradas / 100, saidas: saidas / 100 };
}

export function saldo(conta, lista) {
  const s = somar(lista, new Date(conta.saldo_em));
  return (centavos(conta.saldo_inicial) + centavos(s.entradas) - centavos(s.saidas)) / 100;
}

// Preenche o "atual" das metas automáticas
export function aplicar(metas, conta, lista) {
  if (!conta) return;
  for (const m of metas) {
    if (m.fonte === 'saldo') m.atual = saldo(conta, lista);
    else if (m.fonte === 'faturamento' || m.fonte === 'lucro') {
      const s = somar(lista, new Date(`${m.desde}T00:00:00`));
      m.atual = m.fonte === 'faturamento' ? s.entradas : (centavos(s.entradas) - centavos(s.saidas)) / 100;
    }
  }
}
