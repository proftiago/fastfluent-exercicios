import { useState } from 'react'
import { Sparkles, Target, MessageCircle, AlertTriangle, ListChecks, Lightbulb, Check } from 'lucide-react'
import { rotuloNumero, intervalo, CRITERIOS } from './montar'

// Gráfico simples da evolução: uma barra por Consolidation (a atual em destaque)
export function Evolucao({ historico, atualId }) {
  if (!historico?.length) return null
  return (
    <div className="flex items-end gap-3 h-28" aria-label="Evolução das notas">
      {historico.map((h) => (
        <div key={h.id} className="flex flex-col items-center gap-1 flex-1 min-w-0">
          <span className="text-xs font-semibold text-ink tabular-nums">{h.nota ?? '—'}</span>
          <div className={`w-full max-w-10 rounded-t-lg ${h.id === atualId ? 'bg-amber' : 'bg-line'}`}
            style={{ height: `${Math.max(6, ((h.nota || 0) / 10) * 72)}px` }} />
          <span className="text-[10px] text-ink-soft truncate w-full text-center">{h.nivel.slice(0, 4)} {String(h.numero).padStart(2, '0')}</span>
        </div>
      ))}
    </div>
  )
}

function Cabecalho({ c, subtitulo }) {
  const [ini, fim] = intervalo(c.numero)
  return (
    <div className="bg-surface rounded-3xl shadow-card p-5 flex items-center gap-4">
      <div className="w-20 h-20 rounded-2xl bg-navy text-white flex flex-col items-center justify-center shrink-0">
        <span className="font-display text-3xl font-semibold tabular-nums leading-none">{c.nota ?? '—'}</span>
        <span className="text-[10px] uppercase tracking-widest text-white/70 mt-1">nota</span>
      </div>
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-widest text-amber">{c.nivel} · lições {ini}–{fim}</p>
        <p className="font-display text-xl font-semibold text-ink leading-tight mt-0.5">{rotuloNumero(c.numero)}</p>
        {subtitulo && <p className="text-sm text-ink-soft mt-1">{subtitulo}</p>}
      </div>
    </div>
  )
}

function Notas({ notas }) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {CRITERIOS.map((k) => (
        <div key={k.chave} className="bg-surface border border-line rounded-xl px-3 py-2 flex items-center justify-between">
          <span className="text-sm text-ink-soft">{k.rotulo}</span>
          <span className="font-semibold text-ink tabular-nums">{notas?.[k.chave] ?? '—'}</span>
        </div>
      ))}
    </div>
  )
}

const Secao = ({ icone: Icone, titulo, children }) => (
  <section className="space-y-2">
    <h3 className="flex items-center gap-2 text-sm font-semibold text-ink-soft"><Icone size={15} /> {titulo}</h3>
    {children}
  </section>
)

