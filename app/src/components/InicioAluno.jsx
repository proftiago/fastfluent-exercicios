import { useEffect, useState } from 'react'
import { Camera, Flame, Star, Check, Lock, PlayCircle, ArrowRight, Clock, ListChecks, ChevronRight, Play } from 'lucide-react'
import { LivrosGrid, nomeLivro, ordenarLivros } from './LivrosGrid'
import { supabase } from '../lib/supabaseClient'
import { corLivro } from '../lib/coresLivros'
import { partesFeitas, totalPartes } from '../lib/progressoLicao'
import { abrirLivro } from '../lib/abrirLivro'
import { CartaoConsolidacao } from '../consolidacao/Aluno'

// Tela inicial do aluno em três versões, uma por tema:
// claro e escuro = Caderno (mesma tela, cores diferentes), kids = Trilha.
// Todas recebem os mesmos dados da AreaAluno.

function pad(n) {
  return String(n).padStart(2, '0')
}

const IDIOMA_EN = { 'Inglês': 'English', 'Espanhol': 'Spanish', 'Francês': 'French', 'Italiano': 'Italian', 'Alemão': 'German' }

function livrosParaGrid(livros) {
  return livros.map((l) => ({
    nivel: l.nivel,
    subtitulo: IDIOMA_EN[l.idioma] || l.idioma,
    bloqueado: false,
    progresso: Math.round((Math.max(0, (l.licaoAtual || 1) - 1) / 18) * 100),
    _livro: l,
  }))
}

function AvisoStreak({ streak }) {
  return (
    <div className="animar-entrada flex items-center gap-3 bg-amber-soft border border-amber/30 rounded-2xl px-4 py-3 mb-4">
      <Clock size={20} className="text-amber shrink-0" />
      <p className="text-sm text-amber flex-1">
        Sua sequência de <strong>{streak} dias</strong> termina hoje. Faça um exercício para não perder.
      </p>
    </div>
  )
}

function SeusLivros({ livros, onAbrirLivro, titulo = 'Your books' }) {
  if (livros.length === 0) return null
  return (
    <div className="animar-entrada">
      <h2 className="font-display text-lg font-semibold text-ink mb-3">{titulo}</h2>
      <LivrosGrid livros={livrosParaGrid(livros)} onSelecionar={(l) => onAbrirLivro(l._livro)} />
    </div>
  )
}

// Caderno (claro e escuro), redesenho de 2026-12-10: uma coisa para fazer
// agora. Saudação, cartão "Continuar" na cor do livro (com as partes da
// lição já feitas), o dever pendente e a estante. Histórico e Perfil ficam
// só na barra de baixo; a sequência, só no topo.
function useDeverPendente(livro) {
  const [dever, setDever] = useState(null)
  useEffect(() => {
    if (!livro) return
    let ativo = true
    ;(async () => {
      const { data: ex } = await supabase.from('exercicios')
        .select('id, titulo, tipo, prazo').eq('nivel', livro.nivel).eq('licao', livro.licaoAtual)
      const lista = (ex || []).filter((e) => e.prazo || e.tipo === 'vocabulario')
      if (!lista.length) { if (ativo) setDever(null); return }
      const { data: tent } = await supabase.from('tentativas').select('exercicio_id').in('exercicio_id', lista.map((e) => e.id))
      const feitos = new Set((tent || []).map((t) => t.exercicio_id))
      const pendentes = lista.filter((e) => !feitos.has(e.id))
        .sort((a, b) => (b.tipo === 'vocabulario') - (a.tipo === 'vocabulario'))
      if (ativo) setDever(pendentes.length ? { ...pendentes[0], total: pendentes.length } : null)
    })()
    return () => { ativo = false }
  }, [livro?.nivel, livro?.licaoAtual])
  return dever
}

function prazoCurto(prazo) {
  if (!prazo) return null
  const d = new Date(`${String(prazo).slice(0, 10)}T12:00:00`)
  return `até ${d.toLocaleDateString('pt-BR', { weekday: 'long' }).replace('-feira', '')}`
}


