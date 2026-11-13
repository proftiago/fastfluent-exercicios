import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../context/AuthContext'
import { MinhasTurmas } from './MinhasTurmas'
import { ConteudoProfessor } from './ConteudoProfessor'
import { Configuracoes } from './Configuracoes'
import { CorrecoesRecentes } from './CorrecoesRecentes'
import { DeveresTurmas } from './DeveresTurmas'
import { useAulasConversa } from './AulasConversa'
import { LogOut, ChevronLeft, BookOpenText, Users, Bell, X, Settings, Camera, ClipboardCheck, ClipboardList, ArrowRight, MessagesSquare } from 'lucide-react'
import { useTheme } from '../context/ThemeContext'
import logoBranco from '../assets/logo-branco.png'

const CHAVE_ULTIMA_VISTA = 'ff_ultima_notif_vista'

// Cartão do menu inicial: a arte vem das capas dos livros, recortada na parte da foto
function ArteLondres() {
  // Arte própria: pôr do sol sobre Londres, com o Big Ben, a roda-gigante e a Tower Bridge
  return (
    <svg viewBox="0 0 400 200" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 h-full w-full" aria-hidden="true">
      <defs>
        <linearGradient id="ceu" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#16264F" /><stop offset=".5" stopColor="#6C3F73" /><stop offset=".8" stopColor="#E0795A" /><stop offset="1" stopColor="#F3C06B" />
        </linearGradient>
      </defs>
      <rect width="400" height="200" fill="url(#ceu)" />
      <circle cx="262" cy="150" r="26" fill="#FBD58A" opacity=".85" />
      <g fill="none" stroke="#1A1B3C" strokeWidth="2" opacity=".85" transform="translate(28 -44)">
        <circle cx="330" cy="118" r="42" />
        <path d="M330 76v84M288 118h84M300 88l60 60M360 88l-60 60M330 160l-16 28M330 160l16 28" />
      </g>
      <g fill="#14163A">
        <path d="M0 200v-34h22v-14h16v14h20v-26h26v26h18v34z" opacity=".8" />
        <g transform="translate(176 0)">
          <path d="M112 200v-140l6-20 6-26 6 26 6 20v140z" />
          <rect x="114" y="46" width="20" height="20" rx="10" fill="#FBD58A" />
          <path d="M124 50v8l5 3" stroke="#14163A" strokeWidth="1.6" fill="none" />
        </g>
        <path d="M136 200v-40h22v-12h18v12h22v40zM198 200v-22h24v22z" opacity=".92" />
        <path d="M222 200v-50l5-14 5 14v8h34v-8l5-14 5 14v50h-10v-30h-34v30z" />
        <path d="M232 160h34" stroke="#14163A" strokeWidth="3" />
        <path d="M0 192h400v8H0z" />
      </g>
    </svg>
  )
}

