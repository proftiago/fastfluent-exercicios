import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import { Carregando } from '../components/Carregando'
import { EstadoVazio } from '../components/EstadoVazio'
import { ChevronRight, ClipboardCheck } from 'lucide-react'
import { numerosLiberados, rotuloNumero, intervalo } from './montar'
import { AplicarConsolidacao } from './Aplicar'

// Aba "Consolidation" da turma: escolhe a Consolidation (01/02/03) e o aluno.

const STATUS = {
  nenhum: { rotulo: 'Not started', cor: 'bg-paper text-ink-soft' },
  em_andamento: { rotulo: 'In progress', cor: 'bg-amber-soft text-amber' },
  revisao: { rotulo: 'Report ready: review and release', cor: 'bg-amber-soft text-amber' },
  liberada: { rotulo: 'Released', cor: 'bg-teal-soft text-teal' },
}

export function ConsolidacaoTurma({ turma, licaoAtual, alunos }) {
  const liberados = numerosLiberados(licaoAtual)
  const [numero, setNumero] = useState(liberados[liberados.length - 1] ?? null)
  const [lista, setLista] = useState(null)
  const [aberto, setAberto] = useState(null)

  async function carregar() {
    if (!numero) return
    const ids = alunos.map((a) => a.id)
    const { data } = await supabase.from('consolidacoes').select('id, cliente_id, status, nota')
      .eq('nivel', turma.nivel).eq('numero', numero).in('cliente_id', ids.length ? ids : [-1])
    setLista(Object.fromEntries((data || []).map((c) => [c.cliente_id, c])))
  }
  useEffect(() => { setLista(null); carregar() }, [numero, turma.id]) // eslint-disable-line react-hooks/exhaustive-deps

  if (aberto) {
    return <AplicarConsolidacao aluno={aberto} turma={turma} numero={numero} onVoltar={() => { setAberto(null); carregar() }} />
  }
  if (!liberados.length) {
    return <EstadoVazio icone={ClipboardCheck} titulo="No Consolidation yet" descricao="Consolidation 01 opens when the class reaches lesson 6." />
  }
  return (
    <div className="space-y-4">
      <div className="flex gap-2 flex-wrap">
        {liberados.map((n) => {
          const [ini, fim] = intervalo(n)
          return (
            <button key={n} onClick={() => setNumero(n)}
              className={`px-4 py-2 rounded-xl border text-sm font-medium transition ${numero === n ? 'bg-navy text-white border-navy' : 'bg-surface border-line text-ink-soft hover:text-ink'}`}>
              {rotuloNumero(n)} <span className="opacity-70">· {ini}–{fim}</span>
            </button>
          )
        })}
      </div>
      <p className="text-sm text-ink-soft">Choose a student to apply it in class. Each student gets different sentences and questions.</p>
      {!lista ? <Carregando /> : (
        <div className="space-y-2">
          {alunos.map((a) => {
            const c = lista[a.id]
            const s = STATUS[c?.status || 'nenhum']
            return (
              <button key={a.id} onClick={() => setAberto(a)}
                className="w-full flex items-center justify-between gap-3 bg-surface border border-line rounded-xl px-4 py-3 text-left hover:border-amber/40 transition">
                <span className="text-sm font-medium text-ink">{a.nome}</span>
                <span className="flex items-center gap-2 shrink-0">
                  <span className={`text-[11px] font-medium px-2 py-1 rounded-full ${s.cor}`}>
                    {s.rotulo}{c?.status === 'liberada' && c.nota != null ? ` · ${c.nota}` : ''}
                  </span>
                  <ChevronRight size={16} className="text-ink-faint" />
                </span>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
