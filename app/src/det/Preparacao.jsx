import { useRef, useState } from 'react'
import { ChevronLeft, Volume2, Mic, Check, Square } from 'lucide-react'
import { comecarGravacao, podeGravar } from '../lib/fala'

// Antes da prova adaptativa: regras e checagem de som e microfone, como a
// prova real faz no começo (sem a parte da câmera e da identidade).

const REGRAS = [
  'The test takes about 1 hour. Find a quiet, well-lit room and use a computer if you can.',
  'It is adaptive: the questions get harder or easier depending on your answers. Don\'t worry if they feel difficult.',
  'Each question has a time limit. When the time runs out, the test moves on by itself.',
  'You can\'t go back to a question after you leave it.',
  'No notes, no dictionary, no translator, no other people in the room.',
  'At the end you get your score (10–160) with subscores, in a few seconds.',
]

export function Preparacao({ B, erro, onVoltar, onComecar }) {
  const [passo, setPasso] = useState(0) // 0 regras · 1 som · 2 microfone
  const [ouviu, setOuviu] = useState(false)
  const [gravando, setGravando] = useState(false)
  const [teste, setTeste] = useState(null) // url do áudio gravado
  const [erroMic, setErroMic] = useState('')
  const [comecando, setComecando] = useState(false)
  const grav = useRef(null)
  const exemplo = Object.values(B).find((x) => x.id?.startsWith('lt-') && x.nivel === 'A2')

  async function gravar() {
    setErroMic('')
    try {
      grav.current = await comecarGravacao()
      setGravando(true)
      setTimeout(parar, 4000)
    } catch {
      setErroMic('We couldn\'t use your microphone. Allow microphone access in your browser and try again.')
    }
  }
  async function parar() {
    if (!grav.current) return
    const g = grav.current
    grav.current = null
    const { blob } = await g.parar()
    setGravando(false)
    setTeste(URL.createObjectURL(blob))
  }

  const botao = 'pressionavel px-7 py-3.5 rounded-2xl text-sm font-bold uppercase tracking-wider disabled:opacity-40'
  return (
    <div className="animar-entrada max-w-xl">
      <button onClick={onVoltar} className="flex items-center gap-1 text-sm text-ink-soft hover:text-ink mb-4"><ChevronLeft size={16} /> Back</button>
      <p className="rotulo-aluno">Practice test · step {passo + 1} of 3</p>

      {passo === 0 && (
        <>
          <h2 className="font-display text-3xl font-semibold text-ink mt-1 mb-4">Before you begin</h2>
          <ol className="bg-surface rounded-2xl shadow-card p-5 mb-6 space-y-3">
            {REGRAS.map((r, i) => (
              <li key={i} className="flex gap-3 text-[15px] text-ink"><span className="w-6 h-6 rounded-full bg-navy text-white text-xs font-bold grid place-items-center shrink-0">{i + 1}</span>{r}</li>
            ))}
          </ol>
          <div className="flex justify-end"><button onClick={() => setPasso(1)} className={`${botao} bg-navy text-white`}>Continue</button></div>
        </>
      )}

      {passo === 1 && (
        <>
          <h2 className="font-display text-3xl font-semibold text-ink mt-1 mb-2">Check your sound</h2>
          <p className="text-[15px] text-ink-soft mb-5">Play the sentence. Turn the volume up until you can hear it clearly.</p>
          <div className="bg-surface rounded-2xl shadow-card p-6 mb-6 flex flex-col items-center gap-4">
            <button onClick={() => { new Audio(exemplo?.audio).play().catch(() => {}); setOuviu(true) }}
              className="pressionavel w-20 h-20 rounded-full bg-[#1CB0F6] text-white grid place-items-center shadow-card" aria-label="Play sample sound"><Volume2 size={34} /></button>
            <span className="text-sm text-ink-soft">{ouviu ? 'Can you hear it? You can play it again.' : 'Tap to play'}</span>
          </div>
          <div className="flex justify-between">
            <button onClick={() => setPasso(0)} className={`${botao} text-ink-soft`}>Back</button>
            <button onClick={() => setPasso(2)} disabled={!ouviu} className={`${botao} bg-navy text-white`}>I can hear it</button>
          </div>
        </>
      )}

      {passo === 2 && (
        <>
          <h2 className="font-display text-3xl font-semibold text-ink mt-1 mb-2">Check your microphone</h2>
          <p className="text-[15px] text-ink-soft mb-5">Record yourself saying: <i>“My name is … and I'm ready for the test.”</i> Then listen to the recording.</p>
          <div className="bg-surface rounded-2xl shadow-card p-6 mb-4 flex flex-col items-center gap-4">
            {!podeGravar && <p className="text-sm text-[#C2412F] text-center">This browser can't record audio. Use Chrome or Safari, ideally on a computer.</p>}
            {podeGravar && (
              <button onClick={gravando ? parar : gravar}
                className={`pressionavel w-20 h-20 rounded-full grid place-items-center text-white shadow-card ${gravando ? 'bg-[#C2412F] animate-pulse' : 'bg-navy'}`}
                aria-label={gravando ? 'Stop recording' : 'Record'}>{gravando ? <Square size={28} /> : <Mic size={32} />}</button>
            )}
            <span className="text-sm text-ink-soft">{gravando ? 'Recording… (4 seconds)' : teste ? 'Listen to your recording:' : 'Tap to record'}</span>
            {teste && <audio src={teste} controls className="w-full max-w-xs" />}
            {erroMic && <p className="text-sm text-[#C2412F] text-center">{erroMic}</p>}
          </div>
          {teste && <p className="flex items-center gap-1.5 text-sm text-teal mb-4"><Check size={16} /> If you can hear yourself clearly, you're ready.</p>}
          {erro && <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2 mb-3">{erro}</p>}
          <div className="flex justify-between">
            <button onClick={() => setPasso(1)} className={`${botao} text-ink-soft`}>Back</button>
            <button onClick={async () => { setComecando(true); await onComecar(); setComecando(false) }} disabled={(!teste && podeGravar) || comecando}
              className={`${botao} bg-[#58A700] text-white`}>{comecando ? 'Starting…' : 'Start the test'}</button>
          </div>
        </>
      )}
    </div>
  )
}