function CartaoContinuar({ livro, feitas, total, onContinuar }) {
  const cor = corLivro(livro.nivel)
  const PARTES_LICAO = total || 5
  const n = Math.min(feitas, PARTES_LICAO)
  return (
    <button onClick={onContinuar} style={{ background: cor.fundo, color: cor.tinta }}
      className="pressionavel relative w-full rounded-3xl overflow-hidden mb-4 text-left shadow-card animar-entrada block p-5 min-h-[232px]">
      <svg viewBox="0 0 320 232" preserveAspectRatio="xMaxYMin meet" className="absolute inset-0 w-full h-full" aria-hidden="true">
        <path d="M150 96 Q 230 30 340 14" fill="none" stroke={cor.tinta} strokeOpacity=".35" strokeWidth="2" strokeDasharray="2 7" strokeLinecap="round" />
        <path d="M150 96 Q 176 74 204 58" fill="none" stroke={cor.tinta} strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="204" cy="58" r="8" fill={cor.ponto} />
      </svg>
      <span className="relative flex flex-col justify-between min-h-[192px]">
        <span className="text-sm font-semibold opacity-90">Continuar · {nomeLivro(livro.nivel)}</span>
        <span className="flex flex-col gap-2.5">
          <span className="font-display text-[30px] leading-none font-semibold">Lesson {pad(livro.licaoAtual)}</span>
          <span className="flex gap-1" aria-hidden="true">
            {Array.from({ length: PARTES_LICAO }, (_, i) => (
              <span key={i} className="flex-1 h-1.5 rounded-full" style={{ background: cor.tinta, opacity: i < n ? 1 : 0.35 }} />
            ))}
          </span>
          <span className="flex items-center justify-between gap-3">
            <span className="text-sm">{n === 0 ? 'Comece pela primeira parte' : n >= PARTES_LICAO ? 'Lição completa' : `${n} de ${PARTES_LICAO} partes feitas`}</span>
            <span className="w-11 h-11 rounded-full flex items-center justify-center shrink-0" style={{ background: cor.tinta }}>
              <Play size={18} fill={cor.fundo} style={{ color: cor.fundo }} className="ml-0.5" />
            </span>
          </span>
        </span>
      </span>
    </button>
  )
}