function CartaoMenu({ imagem, arte, foco, Icone, sobre, titulo, sub, destaque, grande, indice, onClick }) {
  return (
    <button onClick={onClick} style={{ animationDelay: `${indice * 55}ms` }}
      className={`pressionavel animar-entrada group relative block overflow-hidden rounded-3xl bg-[#0E1733] text-left shadow-card ${grande ? 'col-span-2 h-52' : 'h-48'}`}>
      {/* as capas têm a foto à esquerda e um painel azul à direita: amplia a partir da esquerda para a foto ocupar o cartão */}
      {arte || (
        <img src={`/capas/${imagem}.jpg`} alt="" style={{ objectPosition: foco, transformOrigin: '0% 30%' }}
          className={`absolute inset-0 h-full w-full object-cover transition duration-500 ${grande ? 'scale-[1.7] group-hover:scale-[1.76]' : 'scale-[1.75] group-hover:scale-[1.82]'}`}
          onError={(e) => { e.target.style.display = 'none' }} />
      )}
      <span className={`absolute inset-0 bg-gradient-to-t from-[#0A1124] to-transparent ${arte ? 'via-[#0A1124]/35' : 'via-[#0A1124]/55'}`} />
      <span className="absolute left-4 top-4 flex h-10 w-10 items-center justify-center rounded-2xl bg-white/15 text-white ring-1 ring-white/25 backdrop-blur-md">
        <Icone size={20} />
      </span>
      {destaque != null && (
        <span className="absolute right-4 top-4 flex h-7 min-w-7 items-center justify-center rounded-full bg-[#F3D58C] px-2 text-sm font-bold text-[#14213D]">{destaque}</span>
      )}
      <span className={`absolute inset-x-4 bottom-4 flex items-end gap-3 ${grande ? 'justify-between' : ''}`}>
        <span className="min-w-0">
          <span className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#F3D58C]">{sobre}</span>
          <span className={`mt-0.5 block font-display font-semibold leading-tight text-white ${grande ? 'text-[25px]' : 'text-xl'}`}>{titulo}</span>
          <span className="mt-1 block truncate text-[13px] text-white/75">{sub}</span>
        </span>
        {grande && (
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/95 transition group-hover:translate-x-0.5">
            <ArrowRight size={19} className="text-[#14213D]" />
          </span>
        )}
      </span>
    </button>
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
  const [nivelInicial, setNivelInicial] = useState(null)
  const [serieInicial, setSerieInicial] = useState(null)
  const aulasConversa = useAulasConversa()
  const seriesConversa = [...new Set(aulasConversa.map((a) => a.nivel))]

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

  const titulos = { conteudo: "Teacher's Books", turmas: 'My Classes', config: 'Settings', correcoes: 'Recent Corrections', deveres: 'Homework' }
  const titulo = tela === null ? 'Home' : titulos[tela]

  return (
    // mesmo visual Caderno do aluno: o tema claro/escuro do professor usa os tokens do aluno
    <div data-tema={tema === 'escuro' ? 'escuro' : 'claro'} className="min-h-screen bg-paper">
      <header className="bg-navy relative">
        <div className="max-w-2xl mx-auto px-4 py-5 flex justify-between items-center">
          <div>
            <img src={logoBranco} alt="Fast Fluent" className="h-4 w-auto mb-1" />
            <h1 className="font-display text-xl font-semibold text-white">{titulo}</h1>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={abrirNotificacoes} className="relative text-white/70 hover:text-white transition">
              <Bell size={20} />
              {naoLidas > 0 && (
                <span className="absolute -top-1.5 -right-1.5 bg-amber text-navy-deep text-[10px] font-bold rounded-full w-4 h-4 flex items-center justify-center">
                  {naoLidas > 9 ? '9+' : naoLidas}
                </span>
              )}
            </button>
            <button onClick={signOut} className="text-white/70 hover:text-white transition"><LogOut size={18} /></button>
          </div>
        </div>

        {mostrarNotificacoes && (
          <div className="absolute right-4 top-16 w-80 max-w-[90vw] bg-surface rounded-2xl shadow-card border border-line z-20 overflow-hidden">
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
              <button onClick={() => setTela('config')} aria-label="Settings" className="w-11 h-11 rounded-full bg-navy overflow-hidden flex items-center justify-center shrink-0">
                {avatarUrl ? <img src={avatarUrl} alt="" className="w-full h-full object-cover" /> : <Camera size={16} className="text-white/70" />}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 pb-4">
              <CartaoMenu grande imagem="spark" foco="50% 18%" Icone={BookOpenText} indice={0}
                sobre="Course" titulo="Teacher's books" sub="10 books + Heartbeat (cardiology) · lessons and class plans"
                onClick={() => { setNivelInicial(null); setSerieInicial(null); setTela('conteudo') }} />
              {seriesConversa.map((serie, k) => (
                <CartaoMenu key={serie} grande arte={<ArteLondres />} Icone={MessagesSquare} indice={k + 1}
                  sobre="Conversation classes" titulo={serie}
                  sub={`${aulasConversa.filter((a) => a.nivel === serie).length} lessons · 60 min each`}
                  onClick={() => { setNivelInicial(null); setSerieInicial(serie); setTela('conteudo') }} />
              ))}
              <CartaoMenu imagem="ignition" foco="50% 20%" Icone={ClipboardList} indice={seriesConversa.length + 1}
                sobre={stats.pendentes > 0 ? 'To grade' : 'Students'} titulo="Homework"
                sub={stats.pendentes > 0 ? `${stats.pendentes} waiting` : 'Who did it'}
                destaque={stats.pendentes > 0 ? stats.pendentes : null} onClick={() => setTela('deveres')} />
              <CartaoMenu imagem="momentum" foco="50% 25%" Icone={Users} indice={seriesConversa.length + 2}
                sobre="Teaching" titulo="My classes" sub={`${stats.turmas} ${stats.turmas === 1 ? 'class' : 'classes'}`}
                onClick={() => setTela('turmas')} />
              <CartaoMenu imagem="propulsion" foco="50% 18%" Icone={ClipboardCheck} indice={seriesConversa.length + 3}
                sobre="Feedback" titulo="Graded" sub="Recent corrections" onClick={() => setTela('correcoes')} />
              <CartaoMenu imagem="synergy" foco="50% 22%" Icone={Settings} indice={seriesConversa.length + 4}
                sobre="Account" titulo="Settings" sub="Profile and theme" onClick={() => setTela('config')} />
            </div>
          </div>
        )}

        {!carregando && professorId && tela !== null && (
          <div className="animar-entrada" key={tela}>
            <button onClick={() => setTela(null)} className="flex items-center gap-1 text-sm text-ink-soft hover:text-ink mb-4 transition">
              <ChevronLeft size={16} /> Home
            </button>
            {tela === 'conteudo' && <ConteudoProfessor key={serieInicial || nivelInicial || 'estante'} nivelInicial={nivelInicial} serieInicial={serieInicial} onSair={() => setTela(null)} />}
            {tela === 'deveres' && <DeveresTurmas professorId={professorId} />}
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
