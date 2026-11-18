import { useState } from 'react'
import { Check, X, ChevronDown, Hourglass } from 'lucide-react'
import { AudioResposta } from '../components/AudioResposta'
import { TIPOS, HABILIDADES, partesProdutivas, calcularNotas, notaDitado, notaDestaque, rotuloTentativa } from './montar'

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
  const texto = parte.resposta?.(resp)
  const audio = parte.audio?.(resp)
  const c = correcao || {}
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
          <span className="shrink-0 rounded-md bg-teal-soft text-teal text-xs font-bold px-2 py-1">{c.nota}/5</span>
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

export function Resultado({ tentativa, B }) {
  const notas = tentativa.status === 'corrigido' || tentativa.status === 'auto'
    ? { subnotas: tentativa.subnotas, nota: tentativa.nota_estimada }
    : calcularNotas(tentativa.itens, tentativa.auto, {})
  const titulo = rotuloTentativa(tentativa)
  return (
    <div>
      <p className="rotulo-aluno">{tentativa.modo === 'simulado' ? 'Result' : 'Practice result'}</p>
      <h2 className="font-display text-3xl font-semibold text-ink mt-1 mb-4">{titulo}</h2>
      <Placar subnotas={notas.subnotas} nota={tentativa.modo === 'simulado' ? tentativa.nota_estimada : null} pendente={tentativa.status === 'aguardando'} />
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
      {tentativa.modo === 'simulado' && <p className="text-[11px] text-ink-faint">The estimated score is an approximation based on this practice test, on the 10–160 scale. It is not an official Duolingo English Test result.</p>}
    </div>
  )
}