function Estante({ livros, onAbrirLivro }) {
  if (!livros.length) return null
  return (
    <div className="animar-entrada">
      <h2 className="text-sm font-semibold text-ink-soft mb-2">Seus livros</h2>
      <div className="flex gap-3 overflow-x-auto pb-2 -mx-4 px-4 snap-x">
        {ordenarLivros(livros).map((l) => {
          const progresso = Math.round((Math.max(0, (l.licaoAtual || 1) - 1) / 18) * 100)
          return (
            <button key={l.nivel} onClick={(e) => { const el = e.currentTarget; abrirLivro(el, `/capas/${l.nivel.toLowerCase()}.jpg`, () => onAbrirLivro(l)) }}
              className="pressionavel snap-start shrink-0 w-[112px] text-left">
              <span className="block relative aspect-[3/4] rounded-lg overflow-hidden shadow-card" style={{ background: corLivro(l.nivel).fundo }}>
                <img src={`/capas/${l.nivel.toLowerCase()}.jpg`} alt="" className="absolute inset-0 w-full h-full object-cover" onError={(e) => { e.target.style.display = 'none' }} />
              </span>
              <span className="block h-1 rounded-full bg-line mt-2 overflow-hidden">
                <span className="block h-full rounded-full" style={{ width: `${Math.max(progresso, 3)}%`, background: corLivro(l.nivel).forte }} />
              </span>
              <span className="block text-xs text-ink-soft mt-1">{progresso}% · {nomeLivro(l.nivel)}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

export function InicioCaderno({ primeiroNome, clienteId, streak, livros, livroEmAndamento, streakEmRisco, onContinuar, onAbrirLivro, onExercicios, onDet, consolidacao, onConsolidacao }) {
  const hoje = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }).replace('-feira', '')
  const dever = useDeverPendente(livroEmAndamento)
  const feitas = livroEmAndamento ? partesFeitas(clienteId, livroEmAndamento.nivel, livroEmAndamento.licaoAtual).length : 0
  return (
    <>
      <div className="mb-4 animar-entrada">
        <p className="text-sm text-ink-soft first-letter:uppercase">{hoje}</p>
        <p className="font-display text-3xl font-semibold text-ink mt-0.5">{primeiroNome ? `Oi, ${primeiroNome}.` : 'Oi!'}</p>
      </div>

      {streakEmRisco && <AvisoStreak streak={streak} />}

      {livroEmAndamento && <CartaoContinuar livro={livroEmAndamento} feitas={feitas} total={totalPartes(clienteId, livroEmAndamento.nivel, livroEmAndamento.licaoAtual)} onContinuar={onContinuar} />}

      {dever && (
        <div className="mb-6 animar-entrada">
          <h2 className="text-sm font-semibold text-ink-soft mb-2">Para fazer</h2>
          <button onClick={onExercicios} className="pressionavel w-full bg-surface rounded-2xl shadow-card px-4 py-3.5 flex items-center gap-3 text-left">
            <span className="w-10 h-10 rounded-xl bg-amber-soft text-amber flex items-center justify-center shrink-0"><ListChecks size={20} /></span>
            <span className="flex-1 min-w-0">
              <span className="block text-[15px] font-semibold text-ink truncate">{dever.tipo === 'vocabulario' ? 'Dever de vocabulário' : dever.titulo}</span>
              <span className="block text-[13px] text-ink-soft">
                {[`Lesson ${pad(livroEmAndamento.licaoAtual)}`, dever.tipo === 'vocabulario' && '10 min', prazoCurto(dever.prazo), dever.total > 1 && `+${dever.total - 1}`].filter(Boolean).join(' · ')}
              </span>
            </span>
            <ChevronRight size={18} className="text-ink-faint shrink-0" />
          </button>
        </div>
      )}

      <CartaoConsolidacao ultima={consolidacao} onClick={onConsolidacao} />

      {onDet && <CartaoDet onClick={onDet} />}

      <Estante livros={livros} onAbrirLivro={onAbrirLivro} />
    </>
  )
}

// Simulador do Duolingo English Test (só aparece para quem o professor liberou)
export function CartaoDet({ onClick }) {
  return (
    <button onClick={onClick}
      className="pressionavel animar-entrada relative w-full rounded-3xl overflow-hidden mb-6 text-left shadow-card block bg-[#0E1733] px-5 py-5">
      <svg viewBox="0 0 200 100" className="absolute -right-4 top-2 h-[110%] opacity-35" aria-hidden="true">
        <path d="M20 95 A80 80 0 0 1 180 95" fill="none" stroke="#ffffff" strokeOpacity=".25" strokeWidth="12" strokeLinecap="round" />
        <path d="M20 95 A80 80 0 0 1 180 95" fill="none" stroke="#F3D58C" strokeWidth="12" strokeLinecap="round" strokeDasharray="170 300" />
      </svg>
      <span className="relative block text-xs font-semibold uppercase tracking-widest text-[#F3D58C]">Exam practice</span>
      <span className="relative block font-display text-2xl leading-tight font-semibold text-white mt-1">Duolingo English Test</span>
      <span className="relative block text-sm text-white/75 mt-1">Mock tests and practice for every question type</span>
      <span className="absolute right-5 bottom-5 w-11 h-11 rounded-full bg-white/95 flex items-center justify-center">
        <ArrowRight size={19} className="text-[#14213D]" />
      </span>
    </button>
  )
}

// Trilha: o bloco de 3 lições em andamento vira um caminho em zigue-zague.
export function InicioTrilha({ primeiroNome, avatarUrl, streak, xp, livros, livroEmAndamento, licoesDoLivro, onAbrirLicao, onAbrirLivro, consolidacao, onConsolidacao }) {
  const atual = livroEmAndamento
  const numeroAtual = atual?.licaoAtual || 1
  const inicioBloco = Math.floor((numeroAtual - 1) / 3) * 3
  const caminho = atual ? licoesDoLivro(atual).slice(inicioBloco, inicioBloco + 3) : []
  const desvios = ['ml-[18%]', 'ml-[52%]', 'ml-[30%]']

  return (
    <>
      <div className="rounded-3xl bg-navy text-white p-4 mb-2 animar-entrada">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-full bg-amber overflow-hidden flex items-center justify-center shrink-0">
              {avatarUrl ? <img src={avatarUrl} alt="" className="w-full h-full object-cover" /> : <Camera size={16} className="text-navy" />}
            </div>
            <p className="font-display text-xl font-extrabold">{primeiroNome ? `Hi, ${primeiroNome}!` : 'Hi!'}</p>
          </div>
          <div className="flex gap-1.5">
            <span className="flex items-center gap-1 bg-white/15 rounded-full px-2.5 py-1 font-extrabold text-sm"><Flame size={15} className="fill-amber text-amber" />{streak}</span>
            <span className="flex items-center gap-1 bg-white/15 rounded-full px-2.5 py-1 font-extrabold text-sm"><Star size={15} className="fill-amber text-amber" />{xp}</span>
          </div>
        </div>
        {atual && (
          <div className="mt-4 bg-surface text-ink rounded-2xl px-4 py-3">
            <p className="text-xs font-extrabold uppercase tracking-wider text-navy">{nomeLivro(atual.nivel)} · Unit {Math.floor(inicioBloco / 3) + 1}</p>
            <p className="text-lg font-extrabold">Lessons {pad(inicioBloco + 1)}–{pad(inicioBloco + 3)}</p>
          </div>
        )}
      </div>

      <div className="mt-4"><CartaoConsolidacao ultima={consolidacao} onClick={onConsolidacao} /></div>

      {caminho.length > 0 && (
        <div className="py-6 space-y-5 mb-4">
          {caminho.map((l, i) => (
            <div key={l.numero} className={desvios[i]}>
              <button onClick={() => !l.bloqueada && onAbrirLicao(atual, l.numero)} disabled={l.bloqueada}
                aria-label={`Lesson ${l.numero}`}
                className="pressionavel flex flex-col items-center gap-1.5 disabled:cursor-not-allowed">
                {l.atual && <span className="bg-ink text-white rounded-xl px-3 py-1 text-xs font-extrabold">START · {pad(l.numero)}</span>}
                <span className={`flex items-center justify-center rounded-full ${
                  l.atual ? 'w-20 h-[74px] bg-amber border-b-[7px] border-[#D99A12] text-ink shadow-[0_0_0_8px_var(--color-amber-soft)]'
                    : l.concluida ? 'w-[68px] h-16 bg-teal border-b-[6px] border-[#1A8752] text-white'
                    : l.bloqueada ? 'w-[68px] h-16 bg-line border-b-[6px] border-line-strong text-ink-faint'
                    : 'w-[68px] h-16 bg-surface border-2 border-line-strong border-b-[6px] text-navy'}`}>
                  {l.atual ? <Star size={30} className="fill-ink" />
                    : l.concluida ? <Check size={26} strokeWidth={3} />
                    : l.bloqueada ? <Lock size={22} />
                    : <span className="text-lg font-black">{pad(l.numero)}</span>}
                </span>
              </button>
            </div>
          ))}
        </div>
      )}

      {atual && (
        <button onClick={() => onAbrirLicao(atual, numeroAtual)}
          className="botao-3d pressionavel w-full h-14 rounded-2xl bg-teal border-b-[5px] border-[#1A8752] text-white font-black tracking-wide mb-7 flex items-center justify-center gap-2">
          <PlayCircle size={20} /> CONTINUE
        </button>
      )}

      <SeusLivros livros={livros} onAbrirLivro={onAbrirLivro} titulo="My books" />
    </>
  )
}
