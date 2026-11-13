import { useEffect, useMemo, useRef, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import { CorrigirTentativa } from './CorrigirTentativa'
import { Carregando } from './Carregando'
import { EstadoVazio } from './EstadoVazio'
import { nomeLivro } from './LivrosGrid'
import { dataLocal } from '../lib/datas'
import { ArrowLeft, CheckCircle2, Clock, Minus, AlertTriangle, ClipboardList, ChevronRight, Search, MessageCircle, X } from 'lucide-react'

// Quem fez o dever?
//   • Busca por aluno (em todas as turmas) → a situação dele em cada exercício.
//   • Lista de turmas → lição atual e "X de Y alunos fizeram".
//   • Turma → os alunos separados em "Didn't do" / "To grade" / "All done",
//     com botão de lembrete no WhatsApp, e a tabela aluno × exercício.
// "Dever" = exercícios publicados do livro da turma, da lição atual para trás
// (gerais do nível + os feitos só para essa turma). O Vocabulary Homework é
// corrigido sozinho pelo app e entra aqui com a nota.

const pad = (n) => String(n).padStart(2, '0')
const ehDever = (e) => !!e.prazo || e.tipo === 'vocabulario'
const feito = (s) => s === 'corrigido' || s === 'esperando'

function estadoDe(tent, ex, hoje) {
  if (tent) return tent.status === 'pendente' ? 'esperando' : 'corrigido'
  if (ex.prazo && ex.prazo < hoje) return 'atrasado'
  return 'falta'
}

function rotuloEx(e, i) {
  if (e.tipo === 'vocabulario') return 'Vocabulary'
  return e.titulo || `Exercise ${i + 1}`
}

function linkWhats(numero, texto) {
  let n = (numero || '').replace(/\D/g, '')
  if (!n) return null
  if (n.length <= 11) n = `55${n}`
  return `https://wa.me/${n}?text=${encodeURIComponent(texto)}`
}

async function carregarTudo(professorId) {
  const { data: turmas } = await supabase.from('turmas').select('id, nome, nivel, status').eq('professor_id', professorId)
  const ativas = (turmas || []).filter((t) => t.status !== 'cancelada' && t.status !== 'teste')
  const ids = ativas.map((t) => t.id)
  if (!ids.length) return { turmas: [], contatos: {} }
  const niveis = [...new Set(ativas.map((t) => t.nivel))]
  const [{ data: progs }, { data: mats }, { data: exs }, contatosRes] = await Promise.all([
    supabase.from('turma_progresso').select('turma_id, licao_atual').in('turma_id', ids),
    supabase.from('matriculas').select('id, cliente_id, turma_id, clientes!matriculas_cliente_id_fkey(nome)').in('turma_id', ids).eq('status', 'ativa'),
    supabase.from('exercicios').select('id, titulo, tipo, nivel, licao, turma_id, prazo, conteudo, gabarito, ordem, publicado').in('nivel', niveis).eq('publicado', true),
    supabase.rpc('contatos_alunos_professor'),
  ])
  const contatos = Object.fromEntries((contatosRes?.data || []).map((c) => [c.cliente_id, c]))
  const clienteIds = [...new Set((mats || []).map((m) => m.cliente_id))]
  const { data: tents } = clienteIds.length
    ? await supabase.from('tentativas').select('*').in('cliente_id', clienteIds)
    : { data: [] }

  const ultima = {}
  ;(tents || []).forEach((t) => {
    const k = `${t.cliente_id}-${t.exercicio_id}`
    if (!ultima[k] || (t.respondido_em || '') > (ultima[k].respondido_em || '')) ultima[k] = t
  })
  const licaoPorTurma = Object.fromEntries((progs || []).map((p) => [p.turma_id, p.licao_atual]))

  const lista = ativas.map((t) => {
    const licaoAtual = licaoPorTurma[t.id] || 1
    const alunos = (mats || []).filter((m) => m.turma_id === t.id)
      .map((m) => ({ clienteId: m.cliente_id, nome: m.clientes?.nome || '—' }))
      .sort((a, b) => a.nome.localeCompare(b.nome))
    const exercicios = (exs || [])
      .filter((e) => e.nivel === t.nivel && e.licao <= licaoAtual && (!e.turma_id || e.turma_id === t.id))
      .sort((a, b) => b.licao - a.licao || (b.tipo === 'vocabulario') - (a.tipo === 'vocabulario') || (a.ordem ?? 0) - (b.ordem ?? 0) || a.id - b.id)
    return { ...t, licaoAtual, alunos, exercicios, ultima }
  }).sort((a, b) => a.nome.localeCompare(b.nome))
  return { turmas: lista, contatos }
}

// situação de um aluno numa lista de exercícios
function situacao(turma, aluno, exercicios, hoje) {
  const estados = exercicios.map((e) => estadoDe(turma.ultima[`${aluno.clienteId}-${e.id}`], e, hoje))
  const feitos = estados.filter(feito).length
  const ultimaData = exercicios.map((e) => turma.ultima[`${aluno.clienteId}-${e.id}`]?.respondido_em).filter(Boolean).sort().pop()
  return {
    estados, feitos, total: exercicios.length, ultimaData,
    esperando: estados.filter((s) => s === 'esperando').length,
    atrasado: estados.includes('atrasado'),
    grupo: exercicios.length === 0 ? 'semdever' : feitos === exercicios.length ? (estados.includes('esperando') ? 'corrigir' : 'feito') : feitos > 0 && estados.includes('esperando') ? 'corrigir' : 'naofez',
  }
}

function resumoTurma(turma, hoje) {
  const daLicao = turma.exercicios.filter((e) => e.licao === turma.licaoAtual)
  let completos = 0, esperando = 0, atrasados = 0
  turma.alunos.forEach((a) => {
    const s = situacao(turma, a, daLicao, hoje)
    if (s.total && s.feitos === s.total) completos++
    esperando += s.esperando
    if (s.atrasado) atrasados++
  })
  return { daLicao, completos, esperando, atrasados }
}

const ESTILO = {
  corrigido: 'bg-teal-soft text-teal',
  esperando: 'bg-amber-soft text-amber',
  atrasado: 'bg-red-50 text-red-600',
  falta: 'bg-paper text-ink-faint',
}

function Celula({ estado, tent, ex, onAbrir }) {
  const base = `w-full h-10 rounded-lg flex items-center justify-center gap-1 text-xs font-semibold ${ESTILO[estado]}`
  if (estado === 'corrigido' && ex.tipo === 'vocabulario') return <span className={base} title="auto-graded"><CheckCircle2 size={13} />{tent.nota}</span>
  if (estado === 'corrigido') return <button onClick={onAbrir} className={`${base} pressionavel`}><CheckCircle2 size={13} />{tent.nota ?? '✓'}</button>
  if (estado === 'esperando') return <button onClick={onAbrir} className={`${base} pressionavel`}><Clock size={13} />grade</button>
  if (estado === 'atrasado') return <span className={base}><AlertTriangle size={13} />late</span>
  return <span className={base}><Minus size={13} /></span>
}

function BotaoLembrete({ aluno, turma, contato, licao }) {
  const primeiro = aluno.nome.split(' ')[0]
  const paraResponsavel = contato?.contato_nome && contato.contato_nome !== aluno.nome
  const texto = paraResponsavel
    ? `Olá, ${contato.contato_nome.split(' ')[0]}! Aqui é da Fast Fluent 😊 Passando para lembrar que o dever de casa do(a) ${primeiro} (Lesson ${pad(licao)}) já está no app: tasks.fastfluent.com.br`
    : `Oi, ${primeiro}! 😊 Passando para lembrar do dever de casa da Lesson ${pad(licao)} no app: tasks.fastfluent.com.br`
  const url = linkWhats(contato?.whatsapp, texto)
  if (!url) return <span className="text-[11px] text-ink-faint">no WhatsApp</span>
  return (
    <a href={url} target="_blank" rel="noreferrer"
      className="pressionavel inline-flex items-center gap-1 h-8 px-2.5 rounded-full bg-[#25D366] text-white text-xs font-semibold shrink-0"
      title={paraResponsavel ? `Send to ${contato.contato_nome}` : 'Send to the student'}>
      <MessageCircle size={13} /> Remind
    </a>
  )
}

function Grupos({ turma, exercicios, hoje, contatos, licao }) {
  const linhas = turma.alunos.map((a) => ({ a, s: situacao(turma, a, exercicios, hoje) }))
  const grupos = [
    { id: 'naofez', titulo: "Didn't do", cor: 'text-red-600', fundo: 'bg-red-50' },
    { id: 'corrigir', titulo: 'To grade', cor: 'text-amber', fundo: 'bg-amber-soft/60' },
    { id: 'feito', titulo: 'All done', cor: 'text-teal', fundo: 'bg-teal-soft/60' },
  ]
  return (
    <div className="space-y-3 mb-5">
      {grupos.map((g) => {
        const membros = linhas.filter((l) => l.s.grupo === g.id)
        return (
          <div key={g.id} className="bg-surface rounded-2xl shadow-card overflow-hidden">
            <p className={`px-4 py-2.5 text-xs font-bold uppercase tracking-widest ${g.cor} ${g.fundo}`}>{g.titulo} · {membros.length}</p>
            {membros.length === 0 && <p className="px-4 py-3 text-sm text-ink-faint">Nobody.</p>}
            {membros.map(({ a, s }) => (
              <div key={a.clienteId} className="flex items-center gap-3 px-4 py-2.5 border-t border-line">
                <span className="flex-1 min-w-0">
                  <span className="block text-[15px] font-medium text-ink truncate">{a.nome}</span>
                  <span className="block text-xs text-ink-soft">
                    {s.feitos}/{s.total} done{s.esperando ? ` · ${s.esperando} to grade` : ''}{s.atrasado ? ' · late' : ''}
                    {s.ultimaData ? ` · last ${new Date(s.ultimaData).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}` : ''}
                  </span>
                </span>
                {g.id === 'naofez' && <BotaoLembrete aluno={a} turma={turma} contato={contatos[a.clienteId]} licao={licao} />}
              </div>
            ))}
          </div>
        )
      })}
    </div>
  )
}

function TabelaTurma({ turma, hoje, contatos, destaque, onAbrirTentativa, onVoltar }) {
  const [todas, setTodas] = useState(false)
  const exercicios = todas ? turma.exercicios : turma.exercicios.filter((e) => e.licao === turma.licaoAtual)
  const linhaDestaque = useRef(null)
  useEffect(() => { linhaDestaque.current?.scrollIntoView({ block: 'center', behavior: 'smooth' }) }, [destaque])

  return (
    <div className="animar-entrada">
      <button onClick={onVoltar} className="flex items-center gap-1.5 text-sm text-ink-soft hover:text-ink mb-3"><ArrowLeft size={15} /> All classes</button>
      <p className="rotulo-aluno mb-1">{nomeLivro(turma.nivel)} · Lesson {pad(turma.licaoAtual)}</p>
      <h2 className="font-display text-2xl font-semibold text-ink mb-4">{turma.nome}</h2>

      <div className="inline-flex bg-surface shadow-card rounded-full p-1 mb-4">
        {[[false, `Lesson ${pad(turma.licaoAtual)}`], [true, 'All lessons']].map(([v, r]) => (
          <button key={r} onClick={() => setTodas(v)}
            className={`px-4 py-2 rounded-full text-sm font-medium transition ${todas === v ? 'bg-navy text-white' : 'text-ink-soft'}`}>{r}</button>
        ))}
      </div>

      {exercicios.length === 0 ? (
        <EstadoVazio icone={ClipboardList} titulo="No homework here yet"
          descricao={todas ? 'There are no published exercises for this book up to the current lesson.' : `Lesson ${pad(turma.licaoAtual)} has no published exercises yet.`} />
      ) : (
        <>
          <Grupos turma={turma} exercicios={exercicios} hoje={hoje} contatos={contatos} licao={turma.licaoAtual} />
          <h3 className="text-xs font-semibold text-ink-soft uppercase tracking-widest mb-2">Exercise by exercise</h3>
          <div className="bg-surface rounded-2xl shadow-card overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr>
                  <th className="sticky left-0 bg-surface text-left font-semibold text-ink-soft text-xs uppercase tracking-wide px-4 py-3 min-w-[9rem]">Student</th>
                  {exercicios.map((e, i) => (
                    <th key={e.id} className="px-1.5 py-3 align-bottom min-w-[5.5rem]">
                      <span className="block text-[10px] font-semibold text-amber uppercase tracking-wider">L{pad(e.licao)} · {ehDever(e) ? 'HW' : 'Extra'}</span>
                      <span className="block text-[11px] font-medium text-ink leading-tight line-clamp-2" title={e.titulo}>{rotuloEx(e, i)}</span>
                      {e.prazo && <span className="block text-[10px] text-ink-faint mt-0.5">due {e.prazo.split('-').reverse().slice(0, 2).join('/')}</span>}
                    </th>
                  ))}
                  <th className="px-3 py-3 text-xs font-semibold text-ink-soft uppercase tracking-wide">Done</th>
                </tr>
              </thead>
              <tbody>
                {turma.alunos.map((a) => {
                  const s = situacao(turma, a, exercicios, hoje)
                  const marcado = destaque === a.clienteId
                  return (
                    <tr key={a.clienteId} ref={marcado ? linhaDestaque : null} className={`border-t border-line ${marcado ? 'bg-amber-soft/50' : ''}`}>
                      <td className={`sticky left-0 px-4 py-2 font-medium text-ink ${marcado ? 'bg-amber-soft' : 'bg-surface'}`}>{a.nome}</td>
                      {exercicios.map((e, i) => {
                        const tent = turma.ultima[`${a.clienteId}-${e.id}`]
                        return (
                          <td key={e.id} className="px-1.5 py-2">
                            <Celula estado={s.estados[i]} tent={tent} ex={e} onAbrir={() => onAbrirTentativa({ ...tent, aluno_nome: a.nome }, e)} />
                          </td>
                        )
                      })}
                      <td className={`px-3 py-2 text-center font-semibold tabular-nums ${s.feitos === s.total ? 'text-teal' : 'text-ink'}`}>{s.feitos}/{s.total}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap gap-3 mt-4 text-xs text-ink-soft">
            <span className="flex items-center gap-1.5"><span className={`w-5 h-5 rounded ${ESTILO.corrigido} flex items-center justify-center`}><CheckCircle2 size={11} /></span>graded (score)</span>
            <span className="flex items-center gap-1.5"><span className={`w-5 h-5 rounded ${ESTILO.esperando} flex items-center justify-center`}><Clock size={11} /></span>done, waiting for you</span>
            <span className="flex items-center gap-1.5"><span className={`w-5 h-5 rounded ${ESTILO.atrasado} flex items-center justify-center`}><AlertTriangle size={11} /></span>not done, past due date</span>
            <span className="flex items-center gap-1.5"><span className={`w-5 h-5 rounded ${ESTILO.falta} flex items-center justify-center`}><Minus size={11} /></span>not done yet</span>
          </div>
        </>
      )}
    </div>
  )
}

function ResultadosBusca({ termo, turmas, hoje, contatos, onAbrir }) {
  const t = termo.trim().toLowerCase()
  const achados = []
  turmas.forEach((turma) => turma.alunos.forEach((a) => {
    if (a.nome.toLowerCase().includes(t)) achados.push({ turma, a })
  }))
  if (!achados.length) return <p className="text-sm text-ink-soft py-4 text-center">No student found with “{termo}”.</p>
  return (
    <div className="space-y-3">
      {achados.map(({ turma, a }) => {
        const daLicao = turma.exercicios.filter((e) => e.licao === turma.licaoAtual)
        const s = situacao(turma, a, daLicao, hoje)
        const geral = situacao(turma, a, turma.exercicios, hoje)
        return (
          <div key={`${turma.id}-${a.clienteId}`} className="bg-surface rounded-2xl shadow-card p-4">
            <div className="flex items-start gap-3 mb-3">
              <span className="flex-1 min-w-0">
                <span className="block font-display text-lg font-semibold text-ink">{a.nome}</span>
                <span className="block text-xs text-ink-soft">{turma.nome} · {nomeLivro(turma.nivel)} · Lesson {pad(turma.licaoAtual)}</span>
              </span>
              {s.grupo === 'naofez' && <BotaoLembrete aluno={a} turma={turma} contato={contatos[a.clienteId]} licao={turma.licaoAtual} />}
            </div>
            {turma.exercicios.length === 0 ? <p className="text-sm text-ink-faint">No homework for this class yet.</p> : (
              <ul className="space-y-1.5 mb-3">
                {turma.exercicios.slice(0, 8).map((e, i) => {
                  const est = geral.estados[i]
                  const tent = turma.ultima[`${a.clienteId}-${e.id}`]
                  return (
                    <li key={e.id} className="flex items-center gap-2 text-sm">
                      <span className="text-[11px] font-semibold text-amber w-8 shrink-0">L{pad(e.licao)}</span>
                      <span className="flex-1 text-ink truncate">{rotuloEx(e, i)}</span>
                      <span className={`text-xs font-semibold px-2 py-1 rounded-full ${ESTILO[est]}`}>
                        {est === 'corrigido' ? `✓ ${tent?.nota ?? ''}` : est === 'esperando' ? 'to grade' : est === 'atrasado' ? 'late' : 'not done'}
                      </span>
                    </li>
                  )
                })}
              </ul>
            )}
            <button onClick={() => onAbrir(turma.id, a.clienteId)} className="text-sm font-semibold text-navy flex items-center gap-1">
              Open class <ChevronRight size={15} />
            </button>
          </div>
        )
      })}
    </div>
  )
}

export function DeveresTurmas({ professorId }) {
  const [dados, setDados] = useState(null)
  const [turmaSelId, setTurmaSelId] = useState(null)
  const [destaque, setDestaque] = useState(null)
  const [aberta, setAberta] = useState(null)
  const [busca, setBusca] = useState('')
  const hoje = dataLocal()

  function recarregar() { carregarTudo(professorId).then(setDados) }
  useEffect(recarregar, [professorId])

  const turmas = dados?.turmas || []
  const contatos = dados?.contatos || {}
  const resumos = useMemo(() => Object.fromEntries(turmas.map((t) => [t.id, resumoTurma(t, hoje)])), [dados, hoje])

  if (!dados) return <Carregando />
  if (turmas.length === 0) return <EstadoVazio icone={ClipboardList} titulo="No classes yet" descricao="As soon as a class is linked to you, it will show up here." />

  if (aberta) {
    return (
      <CorrigirTentativa tentativa={aberta.tentativa} exercicio={aberta.exercicio}
        onCorrigido={() => { setAberta(null); recarregar() }}
        onCancelar={() => setAberta(null)} />
    )
  }

  const turmaSel = turmas.find((t) => t.id === turmaSelId)
  if (turmaSel) {
    return <TabelaTurma turma={turmaSel} hoje={hoje} contatos={contatos} destaque={destaque}
      onVoltar={() => { setTurmaSelId(null); setDestaque(null) }}
      onAbrirTentativa={(tentativa, exercicio) => setAberta({ tentativa, exercicio })} />
  }

  return (
    <div className="animar-entrada">
      <div className="relative mb-4">
        <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-ink-faint" />
        <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Find a student…" aria-label="Find a student"
          className="w-full h-12 rounded-full bg-surface shadow-card pl-11 pr-10 text-[15px] text-ink focus:outline-none focus:ring-2 focus:ring-amber/50" />
        {busca && <button onClick={() => setBusca('')} aria-label="Clear" className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-faint"><X size={16} /></button>}
      </div>

      {busca.trim().length >= 2 ? (
        <ResultadosBusca termo={busca} turmas={turmas} hoje={hoje} contatos={contatos}
          onAbrir={(turmaId, clienteId) => { setBusca(''); setTurmaSelId(turmaId); setDestaque(clienteId) }} />
      ) : (
        <div className="space-y-3">
          <p className="text-sm text-ink-soft">Homework of the current lesson in each class. Tap a class to see who did it.</p>
          {turmas.map((t) => {
            const r = resumos[t.id]
            const total = t.alunos.length
            const pct = total ? Math.round((r.completos / total) * 100) : 0
            return (
              <button key={t.id} onClick={() => setTurmaSelId(t.id)}
                className="pressionavel w-full text-left bg-surface rounded-2xl shadow-card px-4 py-4 flex items-center gap-4">
                <img src={`/capas/${t.nivel?.toLowerCase()}.jpg`} alt="" className="w-11 h-[58px] rounded-md object-cover shrink-0 bg-navy"
                  onError={(e) => { e.target.style.visibility = 'hidden' }} />
                <span className="flex-1 min-w-0">
                  <span className="flex items-baseline justify-between gap-2">
                    <span className="font-display text-base font-semibold text-ink truncate">{t.nome}</span>
                    <span className="text-xs text-ink-soft shrink-0">{nomeLivro(t.nivel)} · L{pad(t.licaoAtual)}</span>
                  </span>
                  {r.daLicao.length === 0 ? (
                    <span className="block text-xs text-ink-faint mt-1.5">No homework for lesson {pad(t.licaoAtual)}</span>
                  ) : (
                    <>
                      <span className="block h-1.5 rounded-full bg-line overflow-hidden mt-2">
                        <span className="block h-full bg-teal rounded-full" style={{ width: `${pct}%` }} />
                      </span>
                      <span className="flex flex-wrap gap-x-3 gap-y-1 mt-1.5 text-xs">
                        <span className="text-ink"><b>{r.completos}</b> of {total} {total === 1 ? 'student' : 'students'} done</span>
                        {r.esperando > 0 && <span className="text-amber font-semibold">{r.esperando} to grade</span>}
                        {r.atrasados > 0 && <span className="text-red-600 font-semibold">{r.atrasados} late</span>}
                      </span>
                    </>
                  )}
                </span>
                <ChevronRight size={18} className="text-ink-faint shrink-0" />
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
