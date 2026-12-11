// Consolidation (a cada 6 lições): monta os itens a partir das 6 lições do livro
// e calcula a nota sugerida pelas marcações do professor.

export const CRITERIOS = [
  { chave: 'fluencia', rotulo: 'Fluency' },
  { chave: 'pronuncia', rotulo: 'Pronunciation' },
  { chave: 'gramatica', rotulo: 'Grammar' },
  { chave: 'vocabulario', rotulo: 'Vocabulary' },
]

export const POR_LICAO = { frase: 2, pergunta: 2 }

export const intervalo = (numero) => [(numero - 1) * 6 + 1, numero * 6]
export const rotuloNumero = (numero) => `Consolidation ${String(numero).padStart(2, '0')}`

// quais Consolidations a turma já pode fazer (a 01 depois da lição 6, ...)
export function numerosLiberados(licaoAtual) {
  const n = Math.min(3, Math.floor((licaoAtual || 0) / 6))
  return Array.from({ length: n }, (_, i) => i + 1)
}

function aleatorio(semente) { // mulberry32: mesmo aluno → mesmos itens
  let a = semente >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
function embaralhar(lista, rnd) {
  const l = [...lista]
  for (let i = l.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [l[i], l[j]] = [l[j], l[i]]
  }
  return l
}
const limpar = (t) => String(t || '').replace(/\s*\/\s*/g, ' / ').replace(/\s+/g, ' ').trim()

// todas as frases e perguntas de uma lição (o "banco" de onde se sorteia)
export function bancoDaLicao(conteudo) {
  const blocos = conteudo?.blocos || []
  const frases = []
  const perguntas = []
  for (const b of blocos) {
    if (b.tipo !== 'vocabulario') continue
    for (const p of b.partes || []) {
      for (const f of p.frases_repetir || []) if (f?.texto) frases.push(limpar(f.texto))
    }
  }
  const wrap = blocos.find((b) => String(b.id || '').startsWith('wrapup') || b.titulo === 'Wrap-up Questions')
  if (wrap?.corpo) perguntas.push(...wrap.corpo.split('\n').map(limpar).filter((l) => l.length > 3))
  for (const w of conteudo?.wrapup || []) perguntas.push(limpar(typeof w === 'string' ? w : w?.texto))
  if (!perguntas.length) {
    for (const b of blocos) for (const p of b.partes || []) for (const q of p.perguntas_pratica || []) if (q?.texto) perguntas.push(limpar(q.texto))
  }
  // perguntas de completar ("The thing is... (complete...)") não servem para a aula falada sem papel
  const boas = perguntas.filter((q) => q && !/\(complete|\.\.\.\s*\(/i.test(q))
  return { frases: [...new Set(frases)], perguntas: [...new Set(boas.length ? boas : perguntas)] }
}

export async function carregarBancos(supabase, nivel, numero) {
  const [ini, fim] = intervalo(numero)
  const { data } = await supabase.from('materiais_aula').select('licao, conteudo').eq('nivel', nivel).gte('licao', ini).lte('licao', fim)
  const bancos = {}
  for (const m of data || []) bancos[m.licao] = bancoDaLicao(m.conteudo)
  return bancos
}

export function sortearItens(bancos, numero, semente) {
  const rnd = aleatorio(semente)
  const [ini, fim] = intervalo(numero)
  const itens = []
  for (const tipo of ['frase', 'pergunta']) {
    for (let licao = ini; licao <= fim; licao++) {
      const lista = bancos[licao]?.[tipo === 'frase' ? 'frases' : 'perguntas'] || []
      embaralhar(lista, rnd).slice(0, POR_LICAO[tipo]).forEach((texto, i) => {
        itens.push({ chave: `${tipo[0]}${licao}-${i}`, tipo, texto, licao })
      })
    }
  }
  return itens
}

// troca um item por outro da mesma lição que ainda não está na lista
export function trocarItem(itens, chave, bancos) {
  const it = itens.find((x) => x.chave === chave)
  if (!it) return itens
  const lista = bancos[it.licao]?.[it.tipo === 'frase' ? 'frases' : 'perguntas'] || []
  const usados = new Set(itens.map((x) => x.texto))
  const livres = lista.filter((t) => !usados.has(t))
  if (!livres.length) return itens
  const novo = livres[Math.floor(Math.random() * livres.length)]
  return itens.map((x) => (x.chave === chave ? { ...x, texto: novo } : x))
}

const PESO = { ok: 1, ajuda: 0.5, nao: 0 }
export function resumoMarcas(itens, marcas) {
  const marcados = itens.filter((it) => marcas?.[it.chave]?.r)
  const pontos = marcados.reduce((s, it) => s + PESO[marcas[it.chave].r], 0)
  return {
    marcados: marcados.length,
    total: itens.length,
    pct: marcados.length ? pontos / marcados.length : null,
    ok: marcados.filter((it) => marcas[it.chave].r === 'ok').length,
    ajuda: marcados.filter((it) => marcas[it.chave].r === 'ajuda').length,
    nao: marcados.filter((it) => marcas[it.chave].r === 'nao').length,
  }
}

// nota sugerida para cada critério a partir do aproveitamento (1 a 10)
export const notaPorPct = (pct) => (pct == null ? null : Math.max(1, Math.min(10, Math.round(1 + 9 * pct))))

export function notaGeral(notas) {
  const v = CRITERIOS.map((c) => notas?.[c.chave]).filter((x) => typeof x === 'number')
  if (!v.length) return null
  return Math.round((v.reduce((a, b) => a + b, 0) / v.length) * 10) / 10
}
