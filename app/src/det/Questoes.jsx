import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Volume2, Mic, Square, Check, X as XIcon, ChevronDown } from 'lucide-react'
import { comecarGravacao, podeGravar } from '../lib/fala'
import { TEMPO } from './montar'

// Telas de cada tipo de questão do simulador DET.
// Todas recebem: item, B (banco indexado), resp (resposta atual), muda(parcial),
// fim() para seguir adiante, comTempo (treino pode desligar o relógio) e
// enviarAudio(blob, tipo, nome) → caminho no bucket.

// ------------------------------------------------------------------ peças comuns
export function useRelogio(segundos, ativo, aoAcabar, reinicio) {
  const [resta, setResta] = useState(segundos)
  const acabar = useRef(aoAcabar)
  acabar.current = aoAcabar
  useEffect(() => {
    setResta(segundos)
    if (!ativo || !segundos) return
    const fimEm = Date.now() + segundos * 1000
    const t = setInterval(() => {
      const r = Math.max(0, Math.ceil((fimEm - Date.now()) / 1000))
      setResta(r)
      if (r === 0) { clearInterval(t); acabar.current?.() }
    }, 250)
    return () => clearInterval(t)
  }, [segundos, ativo, reinicio])
  return resta
}

export function fmt(s) {
  const m = Math.floor(s / 60)
  return `${m}:${String(s % 60).padStart(2, '0')}`
}

