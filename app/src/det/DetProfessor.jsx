import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import { Carregando } from '../components/Carregando'
import { EstadoVazio } from '../components/EstadoVazio'
import { ChevronLeft, ChevronRight, Search } from 'lucide-react'
import { indexar, partesProdutivas, faltamCorrigir } from './montar'
import { notasDaTentativa, corrigirComIA } from './ia'
import { carregarBanco, rotuloTentativa, StatusTentativa } from './DetAluno'
import { RevisaoItem, Placar, Resultado } from './Resultado'

// Área do professor: liberar o simulador para alunos, corrigir escrita/fala e ver o histórico.

function dataHora(d) {
  return new Date(d).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
}

export function DetProfessor({ professorId }) {
  const [banco, setBanco] = useState(null)
  const [alunos, setAlunos] = useState(null) // [{ id, nome }]
  const [acesso, setAcesso] = useState(new Set())
  const [tentativas, setTentativas] = useState([])
  const [aba, setAba] = useState('corrigir')
  const [abrir, setAbrir] = useState(null) // tentativa
  const [alunoSel, setAlunoSel] = useState(null)
  const [busca, setBusca] = useState('')
  const [erro, setErro] = useState('')

  async function carregar() {
    const { data: turmas } = await supabase.from('turmas').select('id').eq('professor_id', professorId)
    const ids = (turmas || []).map((t) => t.id)
    const { data: mats } = await supabase.from('matriculas').select('cliente_id, clientes!matriculas_cliente_id_fkey(nome)')
      .in('turma_id', ids.length ? ids : [-1]).eq('status', 'ativa')
    const mapa = new Map()
    for (const m of mats || []) if (m.cliente_id && !mapa.has(m.cliente_id)) mapa.set(m.cliente_id, { id: m.cliente_id, nome: m.clientes?.nome || '—' })
    // + alunos só do simulador (sem turma), que este professor acompanha
    const { data: ac } = await supabase.from('det_acesso').select('cliente_id, clientes(nome)')
    for (const a of ac || []) if (!mapa.has(a.cliente_id)) mapa.set(a.cliente_id, { id: a.cliente_id, nome: a.clientes?.nome || '—', soDet: true })
    const lista = [...mapa.values()].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
    const cids = lista.map((a) => a.id)
    const { data: ts } = await supabase.from('det_tentativas').select('*').in('cliente_id', cids.length ? cids : [-1])
      .neq('status', 'em_andamento').order('enviado_em', { ascending: false })
    setAlunos(lista)
    setAcesso(new Set((ac || []).map((a) => a.cliente_id)))
    setTentativas(ts || [])
  }
  useEffect(() => { carregarBanco().then(setBanco); carregar() }, [professorId]) // eslint-disable-line react-hooks/exhaustive-deps

  const B = useMemo(() => (banco ? indexar(banco) : null), [banco])
  const nomeDe = (id) => alunos?.find((a) => a.id === id)?.nome || '—'

  async function alternarAcesso(id) {
    setErro('')
    const tem = acesso.has(id)
    const { error } = tem
      ? await supabase.from('det_acesso').delete().eq('cliente_id', id)
      : await supabase.from('det_acesso').insert({ cliente_id: id, professor_id: professorId })
    if (error) { setErro(error.message); return }
    const n = new Set(acesso)
    if (tem) n.delete(id)
    else n.add(id)
    setAcesso(n)
  }

  if (!banco || !alunos) return <Carregando />

  if (abrir) {
    return (
      <div className="animar-entrada">
        <button onClick={() => setAbrir(null)} className="flex items-center gap-1 text-sm text-ink-soft hover:text-ink mb-4"><ChevronLeft size={16} /> Back</button>
        <p className="text-sm text-ink-soft mb-1">{nomeDe(abrir.cliente_id)} · {dataHora(abrir.enviado_em || abrir.iniciado_em)}</p>
        {abrir.status === 'aguardando' || abrir._editar
          ? <CorrigirDet tentativa={abrir} B={B} onSalvo={() => { setAbrir(null); carregar() }} />
          : (
            <>
              <Resultado tentativa={abrir} B={B} />
              {abrir.status === 'corrigido' && (
                <button onClick={() => setAbrir({ ...abrir, _editar: true })} className="text-sm text-navy font-semibold underline">Edit grades</button>
              )}
            </>
          )}
      </div>
    )
  }

  const pendentes = tentativas.filter((t) => t.status === 'aguardando')

  if (alunoSel) {
    const dele = tentativas.filter((t) => t.cliente_id === alunoSel.id)
    return (
      <div className="animar-entrada">
        <button onClick={() => setAlunoSel(null)} className="flex items-center gap-1 text-sm text-ink-soft hover:text-ink mb-4"><ChevronLeft size={16} /> Students</button>
        <h2 className="font-display text-2xl font-semibold text-ink mb-4">{alunoSel.nome}</h2>
        {dele.length === 0 ? <p className="text-sm text-ink-soft">No practice yet.</p> : (
          <div className="space-y-2">
            {dele.map((t) => <LinhaTentativa key={t.id} t={t} onClick={() => setAbrir(t)} />)}
          </div>
        )}
      </div>
    )
  }

  const filtrados = alunos.filter((a) => a.nome.toLowerCase().includes(busca.toLowerCase()))

  return (
    <div>
      <p className="rotulo-aluno">Exam practice</p>
      <h2 className="font-display text-2xl font-semibold text-ink mt-1 mb-4">Duolingo English Test</h2>
      <div className="inline-flex bg-surface border border-line rounded-full p-1 mb-5">
        {[['corrigir', `To grade${pendentes.length ? ` (${pendentes.length})` : ''}`], ['alunos', 'Students']].map(([k, r]) => (
          <button key={k} onClick={() => setAba(k)}
            className={`px-4 py-2 rounded-full text-sm font-medium transition ${aba === k ? 'bg-navy text-white' : 'text-ink-soft'}`}>{r}</button>
        ))}
      </div>
      {erro && <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2 mb-3">{erro}</p>}

      {aba === 'corrigir' && (pendentes.length === 0
        ? <EstadoVazio titulo="Nothing to grade" descricao="Writing and speaking answers from the DET practice will show up here." />
        : <div className="space-y-2">{pendentes.map((t) => <LinhaTentativa key={t.id} t={t} nome={nomeDe(t.cliente_id)} onClick={() => setAbrir(t)} />)}</div>)}

      {aba === 'alunos' && (
        <>
          <p className="text-sm text-ink-soft mb-3">Turn on the simulator for the students who are preparing for the test. They'll see a “Duolingo English Test” card on their home screen.</p>
          <div className="relative mb-3">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint" />
            <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Search student"
              className="w-full border border-line rounded-xl pl-9 pr-3 py-2.5 text-sm bg-surface text-ink focus:outline-none focus:ring-2 focus:ring-amber/50" />
          </div>
          <div className="bg-surface rounded-2xl shadow-card divide-y divide-line">
            {filtrados.map((a) => {
              const dele = tentativas.filter((t) => t.cliente_id === a.id)
              const mock = dele.find((t) => t.modo === 'simulado' && t.nota_estimada)
              const on = acesso.has(a.id)
              return (
                <div key={a.id} className="flex items-center gap-3 px-4 py-3">
                  <button onClick={() => setAlunoSel(a)} className="flex-1 min-w-0 text-left">
                    <span className="block text-sm font-semibold text-ink truncate">{a.nome}{a.soDet && <span className="ml-1.5 text-[10px] font-semibold uppercase tracking-wide text-amber">DET only</span>}</span>
                    <span className="block text-xs text-ink-soft">{dele.length ? `${dele.length} done${mock ? ` · last mock ${mock.nota_estimada}` : ''}` : on ? 'No practice yet' : 'No access'}</span>
                  </button>
                  <button onClick={() => alternarAcesso(a.id)} role="switch" aria-checked={on} aria-label={`DET access for ${a.nome}`}
                    className={`w-11 h-6 rounded-full p-0.5 transition shrink-0 ${on ? 'bg-teal' : 'bg-line-strong'}`}>
                    <span className={`block w-5 h-5 rounded-full bg-white transition ${on ? 'translate-x-5' : ''}`} />
                  </button>
                </div>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}

function LinhaTentativa({ t, nome, onClick }) {
  return (
    <button onClick={onClick} className="pressionavel w-full flex items-center gap-3 bg-surface rounded-xl shadow-card px-4 py-3 text-left">
      <span className="flex-1 min-w-0">
        <span className="block text-sm font-semibold text-ink truncate">{nome ? `${nome} · ` : ''}{rotuloTentativa(t)}</span>
        <span className="block text-xs text-ink-soft">{dataHora(t.enviado_em || t.iniciado_em)}</span>
      </span>
      {t.status === 'aguardando' ? <span className="text-xs font-semibold text-amber">Grade</span> : <StatusTentativa t={t} />}
      <ChevronRight size={16} className="text-ink-faint" />
    </button>
  )
}

function CorrigirDet({ tentativa, B, onSalvo }) {
  const [correcao, setCorrecao] = useState(tentativa.correcao || {})
  const [feedback, setFeedback] = useState(tentativa.feedback || '')
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState('')
  const itens = tentativa.itens
  const faltam = faltamCorrigir(itens, correcao)
  const notas = notasDaTentativa({ ...tentativa, correcao }, B)
  const [ia, setIa] = useState('')
  async function corrigirIA() {
    setErro(''); setIa('Scoring with AI…')
    try {
      const t = await corrigirComIA({ ...tentativa, correcao: {} }, B, (f, n) => setIa(`Scoring with AI… ${f}/${n}`))
      setCorrecao(t.correcao); setIa('')
      onSalvo()
    } catch (e) { setIa(''); setErro(e.message) }
  }
  const comProdutivas = itens.filter((it) => partesProdutivas(it).length)
  const soAuto = itens.filter((it) => !partesProdutivas(it).length)

  async function salvar(final) {
    setErro('')
    setSalvando(true)
    const dados = { correcao, feedback }
    if (final) {
      Object.assign(dados, {
        status: 'corrigido', corrigido_em: new Date().toISOString(),
        subnotas: { ...notas.subnotas, ...(notas.integradas ? { _integradas: notas.integradas } : {}) },
        nota_estimada: tentativa.modo === 'simulado' ? notas.nota : null,
      })
    }
    const { error } = await supabase.from('det_tentativas').update(dados).eq('id', tentativa.id)
    setSalvando(false)
    if (error) { setErro(error.message); return }
    onSalvo()
  }

  return (
    <div>
      <h2 className="font-display text-2xl font-semibold text-ink mb-4">{rotuloTentativa(tentativa)}</h2>
      <Placar subnotas={notas.subnotas} nota={faltam === 0 && tentativa.modo === 'simulado' ? notas.nota : null} />
      {tentativa.status === 'aguardando' && (
        <button onClick={corrigirIA} disabled={!!ia} className="pressionavel mb-3 bg-navy text-white text-sm font-semibold px-4 py-2.5 rounded-xl disabled:opacity-60">{ia || 'Score everything with AI'}</button>
      )}
      <p className="text-xs text-ink-soft mb-3">Answers scored by AI show its grade; you can change any of them. Grade each answer from 0 to 5 (content, organization, vocabulary, grammar; for speaking also fluency and pronunciation). The estimated score updates as you grade.</p>
      <div className="space-y-2 mb-5">
        {comProdutivas.map((it) => (
          <RevisaoItem key={it.id} item={it} B={B} tentativa={tentativa} correcao={correcao} editavel aberto
            onCorrigir={(chave, c) => setCorrecao((x) => {
              // nota mudada pelo professor: o nível dado pela IA deixa de valer
              const { nivel: _nivel, ia: _ia, ...resto } = c
              return { ...x, [chave]: c.nota !== x[chave]?.nota ? resto : c }
            })} />
        ))}
      </div>
      {soAuto.length > 0 && (
        <>
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-soft mb-2">Auto-graded</p>
          <div className="space-y-2 mb-5">
            {soAuto.map((it) => <RevisaoItem key={it.id} item={it} B={B} tentativa={tentativa} correcao={correcao} />)}
          </div>
        </>
      )}
      <label className="block text-xs font-medium text-ink-soft mb-1.5 uppercase tracking-wide" htmlFor="det-feedback">General feedback for the student</label>
      <textarea id="det-feedback" value={feedback} onChange={(e) => setFeedback(e.target.value)} rows={4}
        className="w-full border border-line rounded-xl px-3 py-2 text-sm text-ink bg-surface focus:outline-none focus:ring-2 focus:ring-amber/50 mb-3" />
      {erro && <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2 mb-3">{erro}</p>}
      <div className="flex flex-wrap gap-2 items-center">
        <button onClick={() => salvar(true)} disabled={salvando || faltam > 0}
          className="pressionavel bg-teal text-white text-sm font-semibold px-5 py-3 rounded-xl disabled:opacity-40">
          {salvando ? 'Saving…' : 'Send grades to the student'}
        </button>
        <button onClick={() => salvar(false)} disabled={salvando} className="text-sm text-ink-soft px-3 py-3">Save draft</button>
        {faltam > 0 && <span className="text-xs text-ink-soft">{faltam} answer{faltam === 1 ? '' : 's'} left to grade</span>}
      </div>
    </div>
  )
}