// O que o aluno vê. `onSalvarTreino` só existe na tela do aluno.
export function RelatorioAluno({ c, historico, onSalvarTreino }) {
  const r = c.relatorio_aluno || {}
  const [treino, setTreino] = useState(c.treino || {})
  const [salvo, setSalvo] = useState(false)
  async function salvar() {
    await onSalvarTreino?.(treino)
    setSalvo(true)
    setTimeout(() => setSalvo(false), 2500)
  }
  return (
    <div className="space-y-6">
      <Cabecalho c={c} subtitulo={r.resumo} />
      {historico?.length > 1 && (
        <Secao icone={Sparkles} titulo="Sua evolução"><div className="bg-surface rounded-2xl shadow-card p-4"><Evolucao historico={historico} atualId={c.id} /></div></Secao>
      )}
      <Notas notas={c.notas} />
      {r.pontos_fortes?.length > 0 && (
        <Secao icone={Check} titulo="Você mandou bem em">
          <ul className="bg-surface rounded-2xl shadow-card p-4 space-y-2">
            {r.pontos_fortes.map((p, i) => <li key={i} className="flex gap-2 text-[15px] text-ink"><span className="text-teal">•</span>{p}</li>)}
          </ul>
        </Secao>
      )}
      {r.treinar?.length > 0 && (
        <Secao icone={Target} titulo="Para treinar">
          <div className="space-y-2">
            {r.treinar.map((t, i) => (
              <div key={i} className="bg-surface rounded-2xl shadow-card p-4 space-y-1.5">
                <p className="font-semibold text-ink">{t.titulo}</p>
                {t.voce_disse && <p className="text-sm text-ink-soft"><span className="line-through decoration-red-400/70">{t.voce_disse}</span></p>}
                <p className="text-[15px] text-teal font-medium">{t.correto}</p>
                {t.dica && <p className="text-sm text-ink-soft">{t.dica}</p>}
              </div>
            ))}
          </div>
        </Secao>
      )}
      {r.treino?.length > 0 && (
        <Secao icone={MessageCircle} titulo="Treino: responda em inglês">
          <div className="space-y-3">
            {r.treino.map((q, i) => (
              <div key={i} className="bg-surface rounded-2xl shadow-card p-4 space-y-2">
                <p className="font-medium text-ink">{q.pergunta}</p>
                {onSalvarTreino
                  ? <textarea value={treino[i] || ''} onChange={(e) => setTreino({ ...treino, [i]: e.target.value })} rows={2}
                      placeholder="Write your answer…" className="w-full border border-line rounded-xl px-3 py-2 text-[15px] text-ink bg-paper focus:outline-none focus:ring-2 focus:ring-amber/50" />
                  : treino[i] && <p className="text-sm text-ink bg-paper rounded-xl px-3 py-2">{treino[i]}</p>}
                {q.exemplo && (
                  <details className="text-sm text-ink-soft"><summary className="cursor-pointer select-none">Ver um exemplo</summary><p className="mt-1 italic">{q.exemplo}</p></details>
                )}
              </div>
            ))}
            {onSalvarTreino && (
              <button onClick={salvar} className="pressionavel w-full bg-navy text-white rounded-xl py-3 font-semibold">
                {salvo ? 'Salvo!' : 'Salvar respostas'}
              </button>
            )}
          </div>
        </Secao>
      )}
      {r.mensagem && <p className="text-center font-display text-lg text-ink px-4">{r.mensagem}</p>}
    </div>
  )
}

// O que o professor vê: o que rever, atividades e perguntas extras
export function RelatorioProfessor({ c, nomeAluno }) {
  const r = c.relatorio_professor || {}
  return (
    <div className="space-y-6">
      <Cabecalho c={c} subtitulo={nomeAluno} />
      {r.atencao && (
        <div className="flex gap-2 bg-amber-soft text-ink rounded-2xl p-4 text-sm"><AlertTriangle size={17} className="text-amber shrink-0 mt-0.5" />{r.atencao}</div>
      )}
      {r.resumo && <p className="text-[15px] text-ink leading-relaxed">{r.resumo}</p>}
      <Notas notas={c.notas} />
      {r.rever?.length > 0 && (
        <Secao icone={ListChecks} titulo="Rever nas próximas aulas">
          <div className="space-y-2">
            {r.rever.map((t, i) => (
              <div key={i} className="bg-surface border border-line rounded-2xl p-4 space-y-2">
                <p className="font-semibold text-ink">{t.tema}</p>
                <p className="text-sm text-ink-soft">{t.motivo}</p>
                <p className="text-sm text-ink"><span className="font-semibold">Atividade: </span>{t.atividade}</p>
                {t.dica_aluno && <p className="text-sm text-ink flex gap-1.5"><Lightbulb size={15} className="text-amber shrink-0 mt-0.5" /><span><span className="font-semibold">Dica para o aluno: </span>{t.dica_aluno}</span></p>}
              </div>
            ))}
          </div>
        </Secao>
      )}
      {r.perguntas_extras?.length > 0 && (
        <Secao icone={MessageCircle} titulo="Perguntas extras para as próximas aulas">
          <ol className="bg-surface border border-line rounded-2xl p-4 space-y-1.5 list-decimal list-inside text-[15px] text-ink">
            {r.perguntas_extras.map((p, i) => <li key={i}>{p}</li>)}
          </ol>
        </Secao>
      )}
      {r.ia === false && <p className="text-xs text-ink-faint">Relatório simples (a IA não respondeu{r.erro_ia ? `: ${r.erro_ia}` : ''}). Você pode gerar de novo.</p>}
    </div>
  )
}
