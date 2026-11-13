import { abrirLivro } from '../lib/abrirLivro'

// livros do curso regular (numerados 01–10)
export const CURSO = ['Spark', 'Ignition', 'Cruise', 'Momentum', 'Propulsion', 'Velocity', 'Mastery', 'Synergy', 'Apex', 'Beyond']
// livros especiais (inglês para fins específicos): sem número, depois do curso
export const ESPECIAIS = ['Heartbeat']
export const NIVEIS = [...CURSO, ...ESPECIAIS]

// número do livro na sequência do curso (Spark = 1 … Beyond = 10)
export function numeroLivro(nivel) {
  const i = CURSO.indexOf(nivel)
  return i < 0 ? null : i + 1
}

// "01 · Spark" — nome com o número na frente
export function nomeLivro(nivel) {
  const n = numeroLivro(nivel)
  return n ? `${String(n).padStart(2, '0')} · ${nivel}` : nivel
}

// ordena qualquer lista de livros pela sequência do curso
export function ordenarLivros(lista, chave = (l) => l.nivel) {
  const pos = (l) => { const n = numeroLivro(chave(l)); return n ?? 50 + ESPECIAIS.indexOf(chave(l)) }
  return [...lista].sort((a, b) => pos(a) - pos(b))
}

export function LivrosGrid({ livros, onSelecionar }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
      {ordenarLivros(livros).map((l) => (
        <button
          key={l.nivel}
          onClick={(e) => { if (l.bloqueado) return; const el = e.currentTarget; abrirLivro(el, `/capas/${l.nivel.toLowerCase()}.jpg`, () => onSelecionar(l)) }}
          disabled={l.bloqueado}
          className={`relative rounded-2xl overflow-hidden aspect-[3/4] text-left transition ${
            l.bloqueado ? 'opacity-40 cursor-not-allowed' : 'hover:-translate-y-0.5 hover:shadow-card-amber'
          }`}
        >
          <img
            src={`/capas/${l.nivel.toLowerCase()}.jpg`}
            alt=""
            className="absolute inset-0 w-full h-full object-cover"
            onError={(e) => { e.target.style.display = 'none' }}
          />
          {/* A capa já traz o número e o nome do livro: por cima, só o progresso */}
          {typeof l.progresso === 'number' && (
            <div className="absolute top-0 inset-x-0 h-1.5 bg-black/30">
              <div className="h-full bg-amber transition-all" style={{ width: `${Math.max(l.progresso, 2)}%` }} />
            </div>
          )}
          <span className="sr-only">{nomeLivro(l.nivel)}{l.subtitulo ? ` · ${l.subtitulo}` : ''}{typeof l.progresso === 'number' ? ` · ${l.progresso}% done` : ''}</span>
        </button>
      ))}
    </div>
  )
}
