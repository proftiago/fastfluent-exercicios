// Correção automática (IA) da escrita e da fala do simulador DET, como a prova
// real faz: logo depois de enviar, o aluno espera alguns segundos e vê a nota.
// O servidor (função det-corrigir) chama o Gemini; aqui montamos o que mandar.
import { supabase } from '../lib/supabaseClient'
import { TIPOS, partesProdutivas, calcularNotas, calcularNotasAdaptativa, ehAdaptativa } from './montar'

// ---------------------------------------------------------------- áudio → WAV 16 kHz mono
function base64(buf) {
  const bytes = new Uint8Array(buf)
  let s = ''
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000))
  return btoa(s)
}

export async function paraWav16k(blob) {
  const Ctx = window.AudioContext || window.webkitAudioContext
  const ctx = new Ctx()
  const original = await ctx.decodeAudioData(await blob.arrayBuffer())
  ctx.close?.()
  const taxa = 16000
  const off = new OfflineAudioContext(1, Math.max(1, Math.ceil(original.duration * taxa)), taxa)
  const src = off.createBufferSource()
  src.buffer = original
  src.connect(off.destination)
  src.start()
  const pcm = (await off.startRendering()).getChannelData(0)
  const out = new DataView(new ArrayBuffer(44 + pcm.length * 2))
  const txt = (o, s) => [...s].forEach((c, i) => out.setUint8(o + i, c.charCodeAt(0)))
  txt(0, 'RIFF'); out.setUint32(4, 36 + pcm.length * 2, true); txt(8, 'WAVE'); txt(12, 'fmt ')
  out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, 1, true)
  out.setUint32(24, taxa, true); out.setUint32(28, taxa * 2, true); out.setUint16(32, 2, true); out.setUint16(34, 16, true)
  txt(36, 'data'); out.setUint32(40, pcm.length * 2, true)
  for (let i = 0; i < pcm.length; i++) out.setInt16(44 + i * 2, Math.max(-1, Math.min(1, pcm[i])) * 0x7fff, true)
  return base64(out.buffer)
}

async function audioDoBucket(caminho) {
  const { data, error } = await supabase.storage.from('respostas-audio').download(caminho)
  if (error) throw error
  return paraWav16k(data)
}

async function fotoBase64(url) {
  const r = await fetch(url)
  return base64(await r.arrayBuffer())
}

// ---------------------------------------------------------------- o que cada parte pede
function tarefa(item, parte, B) {
  const ref = B[item.refs[0]]
  switch (item.tipo) {
    case 'wap': return ['Write one or more sentences that describe the image (1 minute).', 'at least one or two full sentences']
    case 'sap': return ['Speak for 30 seconds or more about the image (up to 90 seconds).', '30 to 90 seconds of speech']
    case 'iw': return parte.chave.endsWith(':1')
      ? [`Respond to the question in at least 50 words (5 minutes): ${ref.pergunta}`, '50 words or more']
      : [`Follow-up question (3 minutes): ${ref.seguimento}`, '50 words or more']
    case 'ws': return [`Write about the topic below for 5 minutes, at least 50 words: ${ref.pergunta}`, '50 words or more']
    case 'ss': return [`Speak about the topic for 1 to 3 minutes: ${ref.pergunta}`, '1 to 3 minutes of speech']
    case 'rts': return [`Speak for 30 to 90 seconds about this topic: ${ref.tema} Points to include: ${ref.pontos.join('; ')}.`, '30 to 90 seconds of speech']
    case 'is': return [`Answer this question out loud in up to 35 seconds: ${ref.perguntas[parte.pergunta].texto}`, 'a full answer of 20–35 seconds']
    case 'il': {
      const conversa = [ref.introTexto, ...ref.turnos.map((t) => `${ref.falante}: ${t.fala} / Student chose: ${t.opcoes[t.certa]}`)].join('\n')
      return [`After a conversation (${ref.cenario}), write a summary of it in 75 seconds. The conversation was:\n${conversa}\nA good model summary would be: ${ref.modelo}`, 'two or three sentences']
    }
    default: return [TIPOS[item.tipo].nome, '']
  }
}

// Agrupa as chamadas: toda a escrita junta; a fala em blocos (áudio pesa)
async function montarGrupos(tentativa, B) {
  const escrita = []
  const fala = []
  for (const it of tentativa.itens) {
    const resp = tentativa.respostas?.[it.id] || {}
    const partes = partesProdutivas(it)
    if (!partes.length) continue
    const bloco = []
    for (const p of partes) {
      if (tentativa.correcao?.[p.chave]?.nota != null) continue // já corrigida
      const [t, minimo] = tarefa(it, p, B)
      const base = { chave: p.chave, habilidade: p.habilidade, tipo: TIPOS[it.tipo].nome, tarefa: t, minimo, texto: p.resposta?.(resp) || '' }
      if (it.tipo === 'wap' || it.tipo === 'sap') base._foto = B[it.refs[0]].arquivo
      if (p.habilidade === 'speaking') base._audio = p.audio?.(resp)
      bloco.push(base)
    }
    if (!bloco.length) continue
    if (bloco[0].habilidade === 'writing') escrita.push(...bloco)
    else fala.push(bloco)
  }
  return [...(escrita.length ? [escrita] : []), ...fala]
}

async function prepararParte(p) {
  const { _foto, _audio, ...out } = p
  if (_foto) out.imagem = await fotoBase64(_foto).catch(() => undefined)
  if (_audio) out.audio = await audioDoBucket(_audio).catch(() => undefined)
  return out
}

export function notasDaTentativa(tentativa, B) {
  if (ehAdaptativa(tentativa)) return calcularNotasAdaptativa(tentativa.itens, tentativa.respostas, tentativa.correcao, B)
  return calcularNotas(tentativa.itens, tentativa.auto, tentativa.correcao)
}

// Corrige tudo o que falta e grava a nota final. onProgresso(feitos, total)
export async function corrigirComIA(tentativa, B, onProgresso) {
  const grupos = await montarGrupos(tentativa, B)
  let correcao = { ...(tentativa.correcao || {}) }
  for (let i = 0; i < grupos.length; i++) {
    onProgresso?.(i, grupos.length, grupos[i][0].habilidade)
    const partes = await Promise.all(grupos[i].map(prepararParte))
    const { data, error } = await supabase.functions.invoke('det-corrigir', { body: { tentativa_id: tentativa.id, acao: 'corrigir', partes } })
    if (error || data?.erro) {
      let msg = data?.erro || error?.message
      try { msg = (await error?.context?.json?.())?.erro || msg } catch { /* sem corpo */ }
      throw new Error(msg || 'falha na correção')
    }
    correcao = data.correcao
  }
  onProgresso?.(grupos.length, grupos.length)
  const notas = notasDaTentativa({ ...tentativa, correcao }, B)
  const nota = notas.nota ?? 10
  const { data, error } = await supabase.functions.invoke('det-corrigir', {
    body: { tentativa_id: tentativa.id, acao: 'finalizar', nota_estimada: nota, subnotas: { ...notas.subnotas, ...(notas.integradas ? { _integradas: notas.integradas } : {}) } },
  })
  if (error || data?.erro) throw new Error(data?.erro || error?.message || 'falha ao gravar a nota')
  return { ...tentativa, correcao, status: 'corrigido', nota_estimada: nota, subnotas: { ...notas.subnotas, ...(notas.integradas ? { _integradas: notas.integradas } : {}) } }
}