export function Relogio({ resta, total, rotulo }) {
  if (!total) return null
  const pouco = resta <= Math.min(10, total * 0.2)
  // como na prova: um relógio discreto no canto, que fica vermelho no fim
  return (
    <div className="flex justify-end mb-3 -mt-1" role="timer" aria-label={`${rotulo || 'Time left'}: ${fmt(resta)}`}>
      <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-bold tabular-nums border-2 ${pouco ? 'text-[#EA2B2B] border-[#FFC1C1] bg-[#FFF0F0]' : 'text-[#4B4B4B] border-[#E5E5E5] bg-white'}`}>
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="13" r="8" /><path d="M12 9v4l2.5 2M9 2h6" /></svg>
        {rotulo && rotulo !== 'Time left' ? <span className="font-semibold text-xs uppercase tracking-wider opacity-70">{rotulo}</span> : null}
        {fmt(resta)}
      </span>
    </div>
  )
}

// Botão de seguir no estilo da prova: grande, em caixa alta, à direita
function Botao({ children, onClick, disabled, variante = 'principal', className = '' }) {
  const cores = variante === 'principal'
    ? 'bg-[#1E2A4A] text-white shadow-[0_4px_0_#0B1226] active:translate-y-[2px] active:shadow-[0_2px_0_#0B1226]'
    : 'bg-white text-[#4B4B4B] border-2 border-[#E5E5E5] shadow-[0_4px_0_#E5E5E5]'
  const largo = /w-full/.test(className)
  const btn = (
    <button onClick={onClick} disabled={disabled}
      className={`${cores} text-[15px] font-bold uppercase tracking-[0.08em] px-8 py-3.5 rounded-2xl transition disabled:opacity-40 disabled:shadow-none ${largo ? className : className.replace(/\bmt-\S+/g, '')}`}>{children}</button>
  )
  return largo ? btn : <div className={`flex justify-end ${(className.match(/\bmt-\S+/) || ['mt-6'])[0]}`}>{btn}</div>
}

function Enunciado({ children }) {
  return <p className="text-[22px] sm:text-2xl leading-snug font-bold text-[#3C3C3C] mb-5">{children}</p>
}

function contaPalavras(t) {
  return (t || '').trim().split(/\s+/).filter(Boolean).length
}

function AreaTexto({ valor, onChange, linhas = 6, autoFocus = true, rotulo }) {
  return (
    <div>
      <textarea value={valor || ''} onChange={(e) => onChange(e.target.value)} rows={linhas} autoFocus={autoFocus}
        aria-label={rotulo || 'Your answer'} spellCheck={false} autoCorrect="off" autoCapitalize="sentences"
        className="w-full border border-line-strong rounded-xl px-4 py-3 text-[15px] leading-relaxed text-ink bg-surface focus:outline-none focus:ring-2 focus:ring-amber/50" />
      <p className="text-xs text-ink-faint text-right mt-1">{contaPalavras(valor)} words</p>
    </div>
  )
}

// Toca um áudio com limite de vezes (o DET deixa ouvir 3 vezes no Listen and Type)
function Tocador({ src, max = 3, auto = false, onTerminou, rotulo = 'Play' }) {
  const audio = useRef(null)
  const [vezes, setVezes] = useState(0)
  const [tocando, setTocando] = useState(false)
  const jaTocou = useRef(null)
  const tocar = () => {
    if (!audio.current || vezes >= max || tocando) return
    audio.current.currentTime = 0
    audio.current.play().then(() => { setTocando(true); setVezes((v) => v + 1) }).catch(() => {})
  }
  useEffect(() => {
    setVezes(0)
    if (auto && jaTocou.current !== src) { jaTocou.current = src; tocar() }
  }, [src]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="flex items-center gap-3">
      <audio ref={audio} src={src} preload="auto" onEnded={() => { setTocando(false); onTerminou?.() }}
        onError={() => { setTocando(false); onTerminou?.() }} />
      <button onClick={tocar} disabled={vezes >= max || tocando}
        className={`pressionavel w-16 h-16 rounded-full flex items-center justify-center text-white disabled:opacity-40 ${tocando ? 'bg-amber' : 'bg-navy'}`}
        aria-label={rotulo}>
        <Volume2 size={26} className={tocando ? 'animate-pulse' : ''} />
      </button>
      <p className="text-sm text-ink-soft">{tocando ? 'Playing…' : `${Math.max(0, max - vezes)} play${max - vezes === 1 ? '' : 's'} left`}</p>
    </div>
  )
}

// ------------------------------------------------------------------ Read and Select
export function ReadSelect({ item, B, resp, muda, fim, comTempo }) {
  const [i, setI] = useState(() => item.refs.findIndex((id) => resp?.[id] === undefined))
  const idx = i < 0 ? item.refs.length : i
  const palavra = B[item.refs[idx]]
  const responder = (v) => {
    muda({ [item.refs[idx]]: v })
    if (idx + 1 >= item.refs.length) fim()
    else setI(idx + 1)
  }
  const resta = useRelogio(5, comTempo && !!palavra, () => responder(null), idx)
  useEffect(() => {
    const tecla = (e) => { if (e.key === 'ArrowLeft') responder(false); if (e.key === 'ArrowRight') responder(true) }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  })
  if (!palavra) return null
  return (
    <div>
      {comTempo && <Relogio resta={resta} total={5} />}
      <Enunciado>Is this a real English word?</Enunciado>
      <p className="text-xs text-ink-soft mb-2">Word {idx + 1} of {item.refs.length}</p>
      <div key={palavra.id} className="animar-entrada rounded-2xl bg-surface shadow-card py-14 text-center mb-6">
        <span className="text-4xl font-bold text-[#3C3C3C] tracking-wide">{palavra.palavra}</span>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <button onClick={() => responder(false)} className="pressionavel flex items-center justify-center gap-2 rounded-xl border border-line-strong bg-surface py-4 text-base font-semibold text-ink">
          <XIcon size={18} /> No
        </button>
        <button onClick={() => responder(true)} className="pressionavel flex items-center justify-center gap-2 rounded-xl bg-navy py-4 text-base font-semibold text-white">
          <Check size={18} /> Yes
        </button>
      </div>
      <p className="hidden sm:block text-xs text-ink-faint text-center mt-3">Keyboard: ← No · → Yes</p>
    </div>
  )
}

// ------------------------------------------------------------------ Fill in the Blanks
function CasaLetras({ resto, valor, onChange, autoFocus, rotulo }) {
  return (
    <input value={valor || ''} onChange={(e) => onChange(e.target.value.replace(/\s/g, '').slice(0, resto.length))} autoFocus={autoFocus}
      aria-label={rotulo || `Missing letters (${resto.length})`} spellCheck={false} autoCorrect="off" autoCapitalize="off" autoComplete="off"
      style={{ width: `${resto.length * 0.72 + 0.9}em`, backgroundImage: 'repeating-linear-gradient(90deg, currentColor 0 0.55em, transparent 0.55em 0.72em)', backgroundSize: '100% 1.5px', backgroundPosition: '0.18em 100%', backgroundRepeat: 'no-repeat', letterSpacing: '0.17em' }}
      className="inline-block bg-transparent border-0 px-[0.18em] font-mono text-amber focus:outline-none focus:bg-amber-soft rounded-sm" />
  )
}

export function FillBlanks({ item, B, resp, muda, fim, comTempo }) {
  const f = B[item.refs[0]]
  const resta = useRelogio(20, comTempo, fim)
  return (
    <div>
      {comTempo && <Relogio resta={resta} total={20} />}
      <Enunciado>Type the missing letters to complete the sentence.</Enunciado>
      <form onSubmit={(e) => { e.preventDefault(); fim() }}>
        <p className="text-xl leading-loose text-ink bg-surface rounded-2xl shadow-card px-5 py-6 mb-6">
          {f.antes}<span className="whitespace-nowrap">{f.prefixo}<CasaLetras resto={f.resto} valor={resp?.texto} onChange={(v) => muda({ texto: v })} autoFocus /></span>{f.depois}
        </p>
        <Botao>Next</Botao>
      </form>
    </div>
  )
}

// ------------------------------------------------------------------ Read and Complete
export function ReadComplete({ item, B, resp, muda, fim, comTempo }) {
  const r = B[item.refs[0]]
  const resta = useRelogio(180, comTempo, fim)
  let primeira = true
  return (
    <div>
      {comTempo && <Relogio resta={resta} total={180} />}
      <Enunciado>Type the missing letters to complete the text below.</Enunciado>
      <p className="text-[17px] leading-[2.3] text-ink bg-surface rounded-2xl shadow-card px-5 py-5 mb-6">
        {r.partes.map((p, i) => {
          if (!p.r) return <span key={i}>{p.t}</span>
          const foco = primeira
          primeira = false
          return <span key={i} className="whitespace-nowrap">{p.p}<CasaLetras resto={p.r} valor={resp?.[i]} onChange={(v) => muda({ [i]: v })} autoFocus={foco} /></span>
        })}
      </p>
      <Botao onClick={fim}>Next</Botao>
    </div>
  )
}

// ------------------------------------------------------------------ Listen and Type
export function ListenType({ item, B, resp, muda, fim, comTempo }) {
  const l = B[item.refs[0]]
  const resta = useRelogio(60, comTempo, fim)
  return (
    <div>
      {comTempo && <Relogio resta={resta} total={60} />}
      <Enunciado>Type the statement that you hear.</Enunciado>
      <div className="mb-5"><Tocador src={l.audio} max={3} /></div>
      <AreaTexto valor={resp?.texto} onChange={(v) => muda({ texto: v })} linhas={3} autoFocus={false} />
      <Botao onClick={fim} className="mt-4">Next</Botao>
    </div>
  )
}

// ------------------------------------------------------------------ Interactive Reading
function Passagem({ r, resp, muda, modo, marcando }) {
  // modo: 'palavras' (escolher palavras) | 'lacuna' | 'destaque' (clicar palavras) | 'ler'
  const [inicio, setInicio] = useState(null)
  const palavrasDe = (texto) => texto.split(/(\s+)/)
  let n = 0
  return (
    <div className="text-[16px] leading-[1.9] text-ink bg-surface rounded-2xl shadow-card px-5 py-5 mb-5 space-y-3">
      {r.paragrafos.map((par, i) => (
        <p key={i}>
          {par.map((p, j) => {
            if (p.opcoes && modo === 'destaque') p = { t: ` ${p.opcoes[resp?.palavras?.[`${i}-${j}`] ?? p.certa]} ` }
            if (p.opcoes) {
              const escolha = resp?.palavras?.[`${i}-${j}`]
              if (modo !== 'palavras') return <span key={j} className="font-semibold">{p.opcoes[escolha ?? p.certa]}</span>
              return (
                <EscolhaPalavra key={j} opcoes={p.opcoes} valor={escolha}
                  onEscolher={(k) => muda({ palavras: { ...(resp?.palavras || {}), [`${i}-${j}`]: k } })} />
              )
            }
            if (p.lacuna) {
              const e = resp?.lacuna
              return <span key={j} className={`mx-0.5 rounded px-1.5 ${modo === 'lacuna' ? 'bg-amber-soft text-ink italic' : 'text-ink-soft italic'}`}>{e != null ? r.lacuna.opcoes[e] : '[ ______ ]'}</span>
            }
            if (modo !== 'destaque') return <span key={j}>{p.t}</span>
            return palavrasDe(p.t).map((w, k) => {
              if (!w.trim()) return w
              const pos = n++
              const sel = marcando && marcando.de <= pos && pos <= marcando.ate
              return (
                <span key={`${j}-${k}`} data-pos={pos}
                  onClick={() => {
                    if (inicio == null) { setInicio(pos); marcando?.onMarcar(pos, pos) }
                    else { marcando?.onMarcar(Math.min(inicio, pos), Math.max(inicio, pos)); setInicio(null) }
                  }}
                  className={`cursor-pointer rounded-sm ${sel ? 'bg-amber/40' : 'hover:bg-amber-soft'}`}>{w}</span>
              )
            })
          })}
        </p>
      ))}
    </div>
  )
}

// Lacuna de palavra: em vez da caixinha do navegador (pequena e difícil de ler),
// um botão bem visível que abre as opções grandes num painel embaixo da tela.
function EscolhaPalavra({ opcoes, valor, onEscolher }) {
  const [aberto, setAberto] = useState(false)
  useEffect(() => {
    if (!aberto) return
    const esc = (e) => e.key === 'Escape' && setAberto(false)
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [aberto])
  const escolhida = valor != null
  return (
    <>
      <button type="button" onClick={() => setAberto(true)} aria-haspopup="dialog"
        className={`mx-0.5 inline-flex items-center gap-1 rounded-lg border-2 px-2 py-0 align-baseline text-[16px] font-semibold leading-7 transition ${escolhida
          ? 'border-navy bg-navy text-white'
          : 'border-dashed border-amber bg-amber-soft text-ink'}`}>
        {escolhida ? opcoes[valor] : 'choose'}
        <ChevronDown size={15} aria-hidden="true" />
      </button>
      {aberto && createPortal(
        <div className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center bg-black/45 p-3" onClick={() => setAberto(false)}>
          <div role="dialog" aria-label="Choose the missing word" onClick={(e) => e.stopPropagation()}
            className="animar-entrada w-full max-w-md rounded-2xl bg-surface p-4 shadow-xl">
            <p className="text-sm font-semibold text-ink-soft mb-3">Choose the missing word</p>
            <div className="space-y-2">
              {opcoes.map((o, k) => (
                <button key={k} type="button" onClick={() => { onEscolher(k); setAberto(false) }} autoFocus={k === 0}
                  className={`pressionavel w-full rounded-xl border-2 px-4 py-3.5 text-left text-lg font-semibold transition ${valor === k ? 'border-navy bg-navy text-white' : 'border-line-strong bg-surface text-ink hover:border-navy'}`}>
                  {o}
                </button>
              ))}
            </div>
            <button type="button" onClick={() => setAberto(false)} className="mt-3 w-full py-2 text-sm text-ink-soft">Cancel</button>
          </div>
        </div>,
        // fora do <p> do texto, mas dentro da área com data-tema (cores claro/escuro)
        document.querySelector('[data-tema]') || document.body,
      )}
    </>
  )
}

// todas as palavras da passagem em ordem (para o destaque virar texto)
function palavrasPassagem(r, resp) {
  const out = []
  r.paragrafos.forEach((par, i) => par.forEach((p, j) => {
    const t = p.opcoes ? p.opcoes[resp?.palavras?.[`${i}-${j}`] ?? p.certa] : p.t
    if (t) out.push(...t.split(/\s+/).filter(Boolean))
  }))
  return out
}

function Opcoes({ opcoes, valor, onEscolher }) {
  return (
    <div className="space-y-2" role="radiogroup">
      {opcoes.map((o, k) => (
        <button key={k} role="radio" aria-checked={valor === k} onClick={() => onEscolher(k)}
          className={`pressionavel w-full flex items-start gap-3 text-left rounded-xl border-2 px-4 py-3 text-[15px] leading-snug transition ${valor === k ? 'border-navy bg-navy text-white' : 'border-line-strong bg-surface text-ink hover:border-navy'}`}>
          <span className={`mt-0.5 w-5 h-5 shrink-0 rounded-full border-2 flex items-center justify-center ${valor === k ? 'border-white' : 'border-line-strong'}`}>
            {valor === k && <span className="w-2.5 h-2.5 rounded-full bg-white" />}
          </span>
          <span>{o}</span>
        </button>
      ))}
    </div>
  )
}

export function InteractiveReading({ item, B, resp, muda, fim, comTempo }) {
  const r = B[item.refs[0]]
  const [etapa, setEtapa] = useState(0)
  const resta = useRelogio(420, comTempo, fim)
  const palavras = palavrasPassagem(r, resp)
  const etapas = [
    { titulo: 'Select the best option for each missing word.', modo: 'palavras' },
    { titulo: 'Select the best sentence to fill in the gap in the passage.', modo: 'lacuna', chave: 'lacuna' },
    { titulo: `Highlight the answer: ${r.destaque[0].pergunta}`, modo: 'destaque', k: 0 },
    { titulo: `Highlight the answer: ${r.destaque[1].pergunta}`, modo: 'destaque', k: 1 },
    { titulo: 'Select the idea that is expressed in the passage.', modo: 'ler', chave: 'ideia' },
    { titulo: 'Select the best title for the passage.', modo: 'ler', chave: 'titulo' },
  ]
  const e = etapas[etapa]
  const marca = e.k != null ? (resp?.marcas?.[e.k] || null) : null
  const marcando = e.modo === 'destaque' && {
    de: marca?.de ?? -1, ate: marca?.ate ?? -1,
    onMarcar: (de, ate) => muda({
      marcas: { ...(resp?.marcas || {}), [e.k]: { de, ate } },
      destaque: { ...(resp?.destaque || {}), [e.k]: palavras.slice(de, ate + 1).join(' ') },
    }),
  }
  return (
    <div>
      {comTempo && <Relogio resta={resta} total={420} />}
      <p className="text-xs text-ink-soft mb-1">Task {etapa + 1} of 6</p>
      <Enunciado>{e.titulo}</Enunciado>
      {e.modo === 'destaque' && <p className="text-xs text-ink-soft -mt-2 mb-3">Tap the first word of the answer, then the last word.</p>}
      <Passagem r={r} resp={resp} muda={muda} modo={e.modo} marcando={marcando} />
      {e.chave && <div className="mb-5"><Opcoes opcoes={r[e.chave].opcoes} valor={resp?.[e.chave]} onEscolher={(k) => muda({ [e.chave]: k })} /></div>}
      <Botao onClick={() => (etapa < 5 ? setEtapa(etapa + 1) : fim())}>{etapa < 5 ? 'Next task' : 'Finish passage'}</Botao>
    </div>
  )
}

// ------------------------------------------------------------------ Interactive Listening
export function InteractiveListening({ item, B, resp, muda, fim, comTempo }) {
  const c = B[item.refs[0]]
  const [etapa, setEtapa] = useState(0) // 0 = ouvir + completar; 1..n = turnos; n+1 = resumo
  const n = c.turnos.length
  const tempo = etapa === 0 ? TEMPO.ilCompletar : etapa <= n ? TEMPO.ilTurno : TEMPO.ilResumo
  const seguir = () => (etapa <= n ? setEtapa(etapa + 1) : fim())
  const resta = useRelogio(tempo, comTempo, seguir, etapa)
  const rotuloEtapa = etapa === 0 ? 'Listen and complete' : etapa <= n ? `Listen and respond · ${etapa} of ${n}` : 'Summarize the conversation'
  return (
    <div key={etapa}>
      {comTempo && <Relogio resta={resta} total={tempo} />}
      <p className="rotulo-aluno mb-1">{rotuloEtapa}</p>
      <p className="text-sm text-ink-soft mb-4">{c.cenario}</p>
      {etapa === 0 && (
        <>
          <div className="mb-5"><Tocador src={c.intro} max={2} rotulo={`Listen to ${c.falante}`} /></div>
          <Enunciado>Complete the summary with the missing words.</Enunciado>
          <p className="text-[16px] leading-[2.2] text-ink bg-surface rounded-2xl shadow-card px-5 py-5 mb-5">
            {c.completar.map((p, i) => p.r
              ? <input key={i} value={resp?.completar?.[i] || ''} aria-label="Missing word" spellCheck={false} autoCapitalize="off" autoComplete="off"
                  onChange={(e) => muda({ completar: { ...(resp?.completar || {}), [i]: e.target.value } })}
                  className="mx-1 w-32 border-b-2 border-amber bg-amber-soft/50 px-1.5 text-ink focus:outline-none focus:bg-amber-soft rounded-t" />
              : <span key={i}>{p.t}</span>)}
          </p>
        </>
      )}
      {etapa >= 1 && etapa <= n && (
        <>
          <div className="mb-5"><Tocador src={c.turnos[etapa - 1].audio} max={1} auto rotulo={`${c.falante} is speaking`} /></div>
          <Enunciado>Select the best response.</Enunciado>
          <div className="mb-5">
            <Opcoes opcoes={c.turnos[etapa - 1].opcoes} valor={resp?.turnos?.[etapa - 1]}
              onEscolher={(k) => muda({ turnos: { ...(resp?.turnos || {}), [etapa - 1]: k } })} />
          </div>
        </>
      )}
      {etapa === n + 1 && (
        <>
          <Enunciado>Write a summary of the conversation you just had.</Enunciado>
          <AreaTexto valor={resp?.resumo} onChange={(v) => muda({ resumo: v })} linhas={6} />
        </>
      )}
      <Botao onClick={seguir} className="mt-4">{etapa === n + 1 ? 'Finish' : 'Next'}</Botao>
    </div>
  )
}

// ------------------------------------------------------------------ escrita
function Foto({ foto }) {
  return (
    <figure className="mb-4">
      <img src={foto.arquivo} alt="" className="w-full max-h-80 object-cover rounded-2xl" />
      <figcaption className="text-[10px] text-ink-faint mt-1">Photo: {foto.credito.autor} · {foto.credito.licenca} · Wikimedia Commons</figcaption>
    </figure>
  )
}

export function WriteAboutPhoto({ item, B, resp, muda, fim, comTempo }) {
  const resta = useRelogio(60, comTempo, fim)
  return (
    <div>
      {comTempo && <Relogio resta={resta} total={60} />}
      <Enunciado>Write one or more sentences that describe the image.</Enunciado>
      <Foto foto={B[item.refs[0]]} />
      <AreaTexto valor={resp?.texto} onChange={(v) => muda({ texto: v })} linhas={4} />
      <Botao onClick={fim} className="mt-4">Next</Botao>
    </div>
  )
}

export function InteractiveWriting({ item, B, resp, muda, fim, comTempo }) {
  const q = B[item.refs[0]]
  const [parte, setParte] = useState(resp?.texto && resp?.seguimentoIniciado ? 2 : 1)
  const ir2 = () => { setParte(2); muda({ seguimentoIniciado: true }) }
  const tempo = parte === 1 ? 300 : TEMPO.iwSeguimento
  const resta = useRelogio(tempo, comTempo, parte === 1 ? ir2 : fim, parte)
  return (
    <div key={parte}>
      {comTempo && <Relogio resta={resta} total={tempo} />}
      <p className="rotulo-aluno mb-1">Part {parte} of 2</p>
      <Enunciado>{q.pergunta}</Enunciado>
      {parte === 2 && (
        <>
          <p className="text-sm text-ink-soft bg-paper border border-line rounded-xl px-4 py-3 mb-4 whitespace-pre-wrap max-h-32 overflow-y-auto">{resp?.texto || '(no answer)'}</p>
          <p className="font-display text-lg font-semibold text-ink mb-3">{q.seguimento}</p>
        </>
      )}
      <AreaTexto valor={parte === 1 ? resp?.texto : resp?.seguimento} onChange={(v) => muda(parte === 1 ? { texto: v } : { seguimento: v })} linhas={9} />
      <p className="text-xs text-ink-soft mt-1">Aim for at least {parte === 1 ? 50 : 30} words.</p>
      <Botao onClick={parte === 1 ? ir2 : fim} className="mt-4">{parte === 1 ? 'Continue' : 'Finish'}</Botao>
    </div>
  )
}

export function WritingSample({ item, B, resp, muda, fim, comTempo }) {
  const q = B[item.refs[0]]
  const [escrevendo, setEscrevendo] = useState(!!resp?.texto)
  const tempo = escrevendo ? 300 : TEMPO.preparoSample
  const resta = useRelogio(tempo, comTempo, escrevendo ? fim : () => setEscrevendo(true), escrevendo)
  return (
    <div key={String(escrevendo)}>
      {comTempo && <Relogio resta={resta} total={tempo} rotulo={escrevendo ? 'Time left' : 'Preparation'} />}
      <Enunciado>{q.pergunta}</Enunciado>
      {!escrevendo ? (
        <>
          <p className="text-sm text-ink-soft mb-4">Think about what you want to say. You will have 5 minutes to write. Institutions that receive your score can read this answer.</p>
          <Botao onClick={() => setEscrevendo(true)}>Start writing</Botao>
        </>
      ) : (
        <>
          <AreaTexto valor={resp?.texto} onChange={(v) => muda({ texto: v })} linhas={10} />
          <p className="text-xs text-ink-soft mt-1">Aim for at least 100 words.</p>
          <Botao onClick={fim} className="mt-4">Finish</Botao>
        </>
      )}
    </div>
  )
}

// ------------------------------------------------------------------ fala
// Prepara (N s) → grava (até max s; só deixa parar depois do mínimo) → envia
function Gravador({ preparo, max, min, comTempo, aoGravar, enviarAudio, nome, gravado, autoIniciar }) {
  const [fase, setFase] = useState(gravado ? 'pronto' : preparo ? 'preparo' : 'aguardando')
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)
  const gravacao = useRef(null)
  const [inicio, setInicio] = useState(0)
  const [agora, setAgora] = useState(Date.now())

  async function comecar() {
    setErro('')
    try { gravacao.current = await comecarGravacao() } catch { setErro('Allow the microphone to record your answer.'); setFase('aguardando'); return }
    const t0 = Date.now()
    setInicio(t0)
    setAgora(t0)
    setFase('gravando')
  }
  async function parar() {
    const g = gravacao.current
    if (!g) return
    gravacao.current = null
    setFase('enviando')
    setEnviando(true)
    const { blob, tipo, texto } = await g.parar()
    try {
      const caminho = await enviarAudio(blob, tipo, nome)
      aoGravar({ audio: caminho, transcricao: texto })
      setFase('pronto')
    } catch (e) {
      setErro(`Could not save the recording: ${e.message}`)
      setFase('aguardando')
    }
    setEnviando(false)
  }
  useEffect(() => () => { gravacao.current?.parar() }, [])
  useEffect(() => { if (autoIniciar && fase === 'aguardando' && !gravado) comecar() }, [autoIniciar]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (fase !== 'gravando') return
    const t = setInterval(() => setAgora(Date.now()), 250)
    return () => clearInterval(t)
  }, [fase])
  const restaPreparo = useRelogio(preparo || 0, fase === 'preparo', comecar)
  const passou = fase === 'gravando' ? Math.max(0, Math.floor((agora - inicio) / 1000)) : 0
  useEffect(() => { if (fase === 'gravando' && passou >= max) parar() }, [passou]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!podeGravar) return <p className="text-sm text-ink-soft bg-paper rounded-xl p-4">This browser can't record audio. Open the app in Chrome (Android/computer) or Safari (iPhone).</p>
  const pct = fase === 'gravando' ? Math.min(100, (passou / max) * 100) : 0
  return (
    <div className="flex flex-col items-center gap-3 py-2">
      {fase === 'preparo' && (
        <>
          {comTempo && <p className="text-sm text-ink-soft">Preparation · <b className="text-ink tabular-nums">{fmt(restaPreparo)}</b></p>}
          <Botao onClick={comecar}><span className="flex items-center gap-2"><Mic size={16} /> Start speaking now</span></Botao>
        </>
      )}
      {fase === 'aguardando' && (
        <button onClick={comecar} className="pressionavel w-24 h-24 rounded-full bg-navy text-white flex flex-col items-center justify-center gap-1">
          <Mic size={28} /><span className="text-xs font-semibold">Record</span>
        </button>
      )}
      {fase === 'gravando' && (
        <>
          <button onClick={parar} disabled={passou < min} aria-label="Stop recording"
            className="pressionavel relative w-24 h-24 rounded-full flex items-center justify-center text-white disabled:cursor-not-allowed"
            style={{ background: `conic-gradient(#C2412F ${pct}%, var(--color-line-strong) ${pct}% 100%)` }}>
            <span className="w-[84px] h-[84px] rounded-full bg-[#C2412F] flex flex-col items-center justify-center">
              <Square size={20} className="fill-white" />
              <span className="font-display text-lg font-semibold mt-0.5 tabular-nums">{fmt(Math.max(0, max - passou))}</span>
            </span>
          </button>
          <p className="text-xs text-ink-soft">{min > 0 && passou < min ? `Keep talking — you can stop after ${fmt(min)}` : 'Recording… tap to stop'}</p>
        </>
      )}
      {fase === 'enviando' && <p className="text-sm text-ink-soft">{enviando ? 'Saving your recording…' : ''}</p>}
      {fase === 'pronto' && <p className="text-sm font-semibold text-teal flex items-center gap-1.5"><Check size={16} /> Recorded</p>}
      {erro && <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{erro}</p>}
    </div>
  )
}

