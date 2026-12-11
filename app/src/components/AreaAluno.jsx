import { useEffect, useState, lazy, Suspense } from 'react'
import { EstadoVazio } from './EstadoVazio'
import { UserX } from 'lucide-react'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../context/AuthContext'
import { ListaExercicios } from './ListaExercicios'
import { BlocosLicoes } from './BlocosLicoes'
import { LicoesGrid } from './LicoesGrid'
import { MenuSecoesLicaoAluno } from './MenuSecoesLicaoAluno'
import { NavTopo } from './NavTopo'
import { Configuracoes } from './Configuracoes'
import { HistoricoAluno } from './HistoricoAluno'
import { Comemoracao } from './Comemoracao'
import { LogOut, BookOpenText, ListChecks, Rocket, Flame, Star, User, CalendarCheck } from 'lucide-react'
import { Carregando } from './Carregando'
import logoBranco from '../assets/logo-branco.png'
import logoNavy from '../assets/logo-navy.png'
import { useTemaAluno, temaPadraoPorFaixa } from '../context/TemaAluno'
import { InicioCaderno, InicioTrilha, CartaoDet } from './InicioAluno'
import { ordenarLivros, nomeLivro } from './LivrosGrid'
import { LicaoCaderno } from './LicaoCaderno'
import { dataLocal } from '../lib/datas'
import { Novidades, deveMostrarNovidades } from './Novidades'

import { useConsolidacoes, CartaoConsolidacao, ConsolidacoesAluno } from '../consolidacao/Aluno'
const DetAluno = lazy(() => import('../det/DetAluno').then((m) => ({ default: m.DetAluno })))

// Todas as 18 lições de um livro ficam liberadas de uma vez (o aluno pode navegar o
// livro inteiro), mas "atual"/"onde parei" precisa usar a lição REAL sendo dada
// pelo professor (turma_progresso.licao_atual), não a última liberada.
function montarLicoes(livro) {
  return Array.from({ length: 18 }, (_, i) => {
    const numero = i + 1
    const liberada = livro.licoes.includes(numero)
    const atual = liberada && numero === livro.licaoAtual
    return { numero, atual, concluida: liberada && numero < livro.licaoAtual, bloqueada: !liberada }
  })
}

// Sair fica no Perfil, com confirmação: no topo era fácil tocar sem querer
function BotaoSair({ onSair }) {
  const [confirmar, setConfirmar] = useState(false)
  return (
    <div className="mt-6 bg-surface border border-line rounded-2xl p-4">
      {!confirmar ? (
        <button onClick={() => setConfirmar(true)} className="w-full h-11 flex items-center justify-center gap-2 text-sm font-semibold text-ink-soft">
          <LogOut size={17} /> Sair da conta
        </button>
      ) : (
        <div className="flex flex-col gap-3">
          <p className="text-sm text-ink text-center">Sair agora? Para entrar de novo você vai precisar da senha.</p>
          <div className="flex gap-2">
            <button onClick={() => setConfirmar(false)} className="flex-1 h-11 rounded-full border border-line-strong text-sm font-semibold text-ink">Ficar</button>
            <button onClick={onSair} className="flex-1 h-11 rounded-full bg-navy text-white text-sm font-semibold">Sair</button>
          </div>
        </div>
      )}
    </div>
  )
}

