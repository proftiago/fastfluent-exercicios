import { useEffect, useMemo, useRef, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import { Carregando } from '../components/Carregando'
import { Check, X, Minus, RefreshCw, Sparkles, Send, Repeat2, MessageCircleQuestion } from 'lucide-react'
import { CRITERIOS, carregarBancos, sortearItens, trocarItem, resumoMarcas, notaPorPct, notaGeral, rotuloNumero, intervalo } from './montar'
import { RelatorioAluno, RelatorioProfessor } from './Relatorios'

// Professor aplica a Consolidation na aula: lê em voz alta (o aluno não vê a tela),
// marca cada item, dá as notas e gera os relatórios.

const OPCOES = [
  { r: 'ok', rotulo: 'Good', icone: Check, ativo: 'bg-teal text-white border-teal' },
  { r: 'ajuda', rotulo: 'With help', icone: Minus, ativo: 'bg-amber text-white border-amber' },
  { r: 'nao', rotulo: "Couldn't", icone: X, ativo: 'bg-red-500 text-white border-red-500' },
]

function Item({ it, marca, onMarcar, onObs, onTrocar, podeTrocar }) {
  return (
    <div className="bg-surface border border-line rounded-2xl p-4 space-y-3">
      <div className="flex items-start gap-3">
        <span className="text-[11px] font-mono font-semibold text-ink-soft bg-paper rounded-md px-1.5 py-0.5 shrink-0 mt-1">L{String(it.licao).padStart(2, '0')}</span>
        <p className="flex-1 text-lg leading-snug text-ink">{it.texto}</p>
        {podeTrocar && !marca?.r && (
          <button onClick={onTrocar} title="Swap for another one from the same lesson" className="text-ink-faint hover:text-ink p-1 shrink-0"><RefreshCw size={15} /></button>
        )}
      </div>
      <div className="grid grid-cols-3 gap-2">
        {OPCOES.map((o) => (
          <button key={o.r} onClick={() => onMarcar(marca?.r === o.r ? null : o.r)}
            className={`pressionavel flex items-center justify-center gap-1.5 border rounded-xl py-2.5 text-sm font-medium transition ${marca?.r === o.r ? o.ativo : 'border-line text-ink-soft bg-paper'}`}>
            <o.icone size={15} /> {o.rotulo}
          </button>
        ))}
      </div>
      {(marca?.r === 'ajuda' || marca?.r === 'nao') && (
        <input value={marca.obs || ''} onChange={(e) => onObs(e.target.value)}
          placeholder="What did the student say? (optional, e.g. “I have went”)"
          className="w-full border border-line rounded-lg px-3 py-2 text-sm text-ink bg-paper focus:outline-none focus:ring-2 focus:ring-amber/50" />
      )}
    </div>
  )
}

function Passo({ valor, onMudar, passo = 1, sugestao }) {
  const fmt = (v) => (v == null ? '—' : Number.isInteger(v) ? v : v.toFixed(1))
  return (
    <div className="flex items-center gap-2">
      <button onClick={() => onMudar(Math.max(1, (valor ?? sugestao ?? 5) - passo))} className="w-8 h-8 rounded-full bg-paper text-ink-soft hover:bg-line">−</button>
      <span className={`w-10 text-center font-semibold tabular-nums ${valor == null ? 'text-ink-faint' : 'text-ink'}`}>{fmt(valor ?? sugestao)}</span>
      <button onClick={() => onMudar(Math.min(10, (valor ?? sugestao ?? 5) + passo))} className="w-8 h-8 rounded-full bg-amber-soft text-amber hover:bg-amber hover:text-white">+</button>
    </div>
  )
}

export function AplicarConsolidacao({ aluno, turma, numero, onVoltar }) {
  const [c, setC] = useState(null)
  const [bancos, setBancos] = useState(null)
  const [erro, setErro] = useState('')
  const [ocupado, setOcupado] = useState('')
  const [aba, setAba] = useState('aplicar')
  const [historico, setHistorico] = useState([])
  const salvarTimer = useRef(null)

  useEffect(() => {
    let ativo = true
    ;(async () => {
      const b = await carregarBancos(supabase, turma.nivel, numero)
      let { data } = await supabase.from('consolidacoes').select('*').eq('cliente_id', aluno.id).eq('nivel', turma.nivel).eq('numero', numero).maybeSingle()
      if (!data) {
        const itens = sortearItens(b, numero, aluno.id * 31 + numero)
        // upsert sem sobrescrever: se outra aba (ou o modo de desenvolvimento) criou antes, usa a que já existe
        await supabase.from('consolidacoes').upsert({ cliente_id: aluno.id, turma_id: turma.id, nivel: turma.nivel, numero, itens },
          { onConflict: 'cliente_id,nivel,numero', ignoreDuplicates: true })
        const r = await supabase.from('consolidacoes').select('*').eq('cliente_id', aluno.id).eq('nivel', turma.nivel).eq('numero', numero).maybeSingle()
        if (r.error || !r.data) { if (ativo) setErro(r.error?.message || 'Could not create the Consolidation.'); return }
        data = r.data
      }
      const { data: h } = await supabase.from('consolidacoes').select('id, nivel, numero, nota, criado_em').eq('cliente_id', aluno.id).not('nota', 'is', null).order('criado_em')
      if (!ativo) return
      setBancos(b); setC(data); setHistorico(h || [])
      if (data.relatorio_aluno) setAba('professor')
    })()
    return () => { ativo = false }
  }, [aluno.id, turma.id, turma.nivel, numero])

  // as mudanças se acumulam enquanto o professor marca: salva o estado todo
  function mudarCampos(campos) {
    setC((atual) => {
      const novo = { ...atual, ...campos }
      clearTimeout(salvarTimer.current)
      salvarTimer.current = setTimeout(async () => {
        const { error } = await supabase.from('consolidacoes').update({
          itens: novo.itens, marcas: novo.marcas, notas: novo.notas, nota: novo.nota, atualizado_em: new Date().toISOString(),
        }).eq('id', novo.id)
        if (error) setErro(error.message)
      }, 600)
      return novo
    })
  }
  useEffect(() => () => clearTimeout(salvarTimer.current), [])

  const resumo = useMemo(() => (c ? resumoMarcas(c.itens, c.marcas) : null), [c])
  const sugestao = notaPorPct(resumo?.pct)

  if (erro && !c) return <p className="text-sm text-red-500">{erro}</p>
  if (!c || !bancos) return <Carregando />

  const [ini, fim] = intervalo(numero)
  const frases = c.itens.filter((it) => it.tipo === 'frase')
  const perguntas = c.itens.filter((it) => it.tipo === 'pergunta')
  const marcar = (chave, r) => mudarCampos({ marcas: { ...c.marcas, [chave]: r ? { ...(c.marcas[chave] || {}), r } : undefined } })
  const obs = (chave, texto) => mudarCampos({ marcas: { ...c.marcas, [chave]: { ...(c.marcas[chave] || {}), obs: texto } } })
  const notasEfetivas = Object.fromEntries(CRITERIOS.map((k) => [k.chave, c.notas?.[k.chave] ?? sugestao]))
  const notaFinal = c.nota ?? notaGeral(notasEfetivas)

  async function gerar() {
    setErro(''); setOcupado('gerar')
    clearTimeout(salvarTimer.current)
    const notas = notasEfetivas
    const nota = notaFinal
    const { error: e1 } = await supabase.from('consolidacoes').update({ itens: c.itens, marcas: c.marcas, notas, nota, atualizado_em: new Date().toISOString() }).eq('id', c.id)
    if (e1) { setErro(e1.message); setOcupado(''); return }
    const { data, error } = await supabase.functions.invoke('consolidacao', { body: { id: c.id, acao: 'relatorio' } })
    setOcupado('')
    if (error || data?.erro) { setErro(data?.erro || error.message); return }
    setC(data.consolidacao)
    const { data: h } = await supabase.from('consolidacoes').select('id, nivel, numero, nota, criado_em').eq('cliente_id', aluno.id).not('nota', 'is', null).order('criado_em')
    setHistorico(h || [])
    setAba('professor')
  }

  async function liberar() {
    setErro(''); setOcupado('liberar')
    const { data, error } = await supabase.functions.invoke('consolidacao', { body: { id: c.id, acao: 'liberar' } })
    setOcupado('')
    if (error || data?.erro) { setErro(data?.erro || error.message); return }
    setC(data.consolidacao)
  }

  const bloqueada = c.status === 'liberada'

  return (
    <div className="space-y-5 pb-24">
      <button onClick={onVoltar} className="text-sm text-ink-soft hover:text-ink transition">← {turma.nome}</button>
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-amber">{turma.nivel} · Units {ini}–{fim}</p>
        <h2 className="font-display text-2xl font-semibold text-ink">{rotuloNumero(numero)} · {aluno.nome}</h2>
      </div>

      {c.relatorio_aluno && (
        <div className="inline-flex bg-paper border border-line rounded-full p-1">
          {[['aplicar', 'Marks'], ['professor', 'Your report'], ['aluno', "Student's report"]].map(([k, r]) => (
            <button key={k} onClick={() => setAba(k)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition ${aba === k ? 'bg-navy text-white shadow-sm' : 'text-ink-soft hover:text-ink'}`}>{r}</button>
          ))}
        </div>
      )}

      {aba === 'aplicar' && (
        <>
          {!bloqueada && (
            <p className="text-sm text-ink-soft bg-paper border border-line rounded-xl px-4 py-3">
              Read each sentence or question aloud. The student doesn't see the screen and answers in English. Mark how it went.
            </p>
          )}
          <section className="space-y-3">
            <h3 className="flex items-center gap-2 font-display text-lg font-semibold text-ink"><Repeat2 size={18} /> 1. Repeat after me</h3>
            {frases.map((it) => (
              <Item key={it.chave} it={it} marca={c.marcas[it.chave]} podeTrocar={!bloqueada}
                onMarcar={(r) => !bloqueada && marcar(it.chave, r)} onObs={(t) => !bloqueada && obs(it.chave, t)}
                onTrocar={() => mudarCampos({ itens: trocarItem(c.itens, it.chave, bancos) })} />
            ))}
          </section>
          <section className="space-y-3">
            <h3 className="flex items-center gap-2 font-display text-lg font-semibold text-ink"><MessageCircleQuestion size={18} /> 2. Questions</h3>
            {perguntas.map((it) => (
              <Item key={it.chave} it={it} marca={c.marcas[it.chave]} podeTrocar={!bloqueada}
                onMarcar={(r) => !bloqueada && marcar(it.chave, r)} onObs={(t) => !bloqueada && obs(it.chave, t)}
                onTrocar={() => mudarCampos({ itens: trocarItem(c.itens, it.chave, bancos) })} />
            ))}
          </section>

          <section className="space-y-3">
            <h3 className="font-display text-lg font-semibold text-ink">3. Grades</h3>
            <div className="bg-surface border border-line rounded-2xl divide-y divide-line">
              {CRITERIOS.map((k) => (
                <div key={k.chave} className="flex items-center justify-between px-4 py-3">
                  <span className="text-ink">{k.rotulo}</span>
                  <Passo valor={c.notas?.[k.chave] ?? null} sugestao={sugestao}
                    onMudar={(v) => !bloqueada && mudarCampos({ notas: { ...c.notas, [k.chave]: v }, nota: null })} />
                </div>
              ))}
              <div className="flex items-center justify-between px-4 py-3 bg-paper rounded-b-2xl">
                <span className="font-semibold text-ink">Overall grade</span>
                <Passo valor={c.nota ?? null} sugestao={notaGeral(notasEfetivas)} passo={0.5}
                  onMudar={(v) => !bloqueada && mudarCampos({ nota: v })} />
              </div>
            </div>
            <p className="text-xs text-ink-soft">
              {resumo.marcados}/{resumo.total} marked · {resumo.ok} good · {resumo.ajuda} with help · {resumo.nao} couldn't.
              {sugestao != null && ' Grey numbers are suggestions from your marks: adjust them as you see fit.'}
            </p>
          </section>
        </>
      )}

      {aba === 'professor' && <RelatorioProfessor c={c} nomeAluno={aluno.nome} />}
      {aba === 'aluno' && <RelatorioAluno c={c} historico={historico} />}

      {erro && <p className="text-sm text-red-500">{erro}</p>}

      <div className="fixed bottom-0 left-0 right-0 bg-surface/95 backdrop-blur border-t border-line z-30 print:hidden">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center gap-2">
          {bloqueada ? (
            <p className="flex-1 text-sm text-teal font-medium">Released to the student{c.liberada_em ? ` on ${new Date(c.liberada_em).toLocaleDateString('pt-BR')}` : ''}.</p>
          ) : (
            <>
              <button onClick={gerar} disabled={!!ocupado || resumo.marcados === 0}
                className="pressionavel flex-1 flex items-center justify-center gap-2 bg-navy text-white rounded-xl py-3 font-semibold disabled:opacity-40">
                <Sparkles size={17} /> {ocupado === 'gerar' ? 'Writing the reports…' : c.relatorio_aluno ? 'Generate again' : 'Generate reports'}
              </button>
              {c.relatorio_aluno && (
                <button onClick={liberar} disabled={!!ocupado}
                  className="pressionavel flex-1 flex items-center justify-center gap-2 bg-amber text-white rounded-xl py-3 font-semibold disabled:opacity-40">
                  <Send size={16} /> {ocupado === 'liberar' ? 'Releasing…' : 'Release to student'}
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
