import { useState } from 'react'
import { Home, ListChecks, Volume2, Languages, Sparkles } from 'lucide-react'

// Aviso "o app foi atualizado", mostrado uma vez por aparelho para cada versão.
// Para anunciar uma nova versão no futuro: troque VERSAO e a lista ITENS.
const VERSAO = '2026-12-redesign'
const CHAVE = 'ff_novidades_vistas'

const ITENS = [
  { icone: Home, titulo: 'Início mais simples',
    texto: 'Logo na abertura você vê onde parou, o próximo dever e seus livros.' },
  { icone: ListChecks, titulo: 'Lição com roteiro',
    texto: 'Cada lição mostra os passos e marca com um check o que você já fez. O botão leva direto para onde você parou.' },
  { icone: Volume2, titulo: 'Uma frase de cada vez',
    texto: 'Ouça, repita e avance no seu ritmo. Tem "devagar" e "tocar todas", que dá tempo de repetir cada frase.' },
  { icone: Languages, titulo: 'Menus em português',
    texto: 'Os botões e instruções agora estão em português. O conteúdo das lições continua em inglês.' },
  { icone: Sparkles, titulo: 'Capas novas e mais conforto',
    texto: 'Capas novas para os livros, letras maiores e erros mostrados com calma, sempre com a resposta certa.' },
]

export function deveMostrarNovidades() {
  try { return localStorage.getItem(CHAVE) !== VERSAO } catch { return false }
}

export function Novidades({ nome, onFechar }) {
  const [saindo, setSaindo] = useState(false)
  function fechar() {
    try { localStorage.setItem(CHAVE, VERSAO) } catch { /* sem armazenamento: mostra de novo, sem problema */ }
    setSaindo(true)
    setTimeout(onFechar, 180)
  }
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="novidades-titulo"
      className={`fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-navy-deep/60 backdrop-blur-sm transition-opacity duration-200 ${saindo ? 'opacity-0' : 'opacity-100'}`}>
      <div className="w-full sm:max-w-md max-h-[92vh] overflow-y-auto bg-paper text-ink rounded-t-3xl sm:rounded-3xl shadow-xl">
        <div className="flex h-1.5 overflow-hidden rounded-t-3xl" aria-hidden="true">
          {['#E4573D', '#D9692B', '#E9B949', '#7DB46C', '#2E8B7A', '#2E6FA7', '#3A4A9A', '#5B3F8F', '#24305E', '#0F1424']
            .map((c) => <span key={c} className="flex-1" style={{ background: c }} />)}
        </div>
        <div className="px-6 pt-6 pb-4">
          <p className="text-sm font-semibold text-teal">App atualizado</p>
          <h2 id="novidades-titulo" className="font-display text-[28px] leading-tight mt-1">
            {nome ? `${nome}, o app ficou de cara nova` : 'O app ficou de cara nova'}
          </h2>
          <p className="text-[15px] text-ink-soft mt-2">
            Mudamos o app para deixar seus estudos mais leves. Veja o que mudou para você:
          </p>
        </div>
        <ul className="px-6 space-y-4">
          {ITENS.map(({ icone: Icone, titulo, texto }) => (
            <li key={titulo} className="flex gap-3">
              <span className="shrink-0 w-10 h-10 rounded-full bg-surface flex items-center justify-center text-navy">
                <Icone size={20} aria-hidden="true" />
              </span>
              <div>
                <p className="font-semibold text-[15px]">{titulo}</p>
                <p className="text-sm text-ink-soft leading-snug">{texto}</p>
              </div>
            </li>
          ))}
        </ul>
        <div className="px-6 pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          <button onClick={fechar} autoFocus
            className="w-full h-12 rounded-full bg-navy text-white font-semibold text-base active:scale-[0.98] transition">
            Vamos lá
          </button>
          <p className="text-xs text-ink-faint text-center mt-3">Seu progresso e seus deveres continuam os mesmos.</p>
        </div>
      </div>
    </div>
  )
}