function Fala({ titulo, children, item, resp, muda, fim, comTempo, enviarAudio, preparo, max, min }) {
  return (
    <div>
      {children}
      <Gravador preparo={preparo} max={max} min={comTempo ? min : 0} comTempo={comTempo} enviarAudio={enviarAudio} nome={item.id}
        gravado={!!resp?.audio} aoGravar={(r) => muda(r)} />
      <Botao onClick={fim} disabled={!resp?.audio} className="mt-4">Next</Botao>
    </div>
  )
}

export function SpeakAboutPhoto(props) {
  const { item, B } = props
  return (
    <Fala {...props} titulo="Speak about the photo" preparo={TEMPO.preparoFala} max={90} min={TEMPO.falaMin.sap}>
      <Enunciado>Speak for 30 seconds or more about the image below.</Enunciado>
      <Foto foto={B[item.refs[0]]} />
    </Fala>
  )
}

export function ReadThenSpeak(props) {
  const q = props.B[props.item.refs[0]]
  return (
    <Fala {...props} titulo="Read, then speak" preparo={TEMPO.preparoFala} max={90} min={TEMPO.falaMin.rts}>
      <Enunciado>{q.tema}</Enunciado>
      <p className="text-sm text-ink-soft mb-1">In your answer, you should talk about:</p>
      <ul className="list-disc pl-5 text-[15px] text-ink mb-4 space-y-0.5">{q.pontos.map((p) => <li key={p}>{p}</li>)}</ul>
    </Fala>
  )
}

