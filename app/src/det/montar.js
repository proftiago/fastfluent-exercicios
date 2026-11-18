// Simulador DET: monta simulados/treinos a partir do banco, corrige o que é
// objetivo e calcula a nota estimada depois que o professor corrige escrita e fala.
//
// Uma tentativa guarda `itens` = [{ id: 'q1', tipo, refs: [ids do banco], ... }].
// Cada item é uma tela (ou um bloco de telas) do simulado.

export const TIPOS = {
  rs: { nome: 'Read and Select', habilidade: 'reading', tempo: 5, desc: 'Is it a real English word?' },
  fib: { nome: 'Fill in the Blanks', habilidade: 'reading', tempo: 20, desc: 'Complete the missing letters of the word.' },
  rc: { nome: 'Read and Complete', habilidade: 'reading', tempo: 180, desc: 'Complete the missing letters in the paragraph.' },
  ir: { nome: 'Interactive Reading', habilidade: 'reading', tempo: 420, desc: 'Read a passage and answer six tasks.' },
  lt: { nome: 'Listen and Type', habilidade: 'listening', tempo: 60, desc: 'Type the sentence you hear.' },
  il: { nome: 'Interactive Listening', habilidade: 'listening', tempo: 0, desc: 'Take part in a conversation and summarize it.' },
  wap: { nome: 'Write About the Photo', habilidade: 'writing', tempo: 60, desc: 'Write one or more sentences about the image.' },
  iw: { nome: 'Interactive Writing', habilidade: 'writing', tempo: 300, desc: 'Answer a question, then a follow-up.' },
  ws: { nome: 'Writing Sample', habilidade: 'writing', tempo: 300, desc: 'Write a longer answer to a question.' },
  sap: { nome: 'Speak About the Photo', habilidade: 'speaking', tempo: 90, desc: 'Talk about the image.' },
  rts: { nome: 'Read, Then Speak', habilidade: 'speaking', tempo: 90, desc: 'Read the topic, then talk about it.' },
  is: { nome: 'Interactive Speaking', habilidade: 'speaking', tempo: 35, desc: 'Answer the questions you hear.' },
  ss: { nome: 'Speaking Sample', habilidade: 'speaking', tempo: 180, desc: 'Talk about a topic for up to 3 minutes.' },
}

// tempos das partes que não cabem em TIPOS.tempo
export const TEMPO = {
  ilCompletar: 150, ilTurno: 25, ilResumo: 75,
  iwSeguimento: 180, preparoFala: 20, preparoSample: 30,
  falaMin: { sap: 30, rts: 30, is: 0, ss: 60 },
}

export const HABILIDADES = { reading: 'Reading', listening: 'Listening', writing: 'Writing', speaking: 'Speaking' }

// Quantas questões por treino (um tipo só) e a ordem/quantidade do simulado
const TREINO = { rs: 1, fib: 8, rc: 1, ir: 1, lt: 5, il: 1, wap: 3, iw: 1, ws: 1, sap: 1, rts: 1, is: 1, ss: 1 }
const SIMULADO = [['rs', 1], ['fib', 6], ['rc', 2], ['lt', 5], ['wap', 3], ['rts', 1], ['sap', 1], ['ir', 1], ['il', 1], ['iw', 1], ['is', 1], ['ws', 1], ['ss', 1]]
// Simulado longo (modo 'simulado', secao 'longo'): quantidades da prova real
// segundo o guia oficial 2026 (Read and Select 15–18, Fill in the Blanks 6–9,
// Read and Complete 3–6, 2 blocos de Interactive Reading e de Listening…)
const SIMULADO_LONGO = [['rs', 1], ['fib', 8], ['rc', 4], ['lt', 7], ['wap', 3], ['rts', 1], ['sap', 1], ['ir', 2], ['il', 2], ['iw', 1], ['is', 1], ['ws', 1], ['ss', 1]]
const PALAVRAS_RS = { curto: [3, 2], longo: [3, 3] } // por nível: [reais, falsas] → 15 ou 18 palavras
const PERGUNTAS_IS = { simulado: 4, longo: 6, treino: 6 }

export function rotuloTentativa(t) {
  if (t.modo === 'simulado') return t.secao === 'longo' ? 'Full-length test' : 'Mock test'
  return TIPOS[t.secao]?.nome || 'Practice'
}

