import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { supabase } from '../lib/supabaseClient'
import { blocoParaAluno, TIPOS_SO_PROFESSOR } from '../lib/material'
import { ListaExercicios } from './ListaExercicios'
import { Carregando } from './Carregando'
import { LicaoAluno } from './LicaoAluno'
import {
  Lock, ArrowRight, ArrowLeft, ChevronRight, ChevronDown, Play, Square, X,
  ClipboardList, Sparkles, Flag, PencilLine, ListOrdered, ImageIcon, CheckCircle2,
} from 'lucide-react'

// Lição no formato do app da Park, com a cara da Fast Fluent (temas claro e
// escuro). Tela inicial da lição = menu como o do livro:
//   Class Plan (só professor) · 1. New Content (Liftoff/Stardust/Beacon…) ·
//   2. Wrap up · 3. Exercises (só aluno)
// Cada parte de New Content tem as 3 abas da Park:
//   1. Listen and repeat (palavras) · 2. Listen, look and repeat (imagens +
//   frases) · 3. Answer the questions (+ Checkpoint Y/N do professor).
// Conteúdo continua o mesmo de materiais_aula — só muda a apresentação.

const VELOCIDADES = [1, 0.75, 0.5]

// o que cada parte do livro é (os nomes Liftoff/Stardust/Beacon são da marca;
// o subtítulo diz ao aluno o que tem dentro)
export const TIPO_PARTE = {
  Liftoff: 'Actions',
  Stardust: 'Words',
  Beacon: 'Expressions',
  Vocabulary: 'Words',
  'Business Vocabulary': 'Business words',
  'Clinical Vocabulary': 'Words',
  'Patient-Friendly Language': 'Expressions',
  'The Consultation': 'Dialogue',
}

const ehBlocoWrapup = (b) => /wrap[\s-]?up/i.test(b.titulo || '')

// "1. Do you…\n2. Did you…" → ['Do you…', 'Did you…']
function linhasPerguntas(corpo) {
  return (corpo || '').split('\n')
    .map((l) => l.trim())
    .filter((l) => /^\d+[.)]\s+/.test(l))
    .map((l) => l.replace(/^\d+[.)]\s+/, ''))
}

const FINAL_CHECK = [
  'Are students correctly pronouncing the words?',
  'Do students understand the meaning of the vocabulary taught?',
  'Do students understand what they are producing?',
  'Are students correctly producing the structures, without missing words?',
  'Have students assimilated the vocabulary and structures taught so far?',
  'Are students fluent on what they have learned up to this point?',
]

function pad(n) {
  return String(n).padStart(2, '0')
}

function blocoParaProfessor(b) {
  return (b.publicado !== undefined ? b.publicado : true) && !!b.visivel_professor
}