export function AreaAluno() {
  const { session, signOut } = useAuth()
  const { tema, escolher: escolherTema, definirPadrao: definirTemaPadrao } = useTemaAluno()
  const [clienteId, setClienteId] = useState(null)
  const [consolidacoes] = useConsolidacoes(clienteId)
  const ultimaConsolidacao = consolidacoes?.length ? consolidacoes[consolidacoes.length - 1] : null
  const [nomeAluno, setNomeAluno] = useState('')
  const [avatarUrl, setAvatarUrl] = useState(null)
  const [streak, setStreak] = useState(0)
  const [streakRecorde, setStreakRecorde] = useState(0)
  const [streakEmRisco, setStreakEmRisco] = useState(false)
  const [xp, setXp] = useState(0)
  const [livros, setLivros] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [telaAtiva, setTelaAtiva] = useState('aprender')
  const [comemoracaoLivro, setComemoracaoLivro] = useState(null)
  const [temDet, setTemDet] = useState(false)
  const [verNovidades, setVerNovidades] = useState(deveMostrarNovidades)

  const [livroSel, setLivroSel] = useState(null)
  const [blocoSel, setBlocoSel] = useState(null)
  const [licaoSel, setLicaoSel] = useState(null)
  const [abaLicao, setAbaLicao] = useState('conteudo')
  const [secaoSel, setSecaoSel] = useState(null)
  const [abrirExercicios, setAbrirExercicios] = useState(false)

  useEffect(() => {
    async function carregar() {
      const { data: conta } = await supabase
        .from('aluno_contas')
        .select('cliente_id, avatar_url, streak_atual, streak_recorde, xp_total, ultima_atividade, clientes(nome)')
        .eq('auth_user_id', session.user.id)
        .maybeSingle()

      if (!conta?.cliente_id) { setCarregando(false); return }
      setClienteId(conta.cliente_id)
      supabase.from('det_acesso').select('cliente_id').eq('cliente_id', conta.cliente_id).maybeSingle()
        .then(({ data }) => setTemDet(!!data))
      setAvatarUrl(conta.avatar_url)
      setNomeAluno(conta.clientes?.nome || '')
      setStreak(conta.streak_atual || 0)
      setStreakRecorde(conta.streak_recorde || 0)
      setXp(conta.xp_total || 0)

      if (conta.streak_atual > 0 && conta.ultima_atividade) {
        const ontem = new Date()
        ontem.setDate(ontem.getDate() - 1)
        const ontemStr = dataLocal(ontem)
        setStreakEmRisco(conta.ultima_atividade === ontemStr)
      }

      const { data: mats } = await supabase
        .from('matriculas')
        .select('id, turma_id, status, turmas(nome, idioma, faixa_etaria)')
        .eq('cliente_id', conta.cliente_id)
        .eq('status', 'ativa')

      const turmaIds = (mats || []).map((m) => m.turma_id).filter(Boolean)
      definirTemaPadrao(temaPadraoPorFaixa((mats || []).map((m) => m.turmas?.faixa_etaria)))

      const { data: liberadas } = turmaIds.length
        ? await supabase.from('turma_licoes_liberadas').select('turma_id, nivel, licao').in('turma_id', turmaIds)
        : { data: [] }

      // Lição REAL que está sendo dada agora em cada turma (não confundir com
      // "liberada pra navegar", que já vem todas de uma vez)
      const { data: progresso } = turmaIds.length
        ? await supabase.from('turma_progresso').select('turma_id, licao_atual').in('turma_id', turmaIds)
        : { data: [] }
      const licaoAtualPorTurma = Object.fromEntries((progresso || []).map((p) => [p.turma_id, p.licao_atual]))

      const gruposMapa = {}
      ;(liberadas || []).forEach((l) => {
        const chave = `${l.turma_id}-${l.nivel}`
        if (!gruposMapa[chave]) {
          const mat = (mats || []).find((m) => m.turma_id === l.turma_id)
          gruposMapa[chave] = {
            nivel: l.nivel,
            turmaId: l.turma_id,
            idioma: mat?.turmas?.idioma,
            licoes: [],
            licaoAtual: licaoAtualPorTurma[l.turma_id] || 1,
          }
        }
        gruposMapa[chave].licoes.push(l.licao)
      })

      const listaLivros = ordenarLivros(Object.values(gruposMapa))
      setLivros(listaLivros)
      setCarregando(false)

      // Comemoração de livro completo — baseado na Lição 18 ter sido DADA de
      // verdade (existe aula registrada), não só "liberada pra ver" no app
      for (const livro of listaLivros) {
        if (livro.licaoAtual < 18) continue
        const { count } = await supabase
          .from('aulas')
          .select('id', { count: 'exact', head: true })
          .eq('turma_id', livro.turmaId)
          .eq('nivel', livro.nivel)
          .eq('licao', 18)
        if (count > 0) {
          const chaveFlag = `ff_livro_completo_${conta.cliente_id}_${livro.nivel}`
          if (!localStorage.getItem(chaveFlag)) {
            localStorage.setItem(chaveFlag, '1')
            setComemoracaoLivro(livro.nivel)
          }
          break
        }
      }
    }
    carregar()
  }, [session])

  const livroEmAndamento = livros.find((l) => l.licaoAtual > 0 && l.licaoAtual < 18) || livros[0]

  function abrirLicao(livro, numero, comExercicios = false) {
    setAbrirExercicios(comExercicios)
    const indiceBloco = Math.floor((numero - 1) / 3)
    const inicio = indiceBloco * 3
    const licoesDoLivro = montarLicoes(livro)
    setLivroSel(livro)
    setBlocoSel({ numero: indiceBloco + 1, inicio: inicio + 1, fim: inicio + 3, trio: licoesDoLivro.slice(inicio, inicio + 3) })
    setLicaoSel(numero)
    setAbaLicao('conteudo')
    setSecaoSel(null)
  }

  function continuarDeOndeParei() {
    if (!livroEmAndamento) return
    abrirLicao(livroEmAndamento, livroEmAndamento.licaoAtual)
  }

  // "Estudar" sempre volta para o início, mesmo de dentro de uma lição
  function irParaAprender() {
    setTelaAtiva('aprender')
    resetarNavegacao()
  }

  function irParaHistorico() {
    setTelaAtiva('historico')
    resetarNavegacao()
  }

  function irParaPerfil() {
    setTelaAtiva('perfil')
    resetarNavegacao()
  }

  function resetarNavegacao() {
    setLivroSel(null); setBlocoSel(null); setLicaoSel(null); setAbaLicao('conteudo'); setSecaoSel(null)
  }

  function irParaHome() {
    setTelaAtiva('aprender')
    resetarNavegacao()
  }

  // Caderno (claro/escuro): escolher um bloco já abre a lição atual dele, com
  // as 3 lições em abas — não existe mais a tela intermediária de lições.
  function abrirBloco(bloco) {
    setBlocoSel(bloco)
    if (tema === 'kids') return
    const alvo = bloco.trio.find((l) => l.atual && !l.bloqueada) || bloco.trio.find((l) => !l.bloqueada)
    if (alvo) { setLicaoSel(alvo.numero); setAbrirExercicios(false); setSecaoSel(null) }
  }

  function voltarUmNivel() {
    if (secaoSel) { setSecaoSel(null); return }
    if (licaoSel && tema !== 'kids') { setLicaoSel(null); setBlocoSel(null); return }
    if (licaoSel) { setLicaoSel(null); setAbaLicao('conteudo'); return }
    if (blocoSel) { setBlocoSel(null); return }
    if (livroSel) { setLivroSel(null); return }
  }

  function selecionarLicao(numero) {
    setLicaoSel(numero)
    setAbaLicao('conteudo')
    setSecaoSel(null)
  }

  const licoes = livroSel ? montarLicoes(livroSel) : []

  const primeiroNome = nomeAluno.split(' ')[0]
  const totalLicoes = livros.reduce((soma, l) => soma + l.licoes.filter((n) => n < (l.licaoAtual || 1)).length, 0)
  const naTelaInicial = !livroSel && telaAtiva === 'aprender'

  const tituloTopo = licaoSel && tema !== 'kids'
    ? `${nomeLivro(livroSel?.nivel)} · Unit ${blocoSel.numero}`
    : licaoSel
    ? `${nomeLivro(livroSel?.nivel)} · Lesson ${String(licaoSel).padStart(2, '0')}`
    : blocoSel
    ? `${nomeLivro(livroSel?.nivel)} · ${String(blocoSel.inicio).padStart(2, '0')}–${String(blocoSel.fim).padStart(2, '0')}`
    : livroSel?.nivel

  return (
    <div data-tema={tema} className={`min-h-screen bg-paper ${licaoSel && tema !== 'kids' ? 'pb-6' : 'pb-20'}`}>
      {tema === 'kids' ? (
        <header className="bg-navy">
          <div className="max-w-2xl mx-auto px-4 py-4 flex justify-between items-center gap-2">
            <button onClick={irParaHome} className="flex items-center shrink-0">
              <img src={logoBranco} alt="Fast Fluent" className="h-7 w-auto" />
            </button>
            <button onClick={signOut} aria-label="Sair" className="text-white/70 hover:text-white transition p-1.5">
              <LogOut size={18} />
            </button>
          </div>
        </header>
      ) : (
        <header className="bg-paper">
          <div className="max-w-2xl mx-auto px-4 pt-5 pb-1 flex justify-between items-center gap-2">
            <button onClick={irParaHome} aria-label="Início" className="flex items-center shrink-0 -ml-1 p-1 rounded-lg">
              <img src={tema === 'escuro' ? logoBranco : logoNavy} alt="Fast Fluent" className="h-6 w-auto" />
            </button>
            {clienteId && (
              <div className="flex items-center gap-1.5 bg-surface border border-line rounded-full px-3 py-1.5" title="Dias seguidos estudando">
                <Flame size={15} className="fill-amber text-amber" />
                <span className="text-sm font-semibold text-ink">{streak} {streak === 1 ? 'dia' : 'dias'}</span>
              </div>
            )}
          </div>
        </header>
      )}

      <main className="max-w-2xl mx-auto px-4 py-6">
        {telaAtiva === 'det' && clienteId ? (
          <Suspense fallback={<Carregando />}>
            <DetAluno clienteId={clienteId} onSair={irParaHome} />
          </Suspense>
        ) : telaAtiva === 'consolidacao' && clienteId ? (
          <ConsolidacoesAluno clienteId={clienteId} onSair={irParaHome} />
        ) : telaAtiva === 'perfil' ? (
          <div>
            <div className="grid grid-cols-3 gap-2 mb-6">
              <div className="bg-surface border border-line rounded-2xl p-3 text-center">
                <Flame size={18} className="text-amber mx-auto mb-1" />
                <p className="text-lg font-bold text-ink">{streak}</p>
                <p className="text-xs text-ink-soft">dias seguidos</p>
              </div>
              <div className="bg-surface border border-line rounded-2xl p-3 text-center">
                <Star size={18} className="text-amber mx-auto mb-1" />
                <p className="text-lg font-bold text-ink">{xp}</p>
                <p className="text-xs text-ink-soft">XP no total</p>
              </div>
              <div className="bg-surface border border-line rounded-2xl p-3 text-center">
                <Rocket size={18} className="text-teal mx-auto mb-1" />
                <p className="text-lg font-bold text-ink">{streakRecorde}</p>
                <p className="text-xs text-ink-soft">recorde</p>
              </div>
            </div>
            <Configuracoes avatarUrl={avatarUrl} onAvatarAtualizado={setAvatarUrl} temaAluno={tema} onTemaAluno={escolherTema} />
            <BotaoSair onSair={signOut} />
          </div>
        ) : telaAtiva === 'historico' ? (
          <div>
            {carregando && <Carregando />}
            {!carregando && clienteId && <HistoricoAluno clienteId={clienteId} nomeAluno={nomeAluno} />}
          </div>
        ) : (
          <>
            {carregando && <Carregando />}

            {!carregando && !clienteId && (
              <EstadoVazio icone={UserX} titulo="Account not linked" descricao="Please contact the office to link your student account." />
            )}

            {!carregando && clienteId && naTelaInicial && (
              livros.length === 0
                ? <>
                    {temDet && <CartaoDet onClick={() => setTelaAtiva('det')} />}
                    {!temDet && <EstadoVazio titulo="No lessons here yet" descricao="As soon as your class moves forward, lessons will show up here." />}
                  </>
                : (() => {
                    const props = {
                      primeiroNome, clienteId, avatarUrl, streak, xp, totalLicoes, livros, livroEmAndamento, streakEmRisco,
                      onContinuar: continuarDeOndeParei,
                      onExercicios: () => livroEmAndamento && abrirLicao(livroEmAndamento, livroEmAndamento.licaoAtual, true),
                      onHistorico: irParaHistorico,
                      onPerfil: irParaPerfil,
                      onAbrirLivro: setLivroSel,
                      onAbrirLicao: abrirLicao,
                      licoesDoLivro: montarLicoes,
                      onDet: temDet ? () => setTelaAtiva('det') : null,
                      consolidacao: ultimaConsolidacao,
                      onConsolidacao: () => setTelaAtiva('consolidacao'),
                    }
                    if (tema === 'kids') return <InicioTrilha {...props} />
                    return <InicioCaderno {...props} />
                  })()
            )}

            {livroSel && (
              <div>
                {!(licaoSel && tema !== 'kids') && <NavTopo onVoltar={voltarUmNivel} onHome={irParaHome} titulo={tituloTopo} />}

                {!blocoSel && (
                  <BlocosLicoes licoes={licoes} onSelecionarBloco={abrirBloco} />
                )}

                {blocoSel && !licaoSel && (
                  <LicoesGrid licoes={blocoSel.trio} onSelecionar={selecionarLicao} />
                )}

                {licaoSel && tema !== 'kids' && (
                  <LicaoCaderno nivel={livroSel.nivel} trio={blocoSel.trio} licao={licaoSel} clienteId={clienteId}
                    abrirExercicios={abrirExercicios} onVoltar={voltarUmNivel} unidade={blocoSel.numero}
                    onTrocarLicao={(n) => { setLicaoSel(n); setAbrirExercicios(false) }} />
                )}

                {licaoSel && tema === 'kids' && (
                  <div>
                    <div className="inline-flex bg-paper border border-line rounded-full p-1 mb-5">
                      <button
                        onClick={() => { setAbaLicao('conteudo'); setSecaoSel(null) }}
                        className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-medium transition ${
                          abaLicao === 'conteudo' ? 'bg-navy text-white shadow-sm' : 'text-ink-soft hover:text-ink'
                        }`}>
                        <BookOpenText size={15} /> Content
                      </button>
                      <button
                        onClick={() => setAbaLicao('exercicios')}
                        className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-medium transition ${
                          abaLicao === 'exercicios' ? 'bg-navy text-white shadow-sm' : 'text-ink-soft hover:text-ink'
                        }`}>
                        <ListChecks size={15} /> Exercises
                      </button>
                    </div>

                    {abaLicao === 'conteudo'
                      ? <MenuSecoesLicaoAluno nivel={livroSel.nivel} licao={licaoSel} secaoSel={secaoSel} onSelecionarSecao={setSecaoSel} />
                      : <ListaExercicios clienteId={clienteId} nivel={livroSel.nivel} licao={licaoSel} />}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </main>

      {clienteId && !(licaoSel && tema !== 'kids') && (
        <nav className="fixed bottom-0 left-0 right-0 bg-surface border-t border-line z-30 print:hidden">
          <div className="max-w-2xl mx-auto grid grid-cols-3">
            <button onClick={irParaAprender}
              className={`flex flex-col items-center gap-0.5 py-2.5 transition ${telaAtiva === 'aprender' ? 'text-amber' : 'text-ink-faint'}`}>
              <BookOpenText size={20} />
              <span className="text-xs font-medium">Estudar</span>
            </button>
            <button onClick={irParaHistorico}
              className={`flex flex-col items-center gap-0.5 py-2.5 transition ${telaAtiva === 'historico' ? 'text-amber' : 'text-ink-faint'}`}>
              <CalendarCheck size={20} />
              <span className="text-xs font-medium">Histórico</span>
            </button>
            <button onClick={irParaPerfil}
              className={`flex flex-col items-center gap-0.5 py-2.5 transition ${telaAtiva === 'perfil' ? 'text-amber' : 'text-ink-faint'}`}>
              <User size={20} />
              <span className="text-xs font-medium">Perfil</span>
            </button>
          </div>
        </nav>
      )}

      {verNovidades && clienteId && !carregando && tema !== 'kids' && !comemoracaoLivro && (
        <Novidades nome={primeiroNome} onFechar={() => setVerNovidades(false)} />
      )}

      {comemoracaoLivro && (
        <Comemoracao
          titulo={`Livro completo!`}
          descricao={`Você terminou as 18 lições do ${comemoracaoLivro}. Próxima parada: o livro seguinte.`}
          onFechar={() => setComemoracaoLivro(null)}
        />
      )}
    </div>
  )
}