function embaralhar(lista) {
  const a = [...lista]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

// escolhe n itens, primeiro os que o aluno ainda não viu
function escolher(lista, n, vistos) {
  const novos = embaralhar(lista.filter((x) => !vistos.has(x.id)))
  const velhos = embaralhar(lista.filter((x) => vistos.has(x.id)))
  return [...novos, ...velhos].slice(0, n)
}

function palavrasRS(banco, vistos, tamanho) {
  const [nReais, nFalsas] = PALAVRAS_RS[tamanho]
  const out = []
  for (const nivel of ['B1', 'B2', 'C1']) {
    const doNivel = banco.rs.filter((w) => w.nivel === nivel)
    out.push(...escolher(doNivel.filter((w) => w.real), nReais, vistos), ...escolher(doNivel.filter((w) => !w.real), nFalsas, vistos))
  }
  return embaralhar(out)
}

export function idsVistos(tentativas) {
  const s = new Set()
  for (const t of tentativas || []) for (const it of t.itens || []) for (const r of it.refs || []) s.add(r)
  return s
}

function montarTipo(banco, tipo, n, vistos, modo) {
  if (tipo === 'rs') return [{ tipo, refs: palavrasRS(banco, vistos, modo === 'longo' ? 'longo' : 'curto').map((w) => w.id) }]
  if (tipo === 'sap') return escolher(banco.fotos, n, vistos).map((f) => ({ tipo, refs: [f.id] }))
  if (tipo === 'wap') return escolher(banco.fotos, n, vistos).map((f) => ({ tipo, refs: [f.id] }))
  if (tipo === 'is') {
    return escolher(banco.is, n, vistos).map((b) => ({ tipo, refs: [b.id], perguntas: embaralhar(b.perguntas.map((_, k) => k)).slice(0, PERGUNTAS_IS[modo]).sort() }))
  }
  return escolher(banco[tipo], n, vistos).map((x) => ({ tipo, refs: [x.id] }))
}

export function montarTentativa(banco, modo, secao, vistos) {
  const longo = modo === 'simulado' && secao === 'longo'
  const plano = longo ? SIMULADO_LONGO : modo === 'simulado' ? SIMULADO : [[secao, TREINO[secao]]]
  const usadosAgora = new Set(vistos)
  const itens = []
  for (const [tipo, n] of plano) {
    // a foto do Speak About the Photo não repete a do Write About the Photo
    const novos = montarTipo(banco, tipo, n, usadosAgora, longo ? 'longo' : modo)
    novos.forEach((it) => it.refs.forEach((r) => usadosAgora.add(r)))
    itens.push(...novos)
  }
  return itens.map((it, i) => ({ id: `q${i + 1}`, ...it }))
}

// ------------------------------------------------------------------ banco
export function indexar(banco) {
  const m = {}
  for (const lista of Object.values(banco)) for (const x of lista) m[x.id] = x
  return m
}

// ------------------------------------------------------------------ correção automática
const normal = (s) => (s || '').toLowerCase().replace(/[’']/g, "'").replace(/[^a-z0-9' ]/g, ' ').replace(/\s+/g, ' ').trim()

function lcs(a, b) {
  const d = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0))
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    d[i][j] = a[i - 1] === b[j - 1] ? d[i - 1][j - 1] + 1 : Math.max(d[i - 1][j], d[i][j - 1])
  }
  return d[a.length][b.length]
}

// Listen and Type: palavras na ordem certa (crédito parcial), como no DET
export function notaDitado(certa, resposta) {
  const a = normal(certa).split(' ').filter(Boolean)
  const b = normal(resposta).split(' ').filter(Boolean)
  if (!b.length) return 0
  return lcs(a, b) / Math.max(a.length, b.length)
}

// Highlight the answer: o trecho marcado precisa cobrir a maior parte da resposta sem sobrar muito
export function notaDestaque(certa, marcado) {
  const a = normal(certa).split(' ').filter(Boolean)
  const b = normal(marcado).split(' ').filter(Boolean)
  if (!b.length) return 0
  const comum = lcs(a, b)
  return comum / a.length >= 0.6 && b.length <= a.length * 2 + 3 ? 1 : 0
}

const igual = (a, b) => normal(a) === normal(b)

