import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../context/AuthContext'
import { MinhasTurmas } from './MinhasTurmas'
import { ConteudoProfessor } from './ConteudoProfessor'
import { Configuracoes } from './Configuracoes'
import { CorrecoesRecentes } from './CorrecoesRecentes'
import { DeveresTurmas } from './DeveresTurmas'
import { LogOut, ChevronLeft, BookOpenText, Users, Bell, X, Settings, Camera, ClipboardCheck, ClipboardList } from 'lucide-react'
import { useTheme } from '../context/ThemeContext'
import logoBranco from '../assets/logo-branco.png'
import logoNavy from '../assets/logo-navy.png'
import { CartaoMenu } from './CartaoMenu'
import { lazy, Suspense } from 'react'
import { useDetPendentes } from '../det/pendentes'
import { GraduationCap } from 'lucide-react'

const DetProfessor = lazy(() => import('../det/DetProfessor').then((m) => ({ default: m.DetProfessor })))

const CHAVE_ULTIMA_VISTA = 'ff_ultima_notif_vista'

// Arte do cartão do simulador DET: o "medidor" da nota 10–160
function ArteDet() {
  return (
    <svg viewBox="0 0 320 200" preserveAspectRatio="xMaxYMin meet" className="absolute inset-0 h-full w-full" aria-hidden="true">
      <rect x="-400" width="1000" height="200" fill="#24305E" />
      <path d="M232 70 A42 42 0 0 1 316 70" fill="none" stroke="#ffffff" strokeOpacity=".18" strokeWidth="8" strokeLinecap="round" />
      <path d="M232 70 A42 42 0 0 1 300 38" fill="none" stroke="#FFE3A3" strokeWidth="8" strokeLinecap="round" />
      <circle cx="274" cy="70" r="4" fill="#FFE3A3" />
      <path d="M274 70 L296 50" stroke="#FFE3A3" strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
}

export function AreaProfessor() {
  const { session, signOut } = useAuth()
  const { tema } = useTheme()
  const [professorId, setProfessorId] = useState(null)
  const [nome, setNome] = useState('')
  const [avatarUrl, setAvatarUrl] = useState(null)
  const [carregando, setCarregando] = useState(true)
  const [tela, setTela] = useState(null) // null | 'conteudo' | 'turmas' | 'config'
  const [stats, setStats] = useState({ turmas: 0, pendentes: 0 })
  const detPendentes = useDetPendentes(professorId)

  const [notificacoes, setNotificacoes] = useState([])
  const [naoLidas, setNaoLidas] = useState(0)
  const [mostrarNotificacoes, setMostrarNotificacoes] = useState(false)

  useEffect(() => {
    supabase.from('professor_contas').select('professor_id, avatar_url, professores(nome)').eq('auth_user_id', session.user.id).maybeSingle()
      .then(async ({ data }) => {
        setProfessorId(data?.professor_id ?? null)
        setNome(data?.professores?.nome ?? '')
        setAvatarUrl(data?.avatar_url ?? null)
        setCarregando(false)

        if (data?.professor_id) {
          const { data: turmas } = await supabase.from('turmas').select('id').eq('professor_id', data.professor_id)
          const turmaIds = (turmas || []).map((t) => t.id)
          let pendentes = 0
          if (turmaIds.length) {
            const { data: mats } = await supabase.from('matriculas').select('cliente_id').in('turma_id', turmaIds).eq('status', 'ativa')
            const clienteIds = (mats || []).map((m) => m.cliente_id)
            if (clienteIds.length) {
              const { count } = await supabase.from('tentativas').select('id', { count: 'exact', head: true }).in('cliente_id', clienteIds).eq('status', 'pendente')
              pendentes = count || 0
            }
          }
          setStats({ turmas: turmaIds.length, pendentes })
        }
      })
  }, [session])

  useEffect(() => {
    async function carregarNotificacoes() {
      const { data } = await supabase.from('notificacoes_professores').select('*').order('criado_em', { ascending: false }).limit(20)
      setNotificacoes(data || [])
      const ultimaVista = localStorage.getItem(CHAVE_ULTIMA_VISTA)
      const naoVistas = (data || []).filter((n) => !ultimaVista || new Date(n.criado_em) > new Date(ultimaVista))
      setNaoLidas(naoVistas.length)
    }
    carregarNotificacoes()
  }, [])

  function abrirNotificacoes() {
    setMostrarNotificacoes((v) => !v)
    if (notificacoes.length > 0) {
      localStorage.setItem(CHAVE_ULTIMA_VISTA, notificacoes[0].criado_em)
      setNaoLidas(0)
    }
  }

  const titulos = { det: 'DET Practice', conteudo: 'Books', turmas: 'My Classes', config: 'Settings', correcoes: 'Recent Corrections', deveres: 'Homework' }
  const titulo = tela === null ? 'Home' : titulos[tela]

  return (
    // mesmo visual Caderno do aluno: o tema claro/escuro do professor usa os tokens do aluno
    <div data-tema={tema === 'escuro' ? 'escuro' : 'claro'} className="min-h-screen bg-paper">
      <header className="bg-paper relative">
        <div className="max-w-2xl mx-auto px-4 pt-5 pb-1 flex justify-between items-center">
          <button onClick={() => setTela(null)} aria-label="Home" className="-ml-1 p-1 rounded-lg">
            <img src={tema === 'escuro' ? logoBranco : logoNavy} alt="Fast Fluent" className="h-6 w-auto" />
          </button>
          <div className="flex items-center gap-1">
            <button onClick={abrirNotificacoes} aria-label="Updates" className="relative w-11 h-11 flex items-center justify-center rounded-full text-ink-soft hover:text-ink transition">
              <Bell size={20} />
              {naoLidas > 0 && (
                <span className="absolute top-1.5 right-1.5 bg-amber text-navy-deep text-[11px] font-bold rounded-full min-w-[18px] h-[18px] px-1 flex items-center justify-center">
                  {naoLidas > 9 ? '9+' : naoLidas}
                </span>
              )}
            </button>
            <button onClick={signOut} aria-label="Sign out" className="w-11 h-11 flex items-center justify-center rounded-full text-ink-soft hover:text-ink transition"><LogOut size={19} /></button>
          </div>
        </div>

        {mostrarNotificacoes && (
          <div className="absolute right-4 top-[68px] w-80 max-w-[90vw] bg-surface rounded-2xl shadow-card border border-line z-20 overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-line">
              <p className="text-sm font-semibold text-ink">Updates</p>
              <button onClick={() => setMostrarNotificacoes(false)} className="text-ink-soft hover:text-ink"><X size={16} /></button>
            </div>
            <div className="max-h-80 overflow-y-auto">
              {notificacoes.length === 0 && (
                <p className="text-sm text-ink-soft px-4 py-6 text-center">No updates yet.</p>
              )}
              {notificacoes.map((n) => (
                <div key={n.id} className="px-4 py-3 border-b border-line last:border-b-0">
                  <p className="text-sm text-ink">{n.mensagem}</p>
                  <p className="text-[11px] text-ink-soft mt-1">{new Date(n.criado_em).toLocaleString('pt-BR')}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </header>

      <main className="max-w-2xl mx-auto px-4 py-6">
        {carregando && <p className="text-sm text-ink-soft">Carregando...</p>}

        {!carregando && !professorId && (
          <div className="border border-dashed border-line rounded-2xl px-6 py-10 text-center">
            <p className="text-sm text-ink-soft">Your account isn't linked to a teacher record. Please contact the coordination team.</p>
          </div>
        )}

        {!carregando && professorId && tela === null && (
          <div className="animar-entrada">
            <div className="flex justify-between items-start mb-5">
              <div>
                <p className="text-sm text-ink-soft">{new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
                <p className="font-display text-3xl font-semibold text-ink mt-1">Hi, {(nome || 'teacher').split(' ')[0]}.</p>
              </div>
              <button onClick={() => setTela('config')} aria-label="Settings" className="w-11 h-11 rounded-full bg-surface border border-line overflow-hidden flex items-center justify-center shrink-0">
                {avatarUrl ? <img src={avatarUrl} alt="" className="w-full h-full object-cover" /> : <Camera size={16} className="text-ink-soft" />}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 pb-4">
              <CartaoMenu grande imagem="spark" foco="50% 18%" Icone={BookOpenText} indice={0}
                sobre="Library" titulo="Books" sub="English · Conversation · Medicine"
                onClick={() => setTela('conteudo')} />
              <CartaoMenu imagem="ignition" foco="50% 20%" Icone={ClipboardList} indice={1}
                sobre={stats.pendentes > 0 ? 'To grade' : 'Students'} titulo="Homework"
                sub={stats.pendentes > 0 ? `${stats.pendentes} waiting` : 'Who did it'}
                destaque={stats.pendentes > 0 ? stats.pendentes : null} onClick={() => setTela('deveres')} />
              <CartaoMenu arte={<ArteDet />} Icone={GraduationCap} indice={2}
                sobre={detPendentes > 0 ? 'To grade' : 'Exam practice'} titulo="Duolingo Test"
                sub={detPendentes > 0 ? `${detPendentes} waiting` : 'Mock tests · access'}
                destaque={detPendentes > 0 ? detPendentes : null} onClick={() => setTela('det')} />
              <CartaoMenu imagem="momentum" foco="50% 25%" Icone={Users} indice={2}
                sobre="Teaching" titulo="My classes" sub={`${stats.turmas} ${stats.turmas === 1 ? 'class' : 'classes'}`}
                onClick={() => setTela('turmas')} />
              <CartaoMenu imagem="propulsion" foco="50% 18%" Icone={ClipboardCheck} indice={3}
                sobre="Feedback" titulo="Graded" sub="Recent corrections" onClick={() => setTela('correcoes')} />
              <CartaoMenu imagem="synergy" foco="50% 22%" Icone={Settings} indice={4}
                sobre="Account" titulo="Settings" sub="Profile and theme" onClick={() => setTela('config')} />
            </div>
          </div>
        )}

        {!carregando && professorId && tela !== null && (
          <div className="animar-entrada" key={tela}>
            <button onClick={() => setTela(null)} className="flex items-center gap-1 min-h-11 -ml-1 text-sm text-ink-soft hover:text-ink transition">
              <ChevronLeft size={18} /> Home
            </button>
            {tela === 'conteudo' ? <div className="mb-3" /> : <h1 className="font-display text-3xl font-semibold text-ink mb-5">{titulo}</h1>}
            {tela === 'conteudo' && <ConteudoProfessor onSair={() => setTela(null)} />}
            {tela === 'deveres' && <DeveresTurmas professorId={professorId} />}
            {tela === 'det' && <Suspense fallback={<p className="text-sm text-ink-soft">Loading…</p>}><DetProfessor professorId={professorId} /></Suspense>}
            {tela === 'turmas' && <MinhasTurmas professorId={professorId} />}
            {tela === 'correcoes' && <CorrecoesRecentes professorId={professorId} />}
            {tela === 'config' && (
              <Configuracoes avatarUrl={avatarUrl} onAvatarAtualizado={setAvatarUrl} tabela="professor_contas" />
            )}
          </div>
        )}
      </main>
    </div>
  )
}
