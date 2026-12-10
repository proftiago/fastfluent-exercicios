import { useEffect, useRef, useState } from 'react'
import { Play, Square, ChevronLeft, ChevronRight, Repeat, Pause } from 'lucide-react'

// Estudo de uma frase por vez (aluno): frase grande, tocar, devagar,
// "Tocar todas" (toca em sequência com pausa para o aluno repetir) e
// Anterior/Próxima ao alcance do polegar. Ao passar da última, chama onFim.
// itens: [{ texto, imagem }]
export function EstudoPlayer({ itens, cor, rotulo, onFim, textoFim = 'Concluir' }) {
  const [i, setI] = useState(0)
  const [devagar, setDevagar] = useState(false)
  const [tocando, setTocando] = useState(false)
  const [todas, setTodas] = useState(false)
  const todasRef = useRef(false)
  const espera = useRef(null)

  useEffect(() => () => { window.speechSynthesis?.cancel(); clearTimeout(espera.current) }, [])
  useEffect(() => { setI(0) }, [itens])

  const item = itens[i]
  if (!item) return null

  function falar(idx, depois) {
    const s = window.speechSynthesis
    if (!s) { depois?.(); return }
    s.cancel()
    const u = new SpeechSynthesisUtterance(itens[idx].texto.replace(/\//g, ','))
    u.lang = 'en-US'
    u.rate = devagar ? 0.75 : 1
    u.onend = () => { setTocando(false); depois?.() }
    u.onerror = () => { setTocando(false) }
    setTocando(true)
    s.speak(u)
  }

  function tocar() {
    if (tocando) { window.speechSynthesis?.cancel(); setTocando(false); return }
    falar(i)
  }

  function pararTodas() {
    todasRef.current = false
    setTodas(false)
    clearTimeout(espera.current)
    window.speechSynthesis?.cancel()
    setTocando(false)
  }

  // toca a atual, espera o tempo de o aluno repetir e passa para a próxima
  function tocarTodas() {
    if (todas) { pararTodas(); return }
    todasRef.current = true
    setTodas(true)
    const passo = (idx) => {
      if (!todasRef.current) return
      setI(idx)
      falar(idx, () => {
        if (!todasRef.current) return
        const pausa = 1200 + itens[idx].texto.length * 60
        espera.current = setTimeout(() => {
          if (idx + 1 < itens.length) passo(idx + 1)
          else pararTodas()
        }, pausa)
      })
    }
    passo(i)
  }

  function ir(novo) {
    pararTodas()
    if (novo >= itens.length) { onFim?.(); return }
    setI(Math.max(0, novo))
  }

  const ultima = i === itens.length - 1
  return (
    <div className="flex flex-col min-h-[calc(100dvh-210px)]">
      <div className="flex items-center gap-3 mb-1">
        <div className="flex-1 h-2 rounded-full bg-line overflow-hidden" aria-hidden="true">
          <div className="h-full rounded-full transition-all" style={{ width: `${((i + 1) / itens.length) * 100}%`, background: cor }} />
        </div>
        <span className="text-sm font-semibold text-ink-soft tabular-nums">{i + 1} de {itens.length}</span>
      </div>

      <div className="flex-1 flex flex-col justify-center py-8" aria-live="polite">
        {rotulo && <p className="text-sm font-semibold mb-3" style={{ color: cor }}>{rotulo}</p>}
        {item.imagem && <img src={item.imagem} alt="" className="w-40 h-40 rounded-2xl object-cover mb-5" />}
        <p className="font-display text-[34px] leading-[1.12] font-semibold text-ink tracking-tight">{item.texto}</p>
      </div>

      <div className="flex items-center justify-center gap-7 mb-6">
        <button onClick={() => setDevagar((v) => !v)} aria-pressed={devagar}
          className="flex flex-col items-center gap-1 text-[13px] text-ink-soft">
          <span className={`w-[52px] h-[52px] rounded-full flex items-center justify-center text-sm font-bold ${devagar ? 'bg-navy text-white' : 'bg-surface text-ink shadow-card'}`}>0.75</span>
          devagar
        </button>
        <button onClick={tocar} aria-label={tocando ? 'Parar' : `Ouvir: ${item.texto}`}
          className="pressionavel w-[88px] h-[88px] rounded-full flex items-center justify-center text-white shadow-card"
          style={{ background: cor }}>
          {tocando ? <Square size={28} fill="currentColor" /> : <Play size={36} fill="currentColor" className="ml-1" />}
        </button>
        <button onClick={tocarTodas} aria-pressed={todas}
          className="flex flex-col items-center gap-1 text-[13px] text-ink-soft">
          <span className={`w-[52px] h-[52px] rounded-full flex items-center justify-center ${todas ? 'bg-navy text-white' : 'bg-surface text-ink shadow-card'}`}>
            {todas ? <Pause size={20} /> : <Repeat size={20} />}
          </span>
          {todas ? 'parar' : 'tocar todas'}
        </button>
      </div>

      <div className="flex gap-3">
        <button onClick={() => ir(i - 1)} disabled={i === 0} aria-label="Anterior"
          className="h-[52px] w-[52px] rounded-full border-2 border-line-strong text-ink flex items-center justify-center disabled:opacity-30 shrink-0">
          <ChevronLeft size={22} />
        </button>
        <button onClick={() => ir(i + 1)}
          className="pressionavel flex-1 h-[52px] rounded-full bg-navy text-white text-[15px] font-semibold flex items-center justify-center gap-1.5">
          {ultima ? textoFim : 'Próxima'} <ChevronRight size={18} />
        </button>
      </div>
    </div>
  )
}
