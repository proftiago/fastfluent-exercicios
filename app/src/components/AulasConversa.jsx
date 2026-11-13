import { useEffect, useState } from 'react'
import { MessagesSquare, ChevronRight, ChevronLeft } from 'lucide-react'
import { supabase } from '../lib/supabaseClient'
import { NavTopo } from './NavTopo'

// Aulas de conversação (materiais_aula com conteudo.formato = 'conversa'), só na área
// do professor. Modelo Fast Fluent de 60 min: warm-up e vocabulário, cenário, discussão, role-play.

export function useAulasConversa() {
  const [aulas, setAulas] = useState([])
  useEffect(() => {
    let vivo = true
    supabase.from('materiais_aula').select('id, nivel, licao, titulo, conteudo')
      .eq('conteudo->>formato', 'conversa').eq('publicado', true).order('licao')
      .then(({ data }) => { if (vivo) setAulas(data || []) })
    return () => { vivo = false }
  }, [])
  return aulas
}

function Parte({ numero, titulo, minutos, children }) {
  return (
    <section className="rounded-2xl border border-line bg-surface p-5 shadow-card">
      <h3 className="font-display text-lg font-semibold text-ink leading-snug">
        Part {numero}: {titulo} <span className="whitespace-nowrap font-sans text-sm font-medium text-ink-faint">({minutos} mins)</span>
      </h3>
      <div className="mt-4 space-y-4">{children}</div>
    </section>
  )
}

function Rotulado({ titulo, texto }) {
  return (
    <p className="text-[15px] leading-relaxed text-ink">
      <strong className="font-semibold">{titulo}:</strong> {texto}
    </p>
  )
}

function Aula({ aula, anterior, proxima, onAbrir }) {
  const c = aula.conteudo
  return (
    <article className="space-y-4 animar-entrada">
      <header className="pt-1">
        <p className="text-xs font-semibold uppercase tracking-widest text-ink-faint">{c.unidade}</p>
        <h2 className="mt-1 font-display text-2xl font-semibold text-ink leading-tight">
          Lesson Plan: {aula.titulo} <span className="font-normal">– {c.subtitulo}</span>
        </h2>
        <dl className="mt-3 space-y-1 text-sm text-ink-soft">
          <div><dt className="inline font-semibold text-ink">Level: </dt><dd className="inline">{c.nivel_cefr}</dd></div>
          <div><dt className="inline font-semibold text-ink">Focus: </dt><dd className="inline">{c.foco}</dd></div>
          <div><dt className="inline font-semibold text-ink">Topic: </dt><dd className="inline">{c.topico}</dd></div>
        </dl>
      </header>

      <Parte numero={1} titulo="Warm-up & Vocabulary Preview" minutos={10}>
        <p className="text-sm text-ink-soft">Before opening the floor for discussion, introduce or review these terms:</p>
        <ul className="space-y-2.5">
          {c.vocabulario.map((v) => (
            <li key={v.termo} className="text-[15px] leading-snug text-ink">
              <strong className="font-semibold">{v.termo}</strong> <span className="text-ink-soft">({v.pt})</span>
            </li>
          ))}
        </ul>
        <div className="rounded-xl bg-amber-soft p-4">
          <Rotulado titulo="Warm-up Question" texto={c.warmup} />
        </div>
      </Parte>

      <Parte numero={2} titulo="The Scenario / Context" minutos={10}>
        {c.cenario.map((x) => <Rotulado key={x.titulo} titulo={x.titulo} texto={x.texto} />)}
      </Parte>

      <Parte numero={3} titulo="Discussion Prompts" minutos={25}>
        <ol className="space-y-4">
          {c.perguntas.map((p) => <li key={p.titulo}><Rotulado titulo={p.titulo} texto={p.texto} /></li>)}
        </ol>
      </Parte>

      <Parte numero={4} titulo="Roleplay / Real-Life Dilemma" minutos={15}>
        <Rotulado titulo="The Setup" texto={c.roleplay.setup} />
        <div>
          <p className="mb-2 text-[15px] font-semibold text-ink">The Roles:</p>
          <div className="space-y-3">
            {c.roleplay.papeis.map((r) => <Rotulado key={r.quem} titulo={r.quem} texto={r.texto} />)}
          </div>
        </div>
      </Parte>

      <nav className="grid grid-cols-2 gap-3 pb-2">
        {anterior ? (
          <button onClick={() => onAbrir(anterior)} className="pressionavel flex items-center gap-1.5 rounded-2xl border border-line bg-surface p-3 text-left text-sm font-medium text-ink">
            <ChevronLeft size={16} className="shrink-0" /> <span className="truncate">{anterior.titulo}</span>
          </button>
        ) : <span />}
        {proxima ? (
          <button onClick={() => onAbrir(proxima)} className="pressionavel flex items-center justify-end gap-1.5 rounded-2xl border border-line bg-surface p-3 text-right text-sm font-medium text-ink">
            <span className="truncate">{proxima.titulo}</span> <ChevronRight size={16} className="shrink-0" />
          </button>
        ) : <span />}
      </nav>
    </article>
  )
}

export function CartaoConversa({ aulas, onAbrir }) {
  const series = [...new Set(aulas.map((a) => a.nivel))]
  if (!series.length) return null
  return (
    <section className="mb-7">
      <h2 className="font-display text-lg font-semibold text-ink mb-3">Conversation classes</h2>
      <div className="space-y-3">
        {series.map((s) => {
          const lista = aulas.filter((a) => a.nivel === s)
          return (
            <button key={s} onClick={() => onAbrir(s)} className="pressionavel flex w-full items-center gap-3 rounded-2xl border border-line-strong bg-surface p-4 text-left hover:shadow-card">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-soft text-amber"><MessagesSquare size={22} /></span>
              <span className="min-w-0 flex-1">
                <span className="block font-display font-semibold text-ink">{s}</span>
                <span className="block text-sm text-ink-soft">{lista.length} lessons · {lista[0].conteudo.nivel_cefr} · 60 min each</span>
              </span>
              <ChevronRight size={18} className="shrink-0 text-ink-faint" />
            </button>
          )
        })}
      </div>
    </section>
  )
}

export function AulasConversa({ aulas, serie, onSair }) {
  const [aberta, setAberta] = useState(null)
  const lista = aulas.filter((a) => a.nivel === serie)
  const i = aberta ? lista.findIndex((a) => a.id === aberta.id) : -1

  function abrir(a) {
    setAberta(a)
    window.scrollTo(0, 0)
  }

  return (
    <div>
      <NavTopo
        onVoltar={() => (aberta ? setAberta(null) : onSair())}
        onHome={onSair}
        titulo={aberta ? `${serie} · ${aberta.conteudo.unidade.split(' · ')[0]}` : `${serie} · Conversation`}
      />
      {aberta ? (
        <Aula aula={aberta} anterior={lista[i - 1]} proxima={lista[i + 1]} onAbrir={abrir} />
      ) : (
        <ul className="space-y-3">
          {lista.map((a) => (
            <li key={a.id}>
              <button onClick={() => abrir(a)} className="pressionavel flex w-full items-center gap-3 rounded-2xl border border-line bg-surface p-4 text-left hover:shadow-card">
                <span className="w-7 shrink-0 font-display text-lg font-bold text-amber">{a.licao}</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-xs font-medium text-ink-faint">{a.conteudo.unidade}</span>
                  <span className="block font-display font-semibold text-ink">{a.titulo}</span>
                  <span className="block text-sm leading-snug text-ink-soft">{a.conteudo.subtitulo}</span>
                </span>
                <ChevronRight size={18} className="shrink-0 text-ink-faint" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
