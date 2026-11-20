import { useEffect, useRef, useState } from 'react'
import { Check, X, ChevronDown, Hourglass, Sparkles } from 'lucide-react'
import { AudioResposta } from '../components/AudioResposta'
import { TIPOS, HABILIDADES, partesProdutivas, calcularNotas, notaDitado, notaDestaque, rotuloTentativa, ehAdaptativa, qecr, INTEGRADAS, NIVEIS } from './montar'
import { corrigirComIA } from './ia'

// Resultado de uma tentativa (o aluno vê; o professor usa as mesmas peças para corrigir).

const ok = (v) => v
  ? <Check size={15} className="text-teal shrink-0" aria-label="correct" />
  : <X size={15} className="text-[#C2412F] shrink-0" aria-label="wrong" />
const norm = (s) => (s || '').trim().toLowerCase()

function Linha({ certo, children }) {
  return <div className="flex items-start gap-2 text-sm text-ink py-1">{ok(certo)}<div className="min-w-0">{children}</div></div>
}

export function Placar({ subnotas, nota, pendente }) {
  return (
    <div className="bg-surface rounded-2xl shadow-card p-5 mb-5">
      {nota != null ? (
        <div className="flex items-end gap-3 mb-4">
          <span className="font-display text-5xl font-semibold text-ink tabular-nums">{nota}</span>
          <span className="text-sm text-ink-soft mb-1.5">/ 160 · estimated score</span>
        </div>
      ) : pendente ? (
        <p className="flex items-center gap-2 text-sm text-ink-soft mb-4"><Hourglass size={16} /> Your teacher will grade the writing and speaking answers. Then you'll see your estimated score.</p>
      ) : null}
      <div className="space-y-3">
        {Object.entries(HABILIDADES).map(([h, nome]) => {
          const s = subnotas?.[h]
          if (!s) return null
          return (
            <div key={h}>
              <div className="flex justify-between text-sm mb-1">
                <span className="text-ink font-medium">{nome}</span>
                <span className="text-ink-soft tabular-nums">{nota != null ? `${s.nota} · ` : ''}{s.pct}%</span>
              </div>
              <div className="h-2 rounded-full bg-line overflow-hidden"><div className="h-full rounded-full bg-teal" style={{ width: `${s.pct}%` }} /></div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ------------------------------------------------------------------ revisão das objetivas
function RevisaoAuto({ item, B, resp = {} }) {
  const ref = B[item.refs[0]]
  switch (item.tipo) {
    case 'rs':
      return (
        <div className="grid grid-cols-2 gap-x-4">
          {item.refs.map((id) => {
            const w = B[id]
            const r = resp[id]
            return (
              <Linha key={id} certo={r === w.real}>
                <span className={w.real ? 'font-semibold' : 'line-through text-ink-soft'}>{w.palavra}</span>
                <span className="text-xs text-ink-faint"> · you: {r === true ? 'yes' : r === false ? 'no' : '—'}</span>
              </Linha>
            )
          })}
        </div>
      )
    case 'fib': {
      const certo = norm(resp.texto) === norm(ref.resto)
      return (
        <Linha certo={certo}>
          {ref.antes}<b>{ref.prefixo}<span className="text-teal">{ref.resto}</span></b>{ref.depois}
          {!certo && <span className="block text-xs text-[#C2412F]">You typed: {ref.prefixo}{resp.texto || '—'}</span>}
        </Linha>
      )
    }
    case 'rc':
      return (
        <p className="text-sm leading-7 text-ink">
          {ref.partes.map((p, i) => {
            if (!p.r) return <span key={i}>{p.t}</span>
            const certo = norm(resp[i]) === norm(p.r)
            return (
              <span key={i}>{p.p}<span className={certo ? 'text-teal font-semibold' : 'font-semibold'}>{certo ? p.r : <><s className="text-[#C2412F]">{resp[i] || '__'}</s>{' '}<span className="text-teal">{p.r}</span></>}</span></span>
            )
          })}
        </p>
      )
    case 'lt': {
      const n = notaDitado(ref.frase, resp.texto)
      return (
        <div className="text-sm">
          <Linha certo={n >= 0.999}><b>{ref.frase}</b></Linha>
          <p className="text-xs text-ink-soft pl-6">You typed: {resp.texto || '—'} · {Math.round(n * 100)}%</p>
        </div>
      )
    }
    case 'ir':
      return (
        <div>
          {ref.paragrafos.flatMap((par, i) => par.map((p, j) => p.opcoes && (
            <Linha key={`${i}-${j}`} certo={resp.palavras?.[`${i}-${j}`] === p.certa}>Missing word: <b>{p.opcoes[p.certa]}</b></Linha>
          ))).filter(Boolean)}
          {[['lacuna', 'Missing sentence'], ['ideia', 'Main idea'], ['titulo', 'Title']].map(([k, r]) => (
            <Linha key={k} certo={resp[k] === ref[k].certa}>{r}: <b>{ref[k].opcoes[ref[k].certa]}</b></Linha>
          ))}
          {ref.destaque.map((d, k) => (
            <Linha key={k} certo={!!notaDestaque(d.resposta, resp.destaque?.[k])}>
              {d.pergunta} <b>“{d.resposta}”</b>
              <span className="block text-xs text-ink-soft">You highlighted: {resp.destaque?.[k] || '—'}</span>
            </Linha>
          ))}
        </div>
      )
    case 'il':
      return (
        <div>
          <p className="text-sm leading-7 text-ink mb-2">
            {ref.completar.map((p, i) => p.r
              ? <b key={i} className={norm(resp.completar?.[i]) === norm(p.r) ? 'text-teal' : ''}>{norm(resp.completar?.[i]) === norm(p.r) ? p.r : <><s className="text-[#C2412F]">{resp.completar?.[i] || '__'}</s> <span className="text-teal">{p.r}</span></>}</b>
              : <span key={i}>{p.t}</span>)}
          </p>
          {ref.turnos.map((t, k) => (
            <Linha key={k} certo={resp.turnos?.[k] === t.certa}>
              <span className="text-ink-soft">“{t.fala}”</span><br /><b>{t.opcoes[t.certa]}</b>
            </Linha>
          ))}
        </div>
      )
    default: return null
  }
}

// ------------------------------------------------------------------ enunciado das produtivas
function Enunciado({ item, B, parte }) {
  const ref = B[item.refs[0]]
  if (item.tipo === 'wap' || item.tipo === 'sap') return <img src={ref.arquivo} alt="" className="w-full max-h-48 object-cover rounded-xl mb-2" />
  if (item.tipo === 'iw') return <p className="text-sm font-medium text-ink mb-2">{parte.chave.endsWith(':1') ? ref.pergunta : ref.seguimento}</p>
  if (item.tipo === 'ws' || item.tipo === 'ss') return <p className="text-sm font-medium text-ink mb-2">{ref.pergunta}</p>
  if (item.tipo === 'rts') return <p className="text-sm font-medium text-ink mb-2">{ref.tema} <span className="text-ink-soft">({ref.pontos.join(' · ')})</span></p>
  if (item.tipo === 'is') return <p className="text-sm font-medium text-ink mb-2">{ref.perguntas[parte.pergunta].texto}</p>
  if (item.tipo === 'il') return <p className="text-xs text-ink-soft mb-2">Model summary: {ref.modelo}</p>
  return null
}

export const RUBRICA = [
  [0, 'No answer / off-topic'], [1, 'Very limited'], [2, 'Basic, many errors'],
  [3, 'Adequate'], [4, 'Good, few errors'], [5, 'Excellent'],
]

export function ParteProdutiva({ item, B, resp, parte, correcao, editavel, onCorrigir }) {
  const c = correcao || {}
  const texto = (parte.audio && c.transcricao) || parte.resposta?.(resp)
  const audio = parte.audio?.(resp)
  return (
    <div className="border border-line rounded-xl p-3.5">
      <p className="text-xs font-semibold uppercase tracking-wider text-ink-soft mb-2">{parte.rotulo}</p>
      <Enunciado item={item} B={B} parte={parte} />
      {parte.audio && (audio ? <AudioResposta caminho={audio} /> : <p className="text-sm text-ink-faint">(no recording)</p>)}
      {(texto || !parte.audio) && (
        <p className={`text-sm whitespace-pre-wrap rounded-lg px-3 py-2 mt-2 ${parte.audio ? 'text-ink-soft bg-paper italic' : 'text-ink bg-paper'}`}>
          {parte.audio && texto ? `Transcript: ${texto}` : texto || '(no answer)'}
        </p>
      )}
      {!parte.audio && texto && <p className="text-[11px] text-ink-faint mt-1">{texto.trim().split(/\s+/).length} words</p>}
      {editavel ? (
        <div className="mt-3">
          <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Grade">
            {RUBRICA.map(([n, r]) => (
              <button key={n} role="radio" aria-checked={c.nota === n} title={r} onClick={() => onCorrigir({ ...c, nota: n })}
                className={`pressionavel w-10 h-10 rounded-lg text-sm font-bold border ${c.nota === n ? 'bg-navy text-white border-navy' : 'bg-surface text-ink border-line'}`}>{n}</button>
            ))}
          </div>
          {c.nota != null && <p className="text-[11px] text-ink-soft mt-1">{RUBRICA[c.nota][1]}</p>}
          <input value={c.comentario || ''} onChange={(e) => onCorrigir({ ...c, comentario: e.target.value })} placeholder="Comment for the student (optional)"
            className="w-full mt-2 border border-line rounded-lg px-2.5 py-1.5 text-xs text-teal bg-teal-soft/40 focus:outline-none focus:ring-2 focus:ring-teal/40" />
        </div>
      ) : c.nota != null ? (
        <div className="mt-2.5 flex items-start gap-2">
          <span className="shrink-0 rounded-md bg-teal-soft text-teal text-xs font-bold px-2 py-1">{c.nivel != null ? NIVEIS[Math.min(5, Math.max(0, Math.round(c.nivel) - 1))] : `${c.nota}/5`}</span>
          {c.comentario && <p className="text-sm text-teal">{c.comentario}</p>}
        </div>
      ) : null}
    </div>
  )
}

// ------------------------------------------------------------------ um item inteiro
export function RevisaoItem({ item, B, tentativa, correcao, editavel, onCorrigir, aberto: abertoInicial }) {
  const [aberto, setAberto] = useState(!!abertoInicial)
  const resp = tentativa.respostas?.[item.id] || {}
  const a = tentativa.auto?.[item.id]
  const partes = partesProdutivas(item)
  return (
    <div className="bg-surface rounded-xl shadow-card">
      <button onClick={() => setAberto((v) => !v)} className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left" aria-expanded={aberto}>
        <span className="text-sm font-semibold text-ink">{TIPOS[item.tipo].nome}</span>
        <span className="flex items-center gap-2 text-xs text-ink-soft tabular-nums">
          {a && `${Math.round((a.acertos / a.total) * 100)}%`}
          {partes.length > 0 && (() => {
            const ns = partes.map((p) => correcao?.[p.chave]?.nota).filter((n) => n != null)
            return ns.length === partes.length ? `${a ? ' · ' : ''}${ns.reduce((x, y) => x + y, 0)}/${partes.length * 5}` : `${a ? ' · ' : ''}to grade`
          })()}
          <ChevronDown size={16} className={`transition ${aberto ? 'rotate-180' : ''}`} />
        </span>
      </button>
      {aberto && (
        <div className="px-4 pb-4 space-y-3">
          {a && <RevisaoAuto item={item} B={B} resp={resp} />}
          {partes.map((p) => (
            <ParteProdutiva key={p.chave} item={item} B={B} resp={resp} parte={p} correcao={correcao?.[p.chave]}
              editavel={editavel} onCorrigir={(c) => onCorrigir(p.chave, c)} />
          ))}
        </div>
      )}
    </div>
  )
}

// ------------------------------------------------------------------ relatório da prova adaptativa
const FAIXAS = [['A1', 10, 35], ['A2', 40, 60], ['B1', 65, 95], ['B2', 100, 125], ['C1', 130, 150], ['C2', 155, 160]]
const SIGNIFICADO = {
  A1: 'Can understand and use very simple, familiar expressions and basic phrases.',
  A2: 'Can understand frequently used expressions and communicate in simple, routine tasks.',
  B1: 'Can deal with most everyday situations, describe experiences and give brief reasons and explanations.',
  B2: 'Can interact with a degree of fluency and spontaneity and produce clear, detailed text on a wide range of subjects.',
  C1: 'Can express ideas fluently and spontaneously and use language flexibly for social, academic and professional purposes.',
  C2: 'Can understand virtually everything heard or read and express themselves precisely, even in complex situations.',
}
const pos160 = (n) => `${((n - 10) / 150) * 100}%`

function Escala({ nota }) {
  return (
    <div className="mt-5">
      <div className="relative h-2.5 rounded-full overflow-hidden flex">
        {FAIXAS.map(([n, a, b], i) => (
          <div key={n} className="h-full" style={{ width: `${((b - a + (i ? 5 : 0)) / 150) * 100}%`, background: ['#E8EDF7', '#D5DFF0', '#BCCDE9', '#9BB5DF', '#7799D1', '#557DC2'][i] }} />
        ))}
      </div>
      <div className="relative h-5">
        <span className="absolute -top-[18px] w-3.5 h-3.5 rounded-full bg-navy border-2 border-white shadow" style={{ left: `calc(${pos160(nota)} - 7px)` }} />
        {FAIXAS.map(([n, a]) => <span key={n} className="absolute top-1 text-[10px] font-semibold text-ink-faint" style={{ left: pos160(a) }}>{n}</span>)}
      </div>
    </div>
  )
}

function Barra({ nome, nota, desc }) {
  return (
    <div>
      <div className="flex justify-between items-baseline mb-1.5">
        <span className="text-sm font-semibold text-ink">{nome}{desc && <span className="text-[11px] font-normal text-ink-faint ml-1.5">{desc}</span>}</span>
        <span className="text-lg font-bold text-ink tabular-nums">{nota ?? '—'}</span>
      </div>
      <div className="h-2 rounded-full bg-line overflow-hidden"><div className="h-full rounded-full bg-navy" style={{ width: nota ? pos160(nota) : 0 }} /></div>
    </div>
  )
}

export function Relatorio({ tentativa }) {
  const nota = tentativa.nota_estimada
  const sub = tentativa.subnotas || {}
  const integ = sub._integradas || {}
  const nivel = qecr(nota)
  return (
    <div className="bg-surface rounded-3xl shadow-card overflow-hidden mb-5">
      <div className="bg-[#0E1733] text-white px-6 pt-6 pb-5">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#F3D58C]">Overall score</p>
        <div className="flex items-end gap-4 mt-1">
          <span className="text-7xl font-bold tabular-nums leading-none">{nota}</span>
          <span className="mb-2">
            <span className="block text-sm text-white/70">out of 160</span>
            <span className="inline-block mt-1 rounded-md bg-white/15 px-2 py-0.5 text-xs font-bold">CEFR {nivel}</span>
          </span>
        </div>
        <p className="text-sm text-white/80 mt-3 max-w-md">{SIGNIFICADO[nivel]}</p>
      </div>
      <div className="px-6 pt-1 pb-6">
        <Escala nota={nota} />
        <p className="text-xs font-semibold uppercase tracking-widest text-ink-soft mt-4 mb-3">Subscores</p>
        <div className="grid sm:grid-cols-2 gap-x-8 gap-y-4">
          {Object.entries(HABILIDADES).map(([h, n]) => <Barra key={h} nome={n} nota={sub[h]?.nota} />)}
        </div>
        {Object.keys(integ).length > 0 && (
          <>
            <p className="text-xs font-semibold uppercase tracking-widest text-ink-soft mt-6 mb-3">Integrated subscores</p>
            <div className="grid sm:grid-cols-2 gap-x-8 gap-y-4">
              {Object.entries(INTEGRADAS).map(([k, g]) => <Barra key={k} nome={g.nome} desc={g.desc} nota={integ[k]} />)}
            </div>
          </>
        )}
      </div>
    </div>
  )
}

// Corrige escrita e fala com IA logo depois do envio (uma vez por tentativa)
function useCorrecaoIA(tentativa, B, onAtualizada) {
  const [estado, setEstado] = useState(null) // null | { feitos, total, hab } | { erro }
  const iniciada = useRef(null)
  useEffect(() => {
    if (tentativa.status !== 'aguardando' || iniciada.current === tentativa.id) return
    iniciada.current = tentativa.id
    setEstado({ feitos: 0, total: 1 })
    corrigirComIA(tentativa, B, (feitos, total, hab) => setEstado({ feitos, total, hab }))
      .then((t) => { setEstado(null); onAtualizada?.(t) })
      .catch((e) => setEstado({ erro: e.message }))
  }, [tentativa.id, tentativa.status]) // eslint-disable-line react-hooks/exhaustive-deps
  return estado
}

function Calculando({ estado }) {
  if (estado.erro) {
    return (
      <div className="bg-amber-soft rounded-2xl px-5 py-4 mb-5 text-sm text-ink">
        <p className="font-semibold mb-1 flex items-center gap-2"><Hourglass size={16} /> Your teacher will grade the writing and speaking</p>
        <p className="text-ink-soft">The automatic scoring didn't work this time ({estado.erro}). Your answers are saved.</p>
      </div>
    )
  }
  const pct = estado.total ? Math.round((estado.feitos / estado.total) * 100) : 0
  return (
    <div className="bg-surface rounded-3xl shadow-card px-6 py-10 mb-5 text-center" role="status">
      <Sparkles size={30} className="mx-auto text-amber animate-pulse" />
      <p className="font-display text-2xl font-semibold text-ink mt-3">Calculating your score…</p>
      <p className="text-sm text-ink-soft mt-1">{estado.hab === 'speaking' ? 'Listening to your speaking answers' : estado.hab === 'writing' ? 'Reading your writing' : 'Checking your answers'}. This takes up to a minute.</p>
      <div className="h-1.5 rounded-full bg-line overflow-hidden max-w-xs mx-auto mt-5"><div className="h-full bg-amber transition-all duration-700" style={{ width: `${Math.max(8, pct)}%` }} /></div>
    </div>
  )
}

export function Resultado({ tentativa, B, onAtualizada }) {
  const ia = useCorrecaoIA(tentativa, B, onAtualizada)
  const adaptativa = ehAdaptativa(tentativa)
  const notas = tentativa.status === 'corrigido' || tentativa.status === 'auto'
    ? { subnotas: tentativa.subnotas, nota: tentativa.nota_estimada }
    : calcularNotas(tentativa.itens, tentativa.auto, {})
  const titulo = rotuloTentativa(tentativa)
  return (
    <div>
      <p className="rotulo-aluno">{tentativa.modo === 'simulado' ? 'Result' : 'Practice result'}</p>
      <h2 className="font-display text-3xl font-semibold text-ink mt-1 mb-4">{titulo}</h2>
      {ia ? <Calculando estado={ia} />
        : adaptativa && tentativa.nota_estimada ? <Relatorio tentativa={tentativa} />
        : <Placar subnotas={notas.subnotas} nota={tentativa.modo === 'simulado' ? tentativa.nota_estimada : null} pendente={tentativa.status === 'aguardando'} />}
      {tentativa.feedback && (
        <div className="bg-teal-soft rounded-2xl px-4 py-3 mb-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-teal mb-1">Teacher's feedback</p>
          <p className="text-sm text-ink whitespace-pre-wrap">{tentativa.feedback}</p>
        </div>
      )}
      <h3 className="font-display text-lg font-semibold text-ink mb-3">Review your answers</h3>
      <div className="space-y-2 mb-6">
        {tentativa.itens.map((it) => (
          <RevisaoItem key={it.id} item={it} B={B} tentativa={tentativa} correcao={tentativa.correcao} aberto={tentativa.itens.length === 1} />
        ))}
      </div>
      {tentativa.modo === 'simulado' && <p className="text-[11px] text-ink-faint">The score is an estimate from this practice test, on the same 10–160 scale. Writing and speaking are scored automatically by AI and may be reviewed by your teacher. It is not an official Duolingo English Test result.</p>}
    </div>
  )
}
