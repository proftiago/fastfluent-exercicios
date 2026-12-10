import { ChevronLeft, Home } from 'lucide-react'

export function NavTopo({ onVoltar, onHome, titulo }) {
  return (
    <div className="flex items-center justify-between mb-4">
      <button onClick={onVoltar} className="flex items-center gap-1 h-11 -ml-1 pr-2 text-[15px] text-ink-soft hover:text-ink transition">
        <ChevronLeft size={18} /> Voltar
      </button>
      {titulo && <p className="text-[15px] font-semibold text-ink truncate px-2">{titulo}</p>}
      <button onClick={onHome} className="w-11 h-11 -mr-2 flex items-center justify-center text-ink-soft hover:text-ink transition" aria-label="Início" title="Início">
        <Home size={19} />
      </button>
    </div>
  )
}
