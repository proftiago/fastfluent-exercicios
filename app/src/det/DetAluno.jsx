import { useEffect, useMemo, useRef, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../context/AuthContext'
import { extensaoAudio } from '../lib/fala'
import { Carregando } from '../components/Carregando'
import { ChevronLeft, Timer, TimerOff, PlayCircle, Clock, Hourglass, BookOpen, Headphones, PenLine, Mic, X } from 'lucide-react'
import { TIPOS, HABILIDADES, rotuloTentativa, montarTentativa, idsVistos, indexar, corrigirItem, temProdutivas, calcularNotas, ehAdaptativa, escolherAdaptativo } from './montar'
import { Preparacao } from './Preparacao'
import { COMPONENTES } from './Questoes'
import { Resultado } from './Resultado'

// Área do aluno: simulado completo, treino por tipo de questão e histórico.

export function carregarBanco() {
  return import('./banco.json').then((m) => m.default)
}

const ICONE_HAB = { reading: BookOpen, listening: Headphones, writing: PenLine, speaking: Mic }
const ORDEM_TREINO = ['rs', 'fib', 'rc', 'ir', 'lt', 'il', 'wap', 'iw', 'ws', 'sap', 'rts', 'is', 'ss']

function dataCurta(d) {
  return new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
}

export { rotuloTentativa }

export function StatusTentativa({ t }) {
  if (t.status === 'em_andamento') return <span className="text-xs font-semibold text-amber flex items-center gap-1"><Clock size={13} /> In progress</span>
  if (t.status === 'aguardando') return <span className="text-xs font-semibold text-ink-soft flex items-center gap-1"><Hourglass size={13} /> Waiting for your teacher</span>
  if (t.nota_estimada) return <span className="text-sm font-bold text-teal">{t.nota_estimada}</span>
  const a = Object.values(t.auto || {}).reduce((s, x) => [s[0] + x.acertos, s[1] + x.total], [0, 0])
  return <span className="text-sm font-bold text-teal">{a[1] ? Math.round((a[0] / a[1]) * 100) : 0}%</span>
}

export function DetAluno({ clienteId, onSair }) {
  const { session } = useAuth()
  const [banco, setBanco] = useState(null)
  const [historico, setHistorico] = useState(null)
  const [tela, setTela] = useState('inicio') // inicio | intro | exame | resultado
  const [comTempo, setComTempo] = useState(true)
  const [plano, setPlano] = useState(null) // { modo, secao }
  const [tentativa, setTentativa] = useState(null)
  const [erro, setErro] = useState('')

  async function carregarHistorico() {
    const { data, error } = await supabase.from('det_tentativas').select('*').eq('cliente_id', clienteId).order('iniciado_em', { ascending: false }).limit(60)
    if (error) setErro(error.message)
    setHistorico(data || [])
  }
  useEffect(() => { carregarBanco().then(setBanco); carregarHistorico() }, [clienteId]) // eslint-disable-line react-hooks/exhaustive-deps

  const B = useMemo(() => (banco ? indexar(banco) : null), [banco])

  async function comecar() {
    setErro('')
    const itens = montarTentativa(banco, plano.modo, plano.secao, idsVistos(historico))
    const { data, error } = await supabase.from('det_tentativas')
      .insert({ cliente_id: clienteId, modo: plano.modo, secao: plano.secao || null, itens, respostas: { _tempo: comTempo } })
      .select().single()
    if (error) { setErro(`Could not start: ${error.message}`); return }
    setTentativa(data)
    setTela('exame')
  }

  function continuar(t) {
    setTentativa(t)
    setComTempo(t.respostas?._tempo !== false)
    setTela('exame')
  }

  async function descartar(t) {
    await supabase.from('det_tentativas').delete().eq('id', t.id)
    carregarHistorico()
  }

  if (!banco || !historico) return <Carregando />

  if (tela === 'exame') {
    return (
      <Exame tentativa={tentativa} B={B} banco={banco} vistos={idsVistos(historico.filter((x) => x.id !== tentativa.id))} comTempo={comTempo} uid={session.user.id}
        onSair={() => { setTela('inicio'); carregarHistorico() }}
        onConcluido={(t) => { setTentativa(t); setTela('resultado'); carregarHistorico() }} />
    )
  }

  if (tela === 'resultado') {
    return (
      <div className="animar-entrada">
        <button onClick={() => setTela('inicio')} className="flex items-center gap-1 text-sm text-ink-soft hover:text-ink mb-4"><ChevronLeft size={16} /> Duolingo English Test</button>
        <Resultado tentativa={tentativa} B={B} onAtualizada={(t) => { setTentativa(t); carregarHistorico() }} />
      </div>
    )
  }

  if (tela === 'intro' && plano.secao === 'adaptativo') {
    return <Preparacao B={B} erro={erro} onVoltar={() => setTela('inicio')} onComecar={comecar} />
  }

  if (tela === 'intro') {
    const simulado = plano.modo === 'simulado'
    const longo = simulado && plano.secao === 'longo'
    const tipo = TIPOS[plano.secao]
    return (
      <div className="animar-entrada">
        <button onClick={() => setTela('inicio')} className="flex items-center gap-1 text-sm text-ink-soft hover:text-ink mb-4"><ChevronLeft size={16} /> Back</button>
        <p className="rotulo-aluno">{simulado ? (longo ? 'Full-length test' : 'Mock test') : 'Practice'}</p>
        <h2 className="font-display text-3xl font-semibold text-ink mt-1 mb-3">{longo ? 'Same length as the real test' : simulado ? 'Full practice test' : tipo.nome}</h2>
        <p className="text-[15px] text-ink-soft mb-5">{longo
          ? 'About 1 hour (up to 1h15), with the same number of questions as the real Duolingo English Test: 33 questions, two interactive reading passages and two conversations. Writing and speaking answers go to your teacher; then you get your estimated score.'
          : simulado
          ? 'About 50 minutes, with all 13 question types, in a row and with the real time limits. Writing and speaking answers go to your teacher, who will grade them; then you get your estimated score.'
          : tipo.desc}</p>
        <div className="bg-surface rounded-2xl shadow-card p-5 mb-5 space-y-2.5 text-sm text-ink">
          <p className="font-semibold">Before you start</p>
          <p>• Find a quiet place and use a computer if you can.</p>
          {(simulado || ['sap', 'rts', 'is', 'ss'].includes(plano.secao)) && <p>• Allow the microphone when asked. Speak clearly, close to the device.</p>}
          {(simulado || ['lt', 'il', 'is'].includes(plano.secao)) && <p>• Turn the sound on. Each audio can only be played a limited number of times.</p>}
          <p>• No notes, no dictionary, no translator — just like the real test.</p>
          {simulado && <p>• If you need to stop, you can continue later from the same question.</p>}
        </div>
        {!simulado && (
          <button onClick={() => setComTempo((v) => !v)} className="flex items-center gap-2 text-sm text-ink mb-5" role="switch" aria-checked={comTempo}>
            <span className={`w-10 h-6 rounded-full p-0.5 transition ${comTempo ? 'bg-teal' : 'bg-line-strong'}`}>
              <span className={`block w-5 h-5 rounded-full bg-white transition ${comTempo ? 'translate-x-4' : ''}`} />
            </span>
            {comTempo ? <><Timer size={16} /> Real test timing</> : <><TimerOff size={16} /> No time limit (practice at your own pace)</>}
          </button>
        )}
        {erro && <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2 mb-3">{erro}</p>}
        <button onClick={comecar} className="pressionavel w-full bg-navy text-white font-semibold py-3.5 rounded-xl">Start</button>
      </div>
    )
  }

  const emAndamento = historico.filter((t) => t.status === 'em_andamento')
  const ultimoSimulado = historico.find((t) => t.modo === 'simulado' && t.nota_estimada)

  return (
    <div className="animar-entrada">
      {onSair && <button onClick={onSair} className="flex items-center gap-1 text-sm text-ink-soft hover:text-ink mb-4"><ChevronLeft size={16} /> Home</button>}
      <p className="rotulo-aluno">Exam practice</p>
      <h2 className="font-display text-3xl font-semibold text-ink mt-1 mb-5">Duolingo English Test</h2>

      {emAndamento.map((t) => (
        <div key={t.id} className="flex items-center gap-3 bg-amber-soft border border-amber/30 rounded-2xl px-4 py-3 mb-3">
          <Clock size={20} className="text-amber shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-ink">{rotuloTentativa(t)} in progress</p>
            <p className="text-xs text-ink-soft">Started {dataCurta(t.iniciado_em)}</p>
          </div>
          <button onClick={() => continuar(t)} className="pressionavel bg-navy text-white text-sm font-semibold px-4 py-2 rounded-lg">Continue</button>
          <button onClick={() => descartar(t)} aria-label="Discard" className="text-ink-soft p-1"><X size={16} /></button>
        </div>
      ))}

      <button onClick={() => { setPlano({ modo: 'simulado', secao: 'adaptativo' }); setComTempo(true); setTela('intro') }}
        className="pressionavel relative w-full rounded-3xl overflow-hidden mb-6 text-left shadow-card block bg-[#0E1733] px-5 py-6">
        <svg viewBox="0 0 200 100" className="absolute right-0 top-0 h-full opacity-30" aria-hidden="true">
          <path d="M20 95 A80 80 0 0 1 180 95" fill="none" stroke="#F3D58C" strokeWidth="10" strokeLinecap="round" strokeDasharray="190 300" />
          <path d="M20 95 A80 80 0 0 1 180 95" fill="none" stroke="#ffffff" strokeOpacity=".25" strokeWidth="10" strokeLinecap="round" />
        </svg>
        <span className="relative block text-xs font-semibold uppercase tracking-widest text-[#F3D58C]">Practice test · adaptive · ~1 hour</span>
        <span className="relative block font-display text-[26px] leading-tight font-semibold text-white mt-1">Take a full practice test</span>
        <span className="relative block text-sm text-white/75 mt-1 pr-10">
          {ultimoSimulado ? `Last score: ${ultimoSimulado.nota_estimada} / 160` : 'Same format as the real test. Questions get harder or easier as you answer, and you get your score right after.'}
        </span>
        <PlayCircle size={34} className="absolute right-5 bottom-5 text-white" />
      </button>

      <h3 className="font-display text-lg font-semibold text-ink mb-3">Practice one question type</h3>
      {Object.entries(HABILIDADES).map(([h, nome]) => {
        const Icone = ICONE_HAB[h]
        return (
          <div key={h} className="mb-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-ink-soft mb-2 flex items-center gap-1.5"><Icone size={13} /> {nome}</p>
            <div className="grid grid-cols-2 gap-2">
              {ORDEM_TREINO.filter((t) => TIPOS[t].habilidade === h).map((t) => {
                const feitos = historico.filter((x) => x.secao === t && x.status !== 'em_andamento').length
                return (
                  <button key={t} onClick={() => { setPlano({ modo: 'treino', secao: t }); setTela('intro') }}
                    className="pressionavel text-left bg-surface rounded-2xl shadow-card px-4 py-3">
                    <span className="block text-sm font-semibold text-ink">{TIPOS[t].nome}</span>
                    <span className="block text-[11px] text-ink-soft mt-0.5">{feitos ? `${feitos} done` : 'Not tried yet'}</span>
                  </button>
                )
              })}
            </div>
          </div>
        )
      })}

      <h3 className="font-display text-lg font-semibold text-ink mt-6 mb-3">Your results</h3>
      {historico.filter((t) => t.status !== 'em_andamento').length === 0 && <p className="text-sm text-ink-soft">Your practice results will show up here.</p>}
      <div className="space-y-2 mb-8">
        {historico.filter((t) => t.status !== 'em_andamento').map((t) => (
          <button key={t.id} onClick={() => { setTentativa(t); setTela('resultado') }}
            className="pressionavel w-full flex items-center justify-between gap-3 bg-surface rounded-xl shadow-card px-4 py-3 text-left">
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-ink truncate">{rotuloTentativa(t)}</span>
              <span className="block text-xs text-ink-soft">{dataCurta(t.enviado_em || t.iniciado_em)}{t.status === 'corrigido' ? ' · graded' : ''}</span>
            </span>
            <StatusTentativa t={t} />
          </button>
        ))}
      </div>
      <p className="text-[11px] text-ink-faint leading-relaxed">Independent practice material by Fast Fluent. Not affiliated with Duolingo, Inc. Questions are original and only imitate the format of the test; the estimated score is an approximation, not an official result.</p>
    </div>
  )
}

// ------------------------------------------------------------------ o simulado em si
// Tela cheia, branca, só a questão, o relógio e o botão de seguir — como a prova.
function Exame({ tentativa, B, banco, vistos, comTempo, uid, onSair, onConcluido }) {
  const adaptativa = ehAdaptativa(tentativa)
  const [respostas, setRespostas] = useState(tentativa.respostas || {})
  // espelho síncrono: a questão pode chamar muda() e fim() no mesmo instante
  const respRef = useRef(tentativa.respostas || {})
  const avancouDe = useRef(-1)
  const [pos, setPos] = useState(Math.min(tentativa.respostas?._pos || 0, tentativa.itens.length - 1))
  // prova adaptativa: a questão de cada lugar é escolhida ao chegar nele
  const [itens, setItens] = useState(() => {
    const base = tentativa.itens
    if (!adaptativa) return base
    const p = Math.min(tentativa.respostas?._pos || 0, base.length - 1)
    if (base[p].refs?.length) return base
    const novo = [...base]
    novo[p] = escolherAdaptativo(banco, base, p, tentativa.respostas, B, vistos)
    return novo
  })
  const itensRef = useRef(itens)
  itensRef.current = itens
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState('')
  const [sair, setSair] = useState(false)
  const item = itens[pos]
  const Comp = COMPONENTES[item.tipo]

  // guarda a 1ª escolha adaptativa (para continuar depois com a mesma questão)
  useEffect(() => {
    if (adaptativa && itens !== tentativa.itens) supabase.from('det_tentativas').update({ itens }).eq('id', tentativa.id).then(() => {})
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // avisa se fechar a aba no meio; trava a rolagem da página de trás
  useEffect(() => {
    const aviso = (e) => { e.preventDefault(); e.returnValue = '' }
    window.addEventListener('beforeunload', aviso)
    const antes = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('beforeunload', aviso); document.body.style.overflow = antes }
  }, [])

  function muda(parcial) {
    const r = respRef.current
    respRef.current = { ...r, [item.id]: { ...(r[item.id] || {}), ...parcial } }
    setRespostas(respRef.current)
  }

  async function enviarAudio(blob, tipo, nome) {
    const caminho = `${uid}/det/${tentativa.id}/${nome}-${Date.now()}.${extensaoAudio(tipo)}`
    const { error } = await supabase.storage.from('respostas-audio').upload(caminho, blob, { contentType: tipo || 'audio/webm' })
    if (error) throw error
    return caminho
  }

  async function proximo() {
    if (avancouDe.current === pos) return // relógio e botão ao mesmo tempo
    avancouDe.current = pos
    const novaPos = pos + 1
    if (novaPos < itens.length) {
      let lista = itensRef.current
      if (adaptativa && !lista[novaPos].refs?.length) {
        lista = [...lista]
        lista[novaPos] = escolherAdaptativo(banco, lista, novaPos, respRef.current, B, vistos)
        setItens(lista)
      }
      // guarda o andamento (para continuar depois) sem travar a próxima questão
      respRef.current = { ...respRef.current, _pos: novaPos }
      setRespostas(respRef.current)
      supabase.from('det_tentativas').update({ respostas: respRef.current, ...(adaptativa ? { itens: lista } : {}) }).eq('id', tentativa.id)
        .then(({ error }) => error && setErro(`Not saved: ${error.message}`))
      setPos(novaPos)
      document.getElementById('det-prova')?.scrollTo(0, 0)
      return
    }
    await concluir()
  }

  async function concluir() {
    setSalvando(true)
    const auto = {}
    const respostas = respRef.current
    const lista = itensRef.current
    for (const it of lista) {
      const a = corrigirItem(it, respostas[it.id], B)
      if (a) auto[it.id] = a
    }
    const produtivo = temProdutivas(lista)
    const notas = produtivo ? null : calcularNotas(lista, auto, {})
    const dados = {
      itens: lista,
      respostas: { ...respostas, _pos: lista.length },
      auto,
      status: produtivo ? 'aguardando' : 'auto',
      enviado_em: new Date().toISOString(),
      ...(notas ? { subnotas: notas.subnotas } : {}),
    }
    const { data, error } = await supabase.from('det_tentativas').update(dados).eq('id', tentativa.id).select().single()
    setSalvando(false)
    if (error) { avancouDe.current = -1; setErro(`Could not submit: ${error.message}`); return }
    onConcluido(data)
  }

  return (
    <div id="det-prova" className="det-prova fixed inset-0 z-[60] bg-white overflow-y-auto" role="region" aria-label={rotuloTentativa(tentativa)}>
      <header className="sticky top-0 z-10 bg-white/95 backdrop-blur border-b border-[#E5E5E5]">
        <div className="max-w-4xl mx-auto h-14 px-4 sm:px-6 flex items-center justify-between gap-3">
          <span className="flex items-center gap-2 min-w-0">
            <span className="w-7 h-7 rounded-lg bg-[#0E1733] text-[#F3D58C] text-[11px] font-bold grid place-items-center shrink-0">FF</span>
            <span className="text-sm font-bold text-[#3C3C3C] truncate">English Test Practice</span>
          </span>
          <span className="flex items-center gap-4">
            {!adaptativa && <span className="text-xs font-semibold text-[#777] tabular-nums">{pos + 1} / {itens.length}</span>}
            <button onClick={() => setSair(true)} className="text-xs font-bold uppercase tracking-wider text-[#777] hover:text-[#3C3C3C]">Exit</button>
          </span>
        </div>
        {/* na prova real não há contador de questões; aqui só uma linha discreta de progresso */}
        <div className="h-[3px] bg-[#F0F0F0]"><div className="h-full bg-[#1CB0F6]/70 transition-all duration-500" style={{ width: `${(pos / itens.length) * 100}%` }} /></div>
      </header>
      <main className="max-w-3xl mx-auto px-4 sm:px-6 pt-6 sm:pt-10 pb-16">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#AFAFAF] mb-2">{TIPOS[item.tipo].nome}</p>
        {erro && <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2 mb-3">{erro}</p>}
        {salvando
          ? <p className="text-base text-[#777] py-16 text-center">Submitting your answers…</p>
          : <Comp key={item.id} item={item} B={B} resp={respostas[item.id]} muda={muda} fim={proximo} comTempo={comTempo} enviarAudio={enviarAudio} />}
      </main>
      {sair && (
        <div className="fixed inset-0 z-[70] bg-black/40 grid place-items-center p-4" onClick={() => setSair(false)}>
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-xl" onClick={(e) => e.stopPropagation()}>
            <p className="text-lg font-bold text-[#3C3C3C] mb-2">Leave the test?</p>
            <p className="text-sm text-[#777] mb-5">In the real test, leaving ends it. Here your answers are saved and you can continue later from this question.</p>
            <div className="flex gap-2 justify-end">
              <button onClick={() => setSair(false)} className="px-4 py-2.5 rounded-xl text-sm font-bold text-[#777] border-2 border-[#E5E5E5]">Stay</button>
              <button onClick={onSair} className="px-4 py-2.5 rounded-xl text-sm font-bold text-white bg-[#3C3C3C]">Save and exit</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
