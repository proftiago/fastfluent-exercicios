import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import { Carregando } from '../components/Carregando'
import { ArrowRight, ChevronLeft } from 'lucide-react'
import { RelatorioAluno } from './Relatorios'
import { rotuloNumero } from './montar'

// Relatórios de Consolidation que o professor já liberou para o aluno.

export function useConsolidacoes(clienteId) {
  const [lista, setLista] = useState(null)
  useEffect(() => {
    if (!clienteId) return
    supabase.from('consolidacoes').select('*').eq('cliente_id', clienteId).eq('status', 'liberada').order('liberada_em')
      .then(({ data }) => setLista(data || []))
  }, [clienteId])
  return [lista, setLista]
}

const treinoFeito = (c) => Object.values(c.treino || {}).some((v) => String(v).trim())

export function CartaoConsolidacao({ ultima, onClick }) {
  if (!ultima) return null
  return (
    <button onClick={onClick}
      className="pressionavel animar-entrada w-full bg-surface rounded-2xl shadow-card px-4 py-3.5 flex items-center gap-3 text-left mb-6">
      <span className="w-12 h-12 rounded-xl bg-navy text-white flex flex-col items-center justify-center shrink-0">
        <span className="font-display text-lg font-semibold leading-none tabular-nums">{ultima.nota ?? '—'}</span>
      </span>
      <span className="flex-1 min-w-0">
        <span className="block text-[15px] font-semibold text-ink truncate">{rotuloNumero(ultima.numero)} · {ultima.nivel}</span>
        <span className="block text-[13px] text-ink-soft">{treinoFeito(ultima) ? 'Seu relatório' : 'Seu relatório chegou · tem treino para fazer'}</span>
      </span>
      <ArrowRight size={18} className="text-ink-faint shrink-0" />
    </button>
  )
}

export function ConsolidacoesAluno({ clienteId, onSair }) {
  const [lista, setLista] = useConsolidacoes(clienteId)
  const [sel, setSel] = useState(null)
  useEffect(() => { if (lista?.length && sel == null) setSel(lista[lista.length - 1].id) }, [lista]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!lista) return <Carregando />
  const c = lista.find((x) => x.id === sel)

  async function salvarTreino(treino) {
    await supabase.rpc('salvar_treino_consolidacao', { p_id: c.id, p_treino: treino })
    setLista(lista.map((x) => (x.id === c.id ? { ...x, treino } : x)))
  }

  return (
    <div className="space-y-5 pb-24">
      <button onClick={onSair} className="flex items-center gap-1 text-sm text-ink-soft hover:text-ink"><ChevronLeft size={16} /> Início</button>
      {lista.length > 1 && (
        <div className="flex gap-2 overflow-x-auto -mx-1 px-1 pb-1">
          {lista.map((x) => (
            <button key={x.id} onClick={() => setSel(x.id)}
              className={`shrink-0 px-3 py-2 rounded-xl border text-sm font-medium ${x.id === sel ? 'bg-navy text-white border-navy' : 'bg-surface border-line text-ink-soft'}`}>
              {x.nivel} {String(x.numero).padStart(2, '0')} · {x.nota}
            </button>
          ))}
        </div>
      )}
      {c ? <RelatorioAluno key={c.id} c={c} historico={lista} onSalvarTreino={salvarTreino} /> : <p className="text-ink-soft">Nenhum relatório ainda.</p>}
    </div>
  )
}
