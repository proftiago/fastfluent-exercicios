import { useEffect, useMemo, useRef, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import { palavrasDaLicao, frasesDaLicao, montarOuvir, montarLacunas, montarOrdenar, embaralhar, falar } from '../lib/vocabulario'
import { Carregando } from './Carregando'
import { Volume2, RotateCcw, Check, X, ArrowRight, Star, Layers, Headphones, PenLine, Shuffle, Trophy } from 'lucide-react'

// Vocabulary Homework: 4 rodadas curtas sobre o vocabulário da lição, com
// correção automática. A nota (0–10, a melhor de todas as tentativas) vai
// para a tabela de deveres do professor como "corrigido".
//   1. Flashcards (não vale nota: "I know it" / "Again")
//   2. Listen & choose · 3. Complete the sentence · 4. Unscramble

const RODADAS = [
  { id: 'flash', nome: 'Flashcards', Icone: Layers },
  { id: 'ouvir', nome: 'Listen & choose', Icone: Headphones },
  { id: 'completar', nome: 'Complete the sentence', Icone: PenLine },
  { id: 'ordenar', nome: 'Unscramble', Icone: Shuffle },
]

const MAIUSC = (s) => s.charAt(0).toUpperCase() + s.slice(1)

function Barra({ rodada, passo, total }) {
  const i = RODADAS.findIndex((r) => r.id === rodada)
  return (
    <div className="mb-5">
      <div className="flex gap-1.5 mb-2">
        {RODADAS.map((r, k) => (
          <div key={r.id} className="flex-1 h-1.5 rounded-full bg-line overflow-hidden">
            <div className="h-full bg-teal transition-all" style={{ width: k < i ? '100%' : k === i ? `${Math.round((passo / Math.max(total, 1)) * 100)}%` : '0%' }} />
          </div>
        ))}
      </div>
      <p className="text-xs text-ink-soft"><b className="text-ink">Round {i + 1} of 4</b> · {RODADAS[i].nome}</p>
    </div>
  )
}

function BotaoOuvir({ texto, grande = false }) {
  return (
    <button onClick={() => falar(texto)} aria-label="Listen"
      className={`pressionavel rounded-full bg-teal text-white flex items-center justify-center shrink-0 ${grande ? 'w-16 h-16' : 'w-10 h-10'}`}>
      <Volume2 size={grande ? 26 : 17} />
    </button>
  )
}

// ---------- 1. Flashcards ----------
function Flashcards({ palavras, onFim }) {
  const [fila, setFila] = useState(() => embaralhar(palavras))
  const [virada, setVirada] = useState(false)
  const [revisar, setRevisar] = useState(new Set())
  const [vistas, setVistas] = useState(0)
  const atual = fila[0]
  useEffect(() => { if (atual) falar(atual.texto) }, [atual])

  function responder(sabe) {
    setVirada(false)
    setVistas((v) => v + 1)
    if (sabe) setFila((f) => f.slice(1))
    else {
      setRevisar((r) => new Set(r).add(atual.texto))
      setFila((f) => [...f.slice(1), atual])
    }
  }
  useEffect(() => { if (fila.length === 0) onFim([...revisar]) }, [fila.length])
  if (!atual) return null
  const feitas = palavras.length - fila.length

  return (
    <div>
      <Barra rodada="flash" passo={feitas} total={palavras.length} />
      <p className="text-sm text-ink-soft mb-3">Say the word out loud. Then tap the card to see the meaning.</p>
      <button onClick={() => setVirada((v) => !v)}
        className="pressionavel w-full min-h-[15rem] rounded-3xl bg-surface shadow-card p-6 flex flex-col items-center justify-center text-center gap-3 relative">
        <span className="absolute top-4 left-5 text-[11px] font-semibold uppercase tracking-widest text-amber">{atual.parte}</span>
        <span className="absolute top-4 right-5 text-xs text-ink-faint tabular-nums">{feitas + 1}/{palavras.length}</span>
        {atual.imagem && <img src={atual.imagem} alt="" className="w-24 h-24 rounded-2xl object-cover" />}
        <span className="font-display text-3xl font-semibold text-ink">{atual.texto}</span>
        {virada
          ? <span className="text-lg text-teal font-medium animar-entrada">{atual.significado || 'Listen again and repeat.'}</span>
          : <span className="text-xs text-ink-faint">tap to see the meaning</span>}
      </button>
      <div className="flex justify-center my-4"><BotaoOuvir texto={atual.texto} /></div>
      <div className="grid grid-cols-2 gap-3">
        <button onClick={() => responder(false)} className="pressionavel h-14 rounded-2xl border-2 border-line-strong text-ink font-semibold flex items-center justify-center gap-2">
          <RotateCcw size={17} /> Again
        </button>
        <button onClick={() => responder(true)} className="pressionavel h-14 rounded-2xl bg-teal text-white font-semibold flex items-center justify-center gap-2">
          <Check size={18} /> I know it
        </button>
      </div>
      {vistas > 0 && revisar.size > 0 && <p className="text-xs text-ink-soft text-center mt-3">{revisar.size} {revisar.size === 1 ? 'word comes' : 'words come'} back at the end.</p>}
    </div>
  )
}

// ---------- rodadas de escolha (2 e 3) ----------
function Escolha({ rodada, itens, enunciado, render, onFim }) {
  const [i, setI] = useState(0)
  const [escolha, setEscolha] = useState(null)
  const [acertos, setAcertos] = useState(0)
  const [erros, setErros] = useState([])
  const item = itens[i]
  const certa = item?.certa

  useEffect(() => { if (item?.falarAoAbrir) falar(item.falarAoAbrir) }, [i])

  function escolher(op) {
    if (escolha) return
    setEscolha(op)
    if (op === certa) setAcertos((a) => a + 1)
    else setErros((e) => [...e, item.palavra])
    if (item.falarAoResponder) setTimeout(() => falar(item.falarAoResponder), 250)
  }
  function proximo() {
    if (i + 1 >= itens.length) { onFim({ acertos, total: itens.length, erros }); return }
    setI(i + 1); setEscolha(null)
  }
  if (!item) return null

  return (
    <div>
      <Barra rodada={rodada} passo={i + (escolha ? 1 : 0)} total={itens.length} />
      <p className="text-sm text-ink-soft mb-3">{enunciado}</p>
      <div className="rounded-3xl bg-surface shadow-card p-5 mb-4">{render(item, escolha)}</div>
      <div className="grid grid-cols-2 gap-2.5">
        {item.opcoes.map((op) => {
          const marcada = escolha === op
          const estilo = !escolha ? 'bg-surface border-line-strong text-ink'
            : op === certa ? 'bg-teal-soft border-teal text-teal'
            : marcada ? 'bg-paper border-line-strong text-ink-soft line-through' : 'bg-surface border-line text-ink-soft'
          return (
            <button key={op} onClick={() => escolher(op)} disabled={!!escolha}
              className={`pressionavel min-h-14 px-3 py-3 rounded-2xl border-2 font-semibold text-[15px] transition ${estilo}`}>{op}</button>
          )
        })}
      </div>
      {escolha && (
        <div className="animar-entrada mt-4 flex items-center gap-3">
          <p className={`flex-1 text-sm font-semibold ${escolha === certa ? 'text-teal' : 'text-ink'}`}>
            {escolha === certa ? 'Correct!' : <>Almost! The answer is <b className="text-teal">{certa}</b>.</>}
          </p>
          <button onClick={proximo} className="pressionavel h-12 px-5 rounded-full bg-navy text-white text-sm font-semibold flex items-center gap-1.5">
            Next <ArrowRight size={16} />
          </button>
        </div>
      )}
    </div>
  )
}

// ---------- 4. Unscramble ----------
function Ordenar({ itens, onFim }) {
  const [i, setI] = useState(0)
  const [resposta, setResposta] = useState([])
  const [conferido, setConferido] = useState(null)
  const [acertos, setAcertos] = useState(0)
  const [erros, setErros] = useState([])
  const item = itens[i]
  if (!item) return null
  const banco = item.mistura.filter((m) => !resposta.find((r) => r.id === m.id))
  const limpa = (s) => s.toLowerCase().replace(/[^a-z0-9' ]/g, '').replace(/\s+/g, ' ').trim()

  function conferir() {
    const ok = limpa(resposta.map((r) => r.t).join(' ')) === limpa(item.frase)
    setConferido(ok)
    if (ok) setAcertos((a) => a + 1); else setErros((e) => [...e, item.frase])
    falar(item.frase)
  }
  function proximo() {
    if (i + 1 >= itens.length) { onFim({ acertos, total: itens.length, erros }); return }
    setI(i + 1); setResposta([]); setConferido(null)
  }

  return (
    <div>
      <Barra rodada="ordenar" passo={i + (conferido !== null ? 1 : 0)} total={itens.length} />
      <p className="text-sm text-ink-soft mb-3">Tap the words in the right order to make a sentence from the lesson.</p>
      <div className={`rounded-3xl bg-surface shadow-card p-4 min-h-[6.5rem] mb-4 flex flex-wrap gap-2 content-start border-2 ${
        conferido === null ? 'border-transparent' : conferido ? 'border-teal' : 'border-amber'}`}>
        {resposta.length === 0 && <span className="text-sm text-ink-faint p-2">Your sentence…</span>}
        {resposta.map((r) => (
          <button key={r.id} disabled={conferido !== null} onClick={() => setResposta((x) => x.filter((y) => y.id !== r.id))}
            className="pressionavel px-3 py-2 rounded-xl bg-navy text-white text-[15px] font-medium">{r.t}</button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2 mb-5 min-h-[3rem]">
        {banco.map((m) => (
          <button key={m.id} disabled={conferido !== null} onClick={() => setResposta((x) => [...x, m])}
            className="pressionavel px-3 py-2 rounded-xl bg-surface border-2 border-line-strong text-ink text-[15px] font-medium">{m.t}</button>
        ))}
      </div>
      {conferido === null ? (
        <button onClick={conferir} disabled={banco.length > 0}
          className="pressionavel w-full h-12 rounded-full bg-teal text-white text-sm font-semibold disabled:opacity-40">Check</button>
      ) : (
        <div className="animar-entrada flex items-center gap-3">
          <p className={`flex-1 text-sm ${conferido ? 'text-teal font-semibold' : 'text-ink'}`}>
            {conferido ? 'Perfect!' : <>Almost! It goes like this: <b className="text-teal">{item.frase}</b></>}
          </p>
          <button onClick={proximo} className="pressionavel h-12 px-5 rounded-full bg-navy text-white text-sm font-semibold flex items-center gap-1.5">
            Next <ArrowRight size={16} />
          </button>
        </div>
      )}
    </div>
  )
}

// ---------- tela principal ----------
export function VocabularioDever({ exercicio, clienteId, tentativa: tentativaInicial, onEnviado, onCancelar }) {
  // guarda a tentativa salva aqui para o "Try again" atualizar em vez de inserir de novo
  const [tentativa, setTentativa] = useState(tentativaInicial || null)
  const [material, setMaterial] = useState(null)
  const [etapa, setEtapa] = useState('inicio')
  const [placar, setPlacar] = useState({ acertos: 0, total: 0, revisar: [] })
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState(null)
  const [seed, setSeed] = useState(0)

  useEffect(() => {
    supabase.from('materiais_aula').select('conteudo').eq('nivel', exercicio.nivel).eq('licao', exercicio.licao).maybeSingle()
      .then(({ data }) => setMaterial(data || { conteudo: {} }))
  }, [exercicio.nivel, exercicio.licao])

  const dados = useMemo(() => {
    if (!material) return null
    const palavras = palavrasDaLicao(material, exercicio.conteudo?.glossario)
    const frases = frasesDaLicao(material)
    const ouvir = montarOuvir(palavras, 8).map((q) => ({
      palavra: q.palavra.texto, certa: q.palavra.texto, opcoes: q.opcoes.map((o) => o.texto), falarAoAbrir: q.palavra.texto,
    }))
    const lacunas = montarLacunas(palavras, frases, 6).map((q) => {
      const maiusc = q.antes === ''
      const ops = q.opcoes.map((o) => (maiusc ? MAIUSC(o) : o))
      return { ...q, certa: maiusc ? MAIUSC(q.resposta) : q.resposta, opcoes: [...new Set(ops)], falarAoResponder: q.antes + q.resposta + q.depois }
    })
    return { palavras, ouvir, lacunas, ordenar: montarOrdenar(frases, 4) }
  }, [material, seed])

  async function salvar(final) {
    setSalvando(true); setErro(null)
    const nota = final.total ? Math.round((final.acertos / final.total) * 100) / 10 : 0
    const anterior = tentativa?.nota ?? null
    const melhor = anterior == null ? nota : Math.max(Number(anterior), nota)
    const resposta = {
      acertos: final.acertos, total: final.total, nota_ultima: nota,
      revisar: [...new Set(final.revisar)].slice(0, 30),
      vezes: (tentativa?.resposta?.vezes || 0) + 1, feito_em: new Date().toISOString(),
    }
    const linha = { resposta, nota: melhor, status: 'corrigido_auto', respondido_em: new Date().toISOString() }
    const { error } = tentativa
      ? await supabase.from('tentativas').update(linha).eq('exercicio_id', exercicio.id).eq('cliente_id', clienteId)
      : await supabase.from('tentativas').insert({ ...linha, exercicio_id: exercicio.id, cliente_id: clienteId })
    if (error) { setSalvando(false); setErro(`Could not save your score: ${error.message}`); return false }
    setTentativa({ ...(tentativa || {}), ...linha })
    let atividade = null
    try {
      const { data } = await supabase.rpc('registrar_atividade_aluno', { p_cliente_id: clienteId })
      atividade = Array.isArray(data) ? data[0] : data
    } catch (e) { console.error(e) }
    setSalvando(false)
    return atividade ?? true
  }

  if (!dados) return <Carregando linhas={2} />
  if (dados.palavras.length === 0) return <p className="text-sm text-ink-soft">This lesson has no vocabulary yet.</p>

  if (etapa === 'inicio') {
    const ult = tentativa?.resposta
    return (
      <div className="animar-entrada">
        <p className="text-[15px] text-ink leading-relaxed mb-4">
          Practise the <b>{dados.palavras.length} words and expressions</b> of this lesson in 4 quick rounds (about 10 minutes).
          You can do it as many times as you want — your <b>best score</b> counts.
        </p>
        <ol className="space-y-2 mb-5">
          {RODADAS.map(({ id, nome, Icone }, k) => (
            <li key={id} className="flex items-center gap-3 bg-paper rounded-xl px-3 py-2.5">
              <span className="w-8 h-8 rounded-full bg-surface flex items-center justify-center text-teal"><Icone size={16} /></span>
              <span className="text-sm text-ink"><b>{k + 1}.</b> {nome}{id === 'flash' && <span className="text-ink-soft"> (no score)</span>}</span>
            </li>
          ))}
        </ol>
        {ult && <p className="text-sm text-ink-soft mb-4">Your best score: <b className="text-teal">{tentativa.nota}/10</b> · done {ult.vezes || 1}×{ult.revisar?.length ? <> · review: <i>{ult.revisar.slice(0, 6).join(', ')}</i></> : null}</p>}
        <div className="flex gap-3">
          {onCancelar && <button onClick={onCancelar} className="h-12 px-4 rounded-full border border-line-strong text-ink text-sm">Close</button>}
          <button onClick={() => setEtapa('flash')} className="pressionavel flex-1 h-12 rounded-full bg-navy text-white text-sm font-semibold flex items-center justify-center gap-2">
            {ult ? 'Practise again' : 'Start'} <ArrowRight size={16} />
          </button>
        </div>
      </div>
    )
  }

  if (etapa === 'flash') {
    return <Flashcards palavras={dados.palavras} onFim={(rev) => { setPlacar((p) => ({ ...p, revisar: [...p.revisar, ...rev] })); setEtapa('ouvir') }} />
  }

  const somar = (r, prox) => { setPlacar((p) => ({ acertos: p.acertos + r.acertos, total: p.total + r.total, revisar: [...p.revisar, ...r.erros] })); setEtapa(prox) }

  if (etapa === 'ouvir') {
    return <Escolha key="ouvir" rodada="ouvir" itens={dados.ouvir} enunciado="Listen and choose the word you hear."
      render={(item) => <div className="flex flex-col items-center gap-2 py-2"><BotaoOuvir texto={item.palavra} grande /><span className="text-xs text-ink-faint">tap to listen again</span></div>}
      onFim={(r) => somar(r, dados.lacunas.length ? 'completar' : dados.ordenar.length ? 'ordenar' : 'fim')} />
  }
  if (etapa === 'completar') {
    return <Escolha key="completar" rodada="completar" itens={dados.lacunas} enunciado="Choose the word that completes the sentence."
      render={(item, escolha) => (
        <p className="font-display text-xl text-ink leading-snug">
          {item.antes}<span className={`inline-block min-w-[4.5rem] border-b-2 px-1 text-center ${escolha ? (escolha === item.certa ? 'border-teal text-teal' : 'border-amber text-teal') : 'border-amber'}`}>{escolha ? item.certa : ' '}</span>{item.depois}
        </p>)}
      onFim={(r) => somar(r, dados.ordenar.length ? 'ordenar' : 'fim')} />
  }
  if (etapa === 'ordenar') {
    return <Ordenar itens={dados.ordenar} onFim={(r) => somar(r, 'fim')} />
  }

  // ---------- fim ----------
  const nota = placar.total ? Math.round((placar.acertos / placar.total) * 100) / 10 : 0
  const estrelas = nota >= 9 ? 3 : nota >= 7 ? 2 : nota >= 5 ? 1 : 0
  return (
    <ResultadoFinal nota={nota} estrelas={estrelas} placar={placar} salvando={salvando} erro={erro}
      salvar={() => salvar(placar)}
      onDeNovo={() => { setPlacar({ acertos: 0, total: 0, revisar: [] }); setSeed((s) => s + 1); setEtapa('flash') }}
      onConcluir={(atividade) => onEnviado?.(atividade === true ? null : atividade)} />
  )
}

function ResultadoFinal({ nota, estrelas, placar, salvando, erro, salvar, onDeNovo, onConcluir }) {
  const [salvo, setSalvo] = useState(null)
  const jaSalvou = useRef(false)
  useEffect(() => {
    if (jaSalvou.current) return
    jaSalvou.current = true
    salvar().then((r) => setSalvo(r))
  }, [])
  const revisar = [...new Set(placar.revisar)]
  return (
    <div className="animar-entrada text-center">
      <div className="w-16 h-16 rounded-full bg-amber-soft text-amber mx-auto flex items-center justify-center mb-3"><Trophy size={30} /></div>
      <p className="font-display text-4xl font-semibold text-ink">{nota}<span className="text-xl text-ink-soft">/10</span></p>
      <div className="flex justify-center gap-1 my-2">
        {[0, 1, 2].map((k) => <Star key={k} size={26} className={k < estrelas ? 'fill-amber text-amber' : 'text-line-strong'} />)}
      </div>
      <p className="text-sm text-ink-soft mb-5">{placar.acertos} of {placar.total} correct · {salvando ? 'saving…' : salvo ? 'saved ✓' : ''}</p>
      {erro && <p className="text-sm text-red-600 mb-4">{erro}</p>}
      {revisar.length > 0 && (
        <div className="text-left bg-paper rounded-2xl p-4 mb-5">
          <p className="text-xs font-semibold uppercase tracking-widest text-amber mb-2">Words to review</p>
          <div className="flex flex-wrap gap-1.5">
            {revisar.slice(0, 20).map((w) => (
              <button key={w} onClick={() => falar(w)} className="px-2.5 py-1.5 rounded-lg bg-surface text-sm text-ink flex items-center gap-1"><Volume2 size={12} className="text-teal" />{w}</button>
            ))}
          </div>
        </div>
      )}
      <div className="flex gap-3">
        <button onClick={onDeNovo} className="flex-1 h-12 rounded-full border border-line-strong text-ink text-sm font-medium flex items-center justify-center gap-1.5"><RotateCcw size={15} /> Try again</button>
        <button onClick={() => onConcluir(salvo)} disabled={salvando} className="pressionavel flex-1 h-12 rounded-full bg-navy text-white text-sm font-semibold disabled:opacity-50">Done</button>
      </div>
    </div>
  )
}