// devolve { acertos, total } das partes objetivas do item (ou null se não tiver)
export function corrigirItem(item, resp, B) {
  resp = resp || {}
  const ref = B[item.refs[0]]
  switch (item.tipo) {
    case 'rs': {
      const acertos = item.refs.filter((id) => resp[id] !== undefined && resp[id] === B[id].real).length
      return { acertos, total: item.refs.length }
    }
    case 'fib': return { acertos: igual(resp.texto, ref.resto) ? 1 : 0, total: 1 }
    case 'rc': {
      const lacunas = ref.partes.map((p, i) => [p, i]).filter(([p]) => p.r)
      return { acertos: lacunas.filter(([p, i]) => igual(resp[i], p.r)).length, total: lacunas.length }
    }
    case 'lt': return { acertos: Math.round(notaDitado(ref.frase, resp.texto) * 100) / 100, total: 1 }
    case 'ir': {
      let acertos = 0, total = 0
      ref.paragrafos.forEach((par, i) => par.forEach((p, j) => {
        if (!p.opcoes) return
        total++
        if (resp.palavras?.[`${i}-${j}`] === p.certa) acertos++
      }))
      for (const k of ['lacuna', 'ideia', 'titulo']) { total++; if (resp[k] === ref[k].certa) acertos++ }
      ref.destaque.forEach((d, k) => { total++; acertos += notaDestaque(d.resposta, resp.destaque?.[k]) })
      return { acertos, total }
    }
    case 'il': {
      let acertos = 0, total = 0
      ref.completar.forEach((p, i) => { if (p.r) { total++; if (igual(resp.completar?.[i], p.r)) acertos++ } })
      ref.turnos.forEach((t, k) => { total++; if (resp.turnos?.[k] === t.certa) acertos++ })
      return { acertos, total }
    }
    default: return null
  }
}

// Partes que o professor corrige (nota 0–5): chave → descrição
export function partesProdutivas(item) {
  switch (item.tipo) {
    case 'il': return [{ chave: `${item.id}:resumo`, habilidade: 'writing', rotulo: 'Summary of the conversation', resposta: (r) => r?.resumo }]
    case 'iw': return [
      { chave: `${item.id}:1`, habilidade: 'writing', rotulo: 'Main answer', resposta: (r) => r?.texto },
      { chave: `${item.id}:2`, habilidade: 'writing', rotulo: 'Follow-up', resposta: (r) => r?.seguimento },
    ]
    case 'wap': case 'ws': return [{ chave: item.id, habilidade: 'writing', rotulo: TIPOS[item.tipo].nome, resposta: (r) => r?.texto }]
    case 'sap': case 'rts': case 'ss': return [{ chave: item.id, habilidade: 'speaking', rotulo: TIPOS[item.tipo].nome, audio: (r) => r?.audio, resposta: (r) => r?.transcricao }]
    case 'is': return (item.perguntas || []).map((k, n) => ({
      chave: `${item.id}:${k}`, habilidade: 'speaking', rotulo: `Question ${n + 1}`, pergunta: k,
      audio: (r) => r?.audios?.[k], resposta: (r) => r?.transcricoes?.[k],
    }))
    default: return []
  }
}

export function temProdutivas(itens) {
  return itens.some((it) => partesProdutivas(it).length > 0)
}

// ------------------------------------------------------------------ notas
// Cada habilidade vira uma porcentagem; a nota estimada leva para a escala
// 10–160 do DET, de 5 em 5. É só uma estimativa (o próprio simulado é curto).
export function escalaDET(pct) {
  return Math.max(10, Math.min(160, Math.round((10 + 150 * pct) / 5) * 5))
}

export function calcularNotas(itens, auto, correcao) {
  const soma = { reading: [0, 0], listening: [0, 0], writing: [0, 0], speaking: [0, 0] }
  for (const it of itens) {
    const a = auto?.[it.id]
    if (a && a.total) {
      const h = TIPOS[it.tipo].habilidade
      soma[h][0] += a.acertos / a.total
      soma[h][1] += 1
    }
    for (const p of partesProdutivas(it)) {
      const n = correcao?.[p.chave]?.nota
      if (n == null) continue
      soma[p.habilidade][0] += n / 5
      soma[p.habilidade][1] += 1
    }
  }
  const subnotas = {}
  const pcts = []
  for (const [h, [s, n]] of Object.entries(soma)) {
    if (!n) continue
    const pct = s / n
    subnotas[h] = { pct: Math.round(pct * 100), nota: escalaDET(pct) }
    pcts.push(pct)
  }
  const geral = pcts.length ? pcts.reduce((a, b) => a + b, 0) / pcts.length : null
  return { subnotas, geralPct: geral == null ? null : Math.round(geral * 100), nota: geral == null ? null : escalaDET(geral) }
}

export function faltamCorrigir(itens, correcao) {
  return itens.flatMap(partesProdutivas).filter((p) => correcao?.[p.chave]?.nota == null).length
}