// ---------- voz ----------
function useVoz() {
  const [tocando, setTocando] = useState(null) // { chave, duracao }
  useEffect(() => () => window.speechSynthesis?.cancel(), [])

  function falar(chave, texto, rate = 1) {
    const s = window.speechSynthesis
    if (!s) return
    s.cancel()
    if (tocando?.chave === chave) { setTocando(null); return }
    const u = new SpeechSynthesisUtterance(texto.replace(/\//g, ','))
    u.lang = 'en-US'
    u.rate = rate
    const duracao = Math.max(900, (texto.length * 75) / rate)
    u.onend = () => setTocando((t) => (t?.chave === chave ? null : t))
    u.onerror = u.onend
    setTocando({ chave, duracao })
    s.speak(u)
  }
  function parar() {
    window.speechSynthesis?.cancel()
    setTocando(null)
  }
  return { tocando, falar, parar }
}

// "(IF STUDENT IS MARRIED) Is your wife…" → nota do professor fica fora do aluno
export function textoAluno(t) {
  return (t || '').replace(/^\s*\([A-Z][A-Z\s/'’,-]+\)\s*/, '')
}

// ---------- montar a lição ----------
export function montarLicao(material, ehProfessor) {
  const blocos = (material?.conteudo?.blocos || [])
  const planoAula = ehProfessor
    ? blocos.filter((b) => blocoParaProfessor(b) && b.tipo !== 'vocabulario' && !ehBlocoWrapup(b) && (b.corpo || '').trim())
    : []
  const visiveis = blocos.filter((b) => !ehBlocoWrapup(b)).filter(ehProfessor ? blocoParaProfessor : blocoParaAluno)

  const conteudo = []
  visiveis.forEach((b) => {
    if (b.tipo === 'vocabulario') {
      ;(b.partes || []).forEach((parte) => conteudo.push({ chave: `${b.id}-${parte.nome}`, titulo: parte.nome, parte }))
    } else if (!ehProfessor || !TIPOS_SO_PROFESSOR.includes(b.tipo)) {
      // Structure / Curiosidades: texto. No professor, roteiro fica no Class Plan.
      if (!ehProfessor || b.tipo !== 'structure') conteudo.push({ chave: b.id, titulo: b.titulo, bloco: b })
    }
  })

  const partes = conteudo.filter((c) => c.parte)
  // Wrap-up: 1) lista própria da lição (editor) 2) bloco "Wrap-up Questions"
  // antigo 3) perguntas espalhadas pelas partes
  let wrapup = material?.conteudo?.wrapup
  if (!Array.isArray(wrapup) || wrapup.length === 0) {
    const bloco = blocos.find((b) => ehBlocoWrapup(b) && blocoParaProfessor(b))
    if (bloco) wrapup = linhasPerguntas(bloco.corpo).map((texto) => ({ texto }))
  }
  if (!Array.isArray(wrapup) || wrapup.length === 0) {
    // sem lista própria: pega perguntas espalhadas pelas partes da lição
    wrapup = []
    partes.forEach((c) => {
      const ps = c.parte.perguntas_pratica || []
      const passo = Math.max(1, Math.floor(ps.length / 4))
      for (let i = 0; i < ps.length && wrapup.length < (partes.indexOf(c) + 1) * 4; i += passo) wrapup.push(ps[i].texto)
    })
  } else {
    wrapup = wrapup.map((w) => (typeof w === 'string' ? w : w.texto))
  }

  return { planoAula, conteudo, wrapup }
}

// ---------- peças ----------
function LinhaAudio({ chave, numero, texto, imagem, voz, grande = false }) {
  const [vel, setVel] = useState(0)
  const ativo = voz.tocando?.chave === chave
  return (
    <div className={`bg-surface rounded-2xl shadow-card px-4 pt-3.5 pb-3 transition ${ativo ? 'ring-2 ring-teal/50' : ''}`}>
      <div className="flex items-center gap-3">
        <button onClick={() => voz.falar(chave, texto, VELOCIDADES[vel])}
          aria-label={ativo ? 'Stop' : `Listen: ${texto}`}
          className="pressionavel w-9 h-9 rounded-full bg-teal text-white flex items-center justify-center shrink-0">
          {ativo ? <Square size={13} fill="currentColor" /> : <Play size={15} fill="currentColor" className="ml-0.5" />}
        </button>
        {imagem && <img src={imagem} alt="" className="w-10 h-10 rounded-lg object-cover shrink-0" />}
        <p className={`flex-1 text-ink ${grande ? 'text-[17px] leading-snug' : 'text-[15px]'}`}>
          <span className="text-ink-faint tabular-nums mr-1.5">{numero}.</span>{texto}
        </p>
        <button onClick={() => setVel((v) => (v + 1) % VELOCIDADES.length)}
          aria-label="Change speed"
          className="text-xs font-semibold text-ink-soft tabular-nums px-2 py-1 rounded-md hover:bg-paper shrink-0">
          {VELOCIDADES[vel].toFixed(VELOCIDADES[vel] === 1 ? 1 : 2)}x
        </button>
      </div>
      <div className="mt-3 ml-12 h-1 rounded-full bg-line overflow-hidden">
        <div key={ativo ? 'on' : 'off'} className="h-full bg-teal rounded-full"
          style={ativo ? { animation: `barra-audio ${voz.tocando.duracao}ms linear forwards` } : { width: 0 }} />
      </div>
    </div>
  )
}

function Instrucao({ ehProfessor, aluno, professor }) {
  return <p className="font-display text-xl md:text-2xl text-ink leading-snug mb-5">{ehProfessor ? professor : aluno}</p>
}

function ModalFrases({ titulo, frases, voz, onFechar }) {
  useEffect(() => {
    const esc = (e) => e.key === 'Escape' && onFechar()
    window.addEventListener('keydown', esc)
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', esc); document.body.style.overflow = '' }
  }, [onFechar])
  // o portal sai do contêiner da AreaAluno: leva o tema junto
  const tema = document.querySelector('[data-tema]')?.getAttribute('data-tema') || undefined
  return createPortal(
    <div data-tema={tema} className="fixed inset-0 z-50 bg-navy-deep/60 backdrop-blur-sm flex items-stretch md:items-center justify-center md:p-6" onClick={onFechar}>
      <div role="dialog" aria-label={titulo} onClick={(e) => e.stopPropagation()}
        className="animar-entrada bg-paper w-full md:max-w-xl md:rounded-3xl flex flex-col max-h-full overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-line bg-surface shrink-0">
          <div>
            <p className="rotulo-aluno">Listen and repeat</p>
            <p className="text-sm text-ink-soft mt-0.5">{titulo} · {frases.length} sentences</p>
          </div>
          <button onClick={onFechar} aria-label="Close" className="w-10 h-10 rounded-full border border-line-strong text-ink flex items-center justify-center">
            <X size={18} />
          </button>
        </div>
        <div className="overflow-y-auto px-4 py-4 space-y-2.5">
          {frases.map((f, i) => (
            <LinhaAudio key={f.id || i} chave={`modal-${i}`} numero={i + 1} texto={f.texto} voz={voz} grande />
          ))}
        </div>
      </div>
    </div>,
    document.body
  )
}

function Checkpoint({ itens, titulo = 'Checkpoint', rodape = true }) {
  const [resp, setResp] = useState({})
  if (!itens?.length) return null
  const todosSim = itens.every((_, i) => resp[i] === 'Y')
  return (
    <div className="mt-6 bg-amber-soft/70 border border-amber/30 rounded-2xl p-4">
      <p className="flex items-center gap-1.5 text-xs font-bold text-amber uppercase tracking-widest mb-3">
        <Flag size={13} /> {titulo}
      </p>
      <div className="space-y-2.5">
        {itens.map((texto, i) => (
          <div key={i} className="flex items-start gap-3">
            <p className="flex-1 text-[15px] text-ink leading-snug">{texto}</p>
            <div className="flex gap-1 shrink-0">
              {['Y', 'N'].map((v) => (
                <button key={v} onClick={() => setResp((r) => ({ ...r, [i]: r[i] === v ? undefined : v }))}
                  aria-pressed={resp[i] === v}
                  className={`w-9 h-8 rounded-lg text-xs font-bold transition ${
                    resp[i] === v ? (v === 'Y' ? 'bg-teal text-white' : 'bg-navy text-white') : 'bg-surface text-ink-soft border border-line'}`}>
                  {v}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
      {rodape && (
        <p className={`mt-4 text-sm ${todosSim ? 'text-teal font-semibold' : 'text-ink-soft'}`}>
          {todosSim ? <><CheckCircle2 size={14} className="inline -mt-0.5 mr-1" />All “Yes” — you can move on.</>
            : 'Continue only if all the answers above are “Yes”.'}
        </p>
      )}
    </div>
  )
}

// ---------- telas ----------
const ABAS = [
  { id: 'repeat', rotulo: 'Vocabulary', icone: ListOrdered },
  { id: 'look', rotulo: 'Sentences', icone: ImageIcon },
  { id: 'answer', rotulo: 'Questions', icone: PencilLine },
]

function TelaParte({ item, ehProfessor, voz }) {
  const parte = item.parte
  const [aba, setAba] = useState('repeat')
  const [modal, setModal] = useState(false)
  const itens = parte.itens || []
  const frases = parte.frases_repetir || []
  const perguntas = parte.perguntas_pratica || []
  const comImagem = itens.filter((i) => i.imagem_url)

  const abas = ABAS.filter((a) => (a.id === 'repeat' ? itens.length : a.id === 'look' ? frases.length || comImagem.length : perguntas.length))
  const abaAtiva = abas.find((a) => a.id === aba) ? aba : abas[0]?.id

  return (
    <div>
      <div role="tablist" aria-label={item.titulo} className="grid gap-1 bg-surface rounded-2xl shadow-card p-1 mb-6"
        style={{ gridTemplateColumns: `repeat(${Math.max(abas.length, 1)}, minmax(0, 1fr))` }}>
        {abas.map((a) => {
          const n = ABAS.indexOf(a) + 1
          const sel = a.id === abaAtiva
          return (
            <button key={a.id} role="tab" aria-selected={sel} onClick={() => { voz.parar(); setAba(a.id) }}
              className={`rounded-xl px-2 py-2.5 text-[12.5px] leading-tight transition ${sel ? 'bg-navy text-white font-semibold' : 'text-ink-soft hover:text-ink'}`}>
              <span className={`block text-[11px] mb-0.5 ${sel ? 'text-white/70' : 'text-ink-faint'}`}>{n}</span>
              {a.rotulo}
            </button>
          )
        })}
      </div>

      {abas.length === 0 && <p className="text-sm text-ink-soft">Nothing in this part yet.</p>}

      {abaAtiva === 'repeat' && (
        <section className="animar-entrada">
          <Instrucao ehProfessor={ehProfessor} aluno="Listen and repeat the words:" professor="Ask students to listen and repeat the words:" />
          <div className="space-y-2.5">
            {itens.map((it, i) => (
              <LinhaAudio key={it.id || i} chave={`w-${i}`} numero={i + 1} texto={it.texto} imagem={it.imagem_url} voz={voz} />
            ))}
          </div>
        </section>
      )}

      {abaAtiva === 'look' && (
        <section className="animar-entrada">
          <Instrucao ehProfessor={ehProfessor} aluno={comImagem.length ? 'Listen, look at the pictures and repeat:' : 'Listen and repeat the sentences:'}
            professor={comImagem.length ? 'Ask students to listen, look at the pictures and repeat:' : 'Ask students to listen and repeat the sentences:'} />
          {comImagem.length > 0 && (
            <div className="grid grid-cols-3 gap-2 mb-5">
              {comImagem.map((it, i) => {
                const chave = `img-${i}`
                const ativo = voz.tocando?.chave === chave
                return (
                  <button key={it.id || i} onClick={() => voz.falar(chave, it.texto)} aria-label={`Listen: ${it.texto}`}
                    className={`pressionavel relative aspect-square rounded-xl overflow-hidden bg-line ${ativo ? 'ring-2 ring-teal' : ''}`}>
                    <img src={it.imagem_url} alt="" className="w-full h-full object-cover" loading="lazy" />
                    <span className="absolute inset-0 flex items-center justify-center bg-black/15">
                      <span className="w-10 h-10 rounded-full border-2 border-white/90 text-white flex items-center justify-center backdrop-blur-[2px]">
                        {ativo ? <Square size={13} fill="currentColor" /> : <Play size={16} fill="currentColor" className="ml-0.5" />}
                      </span>
                    </span>
                    <span className="absolute bottom-0 inset-x-0 text-[11px] text-white font-medium px-1.5 py-1 bg-gradient-to-t from-black/60 to-transparent text-left truncate">{it.texto}</span>
                  </button>
                )
              })}
            </div>
          )}
          {frases.length > 0 && (
            <>
              <button onClick={() => setModal(true)}
                className="pressionavel w-full mb-4 flex items-center gap-3 bg-navy text-white rounded-2xl px-4 py-3.5 text-left">
                <ListOrdered size={20} className="shrink-0" />
                <span className="flex-1">
                  <span className="block font-semibold">Sentences — full screen</span>
                  <span className="block text-xs text-white/70">{frases.length} sentences to listen and repeat</span>
                </span>
                <ChevronRight size={18} />
              </button>
              <div className="space-y-2.5">
                {frases.map((f, i) => (
                  <LinhaAudio key={f.id || i} chave={`s-${i}`} numero={i + 1} texto={f.texto} voz={voz} />
                ))}
              </div>
            </>
          )}
          {modal && <ModalFrases titulo={item.titulo} frases={frases} voz={voz} onFechar={() => setModal(false)} />}
        </section>
      )}

      {abaAtiva === 'answer' && (
        <section className="animar-entrada">
          <Instrucao ehProfessor={ehProfessor} aluno="Answer the questions out loud, in full sentences:" professor="Ask students to answer the questions." />
          <ol className="bg-surface rounded-2xl shadow-card divide-y divide-line">
            {perguntas.map((p, i) => {
              const chave = `q-${i}`
              const ativo = voz.tocando?.chave === chave
              return (
                <li key={p.id || i}>
                  <button onClick={() => voz.falar(chave, p.texto)}
                    className={`w-full flex items-start gap-3 px-4 py-4 text-left transition ${ativo ? 'bg-teal-soft/60' : 'hover:bg-paper/60'}`}>
                    <span className="text-ink-faint tabular-nums text-[15px] w-6 shrink-0 pt-0.5">{i + 1}.</span>
                    <span className="flex-1 text-[17px] text-ink leading-snug">{ehProfessor ? p.texto : textoAluno(p.texto)}</span>
                    <span className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${ativo ? 'bg-teal text-white' : 'text-teal'}`}>
                      {ativo ? <Square size={11} fill="currentColor" /> : <Play size={13} fill="currentColor" />}
                    </span>
                  </button>
                </li>
              )
            })}
          </ol>
          {ehProfessor && <Checkpoint itens={(parte.checkpoint || []).map((c) => c.texto)} />}
        </section>
      )}
    </div>
  )
}

export function TelaTexto({ bloco }) {
  return (
    <div className="bg-surface rounded-2xl shadow-card p-5 md:p-6">
      <p className="text-[16px] text-ink leading-relaxed whitespace-pre-wrap">{bloco.corpo}</p>
    </div>
  )
}

function TelaClassPlan({ blocos }) {
  if (!blocos.length) return <p className="text-sm text-ink-soft">No class plan for this lesson yet.</p>
  return (
    <div className="bg-surface rounded-2xl shadow-card p-5 md:p-7 space-y-7">
      {blocos.map((b) => (
        <section key={b.id}>
          <h3 className="text-xs font-bold text-ink uppercase tracking-widest mb-2">{b.titulo}</h3>
          <p className="text-[15px] text-ink-soft leading-relaxed whitespace-pre-wrap">{b.corpo}</p>
        </section>
      ))}
    </div>
  )
}

function TelaWrapup({ perguntas, ehProfessor, voz }) {
  return (
    <div>
      <p className="text-[15px] text-ink-soft leading-relaxed mb-5">
        {ehProfessor
          ? 'You can use the wrap-up questions whenever you realize your students still need practicing.'
          : 'Answer these out loud to review the whole lesson. Tap a question to listen.'}
      </p>
      {perguntas.length === 0 && <p className="text-sm text-ink-soft">No wrap-up questions yet.</p>}
      <ol className="bg-surface rounded-2xl shadow-card divide-y divide-line">
        {perguntas.map((texto, i) => {
          const chave = `wu-${i}`
          const ativo = voz.tocando?.chave === chave
          return (
            <li key={i}>
              <button onClick={() => voz.falar(chave, texto)}
                className={`w-full flex items-start gap-3 px-4 py-4 text-left transition ${ativo ? 'bg-teal-soft/60' : 'hover:bg-paper/60'}`}>
                <span className="text-ink-faint tabular-nums text-[15px] w-6 shrink-0 pt-0.5">{i + 1}.</span>
                <span className="flex-1 text-[17px] text-ink leading-snug">{ehProfessor ? texto : textoAluno(texto)}</span>
                <Play size={13} fill="currentColor" className="text-teal shrink-0 mt-1.5" />
              </button>
            </li>
          )
        })}
      </ol>
      {ehProfessor && <Checkpoint itens={FINAL_CHECK} titulo="Final check" />}
    </div>
  )
}

function ItemMenu({ numero, icone: Icone, titulo, sub, onClick, destaque }) {
  return (
    <button onClick={onClick}
      className={`pressionavel w-full flex items-center gap-3 px-4 py-3.5 text-left transition hover:bg-paper/60 ${destaque ? 'font-semibold' : ''}`}>
      {numero != null
        ? <span className="w-7 h-7 rounded-full bg-navy text-white text-xs font-semibold flex items-center justify-center shrink-0">{numero}</span>
        : <span className="w-7 h-7 rounded-full bg-amber-soft text-amber flex items-center justify-center shrink-0"><Icone size={14} /></span>}
      <span className="flex-1 min-w-0">
        <span className="block text-[15px] text-ink">{titulo}</span>
        {sub && <span className="block text-xs text-ink-soft mt-0.5 truncate">{sub}</span>}
      </span>
      <ChevronRight size={17} className="text-ink-faint shrink-0" />
    </button>
  )
}

function resumoParte(item) {
  if (!item.parte) return 'Reading'
  const p = item.parte
  const n = (p.itens || []).length
  const f = (p.frases_repetir || []).length
  const q = (p.perguntas_pratica || []).length
  return [n && `${n} words`, f && `${f} sentences`, q && `${q} questions`].filter(Boolean).join(' · ')
}

// ---------- componente principal ----------
export function LicaoCaderno(props) {
  // aluno tem a lição redesenhada (roteiro + uma frase por vez); professor
  // continua com as listas, que funcionam melhor projetadas na aula
  if ((props.audiencia || 'aluno') !== 'professor') return <LicaoAluno {...props} />
  return <LicaoProfessor {...props} />
}

function LicaoProfessor({ nivel, trio, licao, onTrocarLicao, clienteId, abrirExercicios, audiencia = 'aluno' }) {
  const ehProfessor = audiencia === 'professor'
  const [material, setMaterial] = useState(null)
  const [carregando, setCarregando] = useState(true)
  const [tela, setTela] = useState(null) // null = menu da lição
  const [conteudoAberto, setConteudoAberto] = useState(true)
  const voz = useVoz()
  const topo = useRef(null)

  useEffect(() => {
    let ativo = true
    setCarregando(true)
    supabase.from('materiais_aula').select('titulo, conteudo').eq('nivel', nivel).eq('licao', licao).maybeSingle()
      .then(({ data }) => {
        if (!ativo) return
        setMaterial(data)
        setTela(abrirExercicios && !ehProfessor ? { tipo: 'exercicios' } : null)
        setCarregando(false)
      })
    return () => { ativo = false }
  }, [nivel, licao, abrirExercicios, ehProfessor])

  const { planoAula, conteudo, wrapup } = montarLicao(material, ehProfessor)

  // sequência para o "Next"
  const sequencia = [
    ...(ehProfessor && planoAula.length ? [{ tipo: 'plano', titulo: 'Class Plan' }] : []),
    ...conteudo.map((c, i) => ({ tipo: 'conteudo', indice: i, titulo: c.titulo })),
    ...(wrapup.length || ehProfessor ? [{ tipo: 'wrapup', titulo: 'Wrap-up' }] : []),
    ...(!ehProfessor ? [{ tipo: 'exercicios', titulo: 'Homework' }] : []),
  ]
  const posicao = tela ? sequencia.findIndex((s) => s.tipo === tela.tipo && (s.indice ?? -1) === (tela.indice ?? -1)) : -1
  const anterior = posicao > 0 ? sequencia[posicao - 1] : null
  const proximo = posicao >= 0 ? sequencia[posicao + 1] : null

  function abrir(t) {
    voz.parar()
    setTela(t)
    requestAnimationFrame(() => topo.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }

  const item = tela?.tipo === 'conteudo' ? conteudo[tela.indice] : null
  const tituloTela = tela ? (sequencia[posicao]?.titulo || '') : ''
  const numeroWrap = conteudo.length ? 2 : 1

  return (
    <div className="animar-entrada" ref={topo} style={{ scrollMarginTop: 80 }}>
      <style>{'@keyframes barra-audio { from { width: 0 } to { width: 100% } }'}</style>

      <div role="tablist" aria-label="Lessons in this block" className="grid grid-cols-3 gap-2 mb-5">
        {trio.map((l) => (
          <button key={l.numero} role="tab" aria-selected={l.numero === licao} disabled={l.bloqueada}
            onClick={() => onTrocarLicao(l.numero)}
            className={`h-12 rounded-full text-sm transition flex items-center justify-center gap-1.5 ${
              l.numero === licao ? 'bg-navy text-white font-semibold'
                : l.bloqueada ? 'border border-line text-ink-faint cursor-not-allowed'
                : 'border border-line-strong text-ink hover:bg-surface'}`}>
            {l.bloqueada && <Lock size={13} />} Lesson {pad(l.numero)}
            {l.atual && l.numero !== licao && <span className="w-1.5 h-1.5 rounded-full bg-amber" aria-label="current lesson" />}
          </button>
        ))}
      </div>

      {carregando ? <Carregando /> : !tela ? (
        // ---------- menu da lição ----------
        <div className="animar-entrada">
          <p className="rotulo-aluno mb-1">{nivel} · Lesson {pad(licao)}</p>
          <h2 className="font-display text-2xl font-semibold text-ink mb-4">Lesson {pad(licao)}</h2>

          {sequencia.length === 0 && <p className="text-sm text-ink-soft">Nothing published for this lesson yet.</p>}

          <div className="bg-surface rounded-2xl shadow-card divide-y divide-line overflow-hidden">
            {ehProfessor && planoAula.length > 0 && (
              <ItemMenu icone={ClipboardList} titulo="Class Plan" sub="Warm-up, structure and teacher notes" onClick={() => abrir({ tipo: 'plano' })} />
            )}
            {conteudo.length > 0 && (
              <div>
                <button onClick={() => setConteudoAberto((v) => !v)} aria-expanded={conteudoAberto}
                  className="w-full flex items-center gap-3 px-4 py-3.5 text-left">
                  <span className="w-7 h-7 rounded-full bg-navy text-white text-xs font-semibold flex items-center justify-center shrink-0">1</span>
                  <span className="flex-1 text-[15px] font-semibold text-ink">New Content</span>
                  <ChevronDown size={17} className={`text-ink-faint transition ${conteudoAberto ? 'rotate-180' : ''}`} />
                </button>
                {conteudoAberto && (
                  <div className="pb-1.5">
                    {conteudo.map((c, i) => (
                      <button key={c.chave} onClick={() => abrir({ tipo: 'conteudo', indice: i })}
                        className="w-full flex items-center gap-3 pl-14 pr-4 py-3 text-left hover:bg-paper/60 transition">
                        <span className="flex-1 min-w-0">
                          <span className="flex items-baseline gap-2 text-[15px] text-ink">
                            {c.titulo}
                            {TIPO_PARTE[c.titulo] && <span className="text-[11px] font-semibold uppercase tracking-wider text-amber">{TIPO_PARTE[c.titulo]}</span>}
                          </span>
                          <span className="block text-xs text-ink-soft mt-0.5">{resumoParte(c)}</span>
                        </span>
                        <ChevronRight size={16} className="text-ink-faint shrink-0" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
            {(wrapup.length > 0 || ehProfessor) && (
              <ItemMenu numero={numeroWrap} titulo="Wrap-up" sub={ehProfessor ? `${wrapup.length} review questions · Final check` : `${wrapup.length} questions to review the lesson`} onClick={() => abrir({ tipo: 'wrapup' })} />
            )}
            {!ehProfessor && (
              <ItemMenu numero={numeroWrap + (wrapup.length ? 1 : 0)} titulo="Homework" sub="Exercises to do at home" onClick={() => abrir({ tipo: 'exercicios' })} />
            )}
          </div>

          {sequencia.length > 0 && (
            <button onClick={() => abrir(sequencia[0])}
              className="pressionavel mt-5 w-full h-12 rounded-full bg-navy text-white text-sm font-semibold flex items-center justify-center gap-2">
              <Sparkles size={16} /> Start lesson
            </button>
          )}
        </div>
      ) : (
        // ---------- uma tela da lição ----------
        <div className="animar-entrada" key={`${tela.tipo}-${tela.indice ?? ''}`}>
          <button onClick={() => abrir(null)} className="flex items-center gap-1.5 text-sm text-ink-soft hover:text-ink mb-3">
            <ArrowLeft size={15} /> Lesson {pad(licao)}
          </button>
          <p className="rotulo-aluno mb-1">
            {tela.tipo === 'conteudo' ? `New Content${TIPO_PARTE[tituloTela] ? ` · ${TIPO_PARTE[tituloTela]}` : ''}` : tela.tipo === 'plano' ? 'Teacher only' : `Lesson ${pad(licao)}`}
          </p>
          <h2 className="font-display text-2xl font-semibold text-ink mb-5">{tituloTela}</h2>

          {tela.tipo === 'plano' && <TelaClassPlan blocos={planoAula} />}
          {item?.parte && <TelaParte key={item.chave} item={item} ehProfessor={ehProfessor} voz={voz} />}
          {item?.bloco && <TelaTexto bloco={item.bloco} />}
          {tela.tipo === 'wrapup' && <TelaWrapup perguntas={wrapup} ehProfessor={ehProfessor} voz={voz} />}
          {tela.tipo === 'exercicios' && <ListaExercicios clienteId={clienteId} nivel={nivel} licao={licao} dentroDaLicao />}

          <div className="flex items-center gap-3 mt-8">
            {anterior && (
              <button onClick={() => abrir(anterior)}
                className="h-12 px-4 rounded-full border border-line-strong text-ink text-sm flex items-center gap-1.5">
                <ArrowLeft size={16} /> Previous
              </button>
            )}
            {proximo ? (
              <button onClick={() => abrir(proximo)}
                className="pressionavel h-12 px-5 ml-auto rounded-full bg-navy text-white text-sm font-semibold flex items-center gap-1.5 min-w-0">
                <span className="truncate">Next: {proximo.titulo}</span> <ArrowRight size={16} className="shrink-0" />
              </button>
            ) : (
              <button onClick={() => abrir(null)}
                className="pressionavel h-12 px-5 ml-auto rounded-full bg-teal text-white text-sm font-semibold flex items-center gap-1.5">
                <CheckCircle2 size={16} /> Finish
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