export function SpeakingSample(props) {
  const q = props.B[props.item.refs[0]]
  return (
    <Fala {...props} titulo="Speaking sample" preparo={TEMPO.preparoSample} max={180} min={TEMPO.falaMin.ss}>
      <Enunciado>{q.pergunta}</Enunciado>
      <p className="text-sm text-ink-soft mb-4">Speak for 1 to 3 minutes. Institutions that receive your score can listen to this answer.</p>
    </Fala>
  )
}

export function InteractiveSpeaking({ item, B, resp, muda, fim, comTempo, enviarAudio }) {
  const bloco = B[item.refs[0]]
  const lista = item.perguntas
  const [n, setN] = useState(() => Math.max(0, lista.findIndex((k) => !resp?.audios?.[k])))
  const [ouviu, setOuviu] = useState(false)
  const k = lista[n]
  const q = bloco.perguntas[k]
  const gravado = !!resp?.audios?.[k]
  const seguir = () => { if (n + 1 < lista.length) { setN(n + 1); setOuviu(false) } else fim() }
  return (
    <div key={n}>
      <p className="rotulo-aluno mb-1">Question {n + 1} of {lista.length}</p>
      <Enunciado>Listen to the question and answer it out loud.</Enunciado>
      <div className="mb-4"><Tocador src={q.audio} max={1} auto onTerminou={() => setOuviu(true)} rotulo="Question" /></div>
      {(ouviu || gravado) && (
        <Gravador max={TIPOS_IS_MAX} min={0} comTempo={comTempo} enviarAudio={enviarAudio} nome={`${item.id}-${k}`} gravado={gravado} autoIniciar
          aoGravar={(r) => muda({ audios: { ...(resp?.audios || {}), [k]: r.audio }, transcricoes: { ...(resp?.transcricoes || {}), [k]: r.transcricao } })} />
      )}
      <Botao onClick={seguir} disabled={!gravado} className="mt-4">{n + 1 < lista.length ? 'Next question' : 'Finish'}</Botao>
    </div>
  )
}
const TIPOS_IS_MAX = 35

export const COMPONENTES = {
  rs: ReadSelect, fib: FillBlanks, rc: ReadComplete, lt: ListenType, ir: InteractiveReading, il: InteractiveListening,
  wap: WriteAboutPhoto, iw: InteractiveWriting, ws: WritingSample, sap: SpeakAboutPhoto, rts: ReadThenSpeak, is: InteractiveSpeaking, ss: SpeakingSample,
}
