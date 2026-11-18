import { useState } from 'react'
import { BookOpenText, MessagesSquare, HeartPulse } from 'lucide-react'
import { LivrosGrid, CURSO, nomeLivro } from './LivrosGrid'
import { BlocosLicoes } from './BlocosLicoes'
import { LicaoCaderno } from './LicaoCaderno'
import { NavTopo } from './NavTopo'
import { AulasConversa, useAulasConversa } from './AulasConversa'
import { CartaoMenu, ArteLondres } from './CartaoMenu'

// Books do professor: estante com as coleções (English, as séries de conversação
// como o London Ready, e o Heartbeat de medicina). Cada uma abre o seu material
// no MESMO caminho do aluno: livros → unidades → lição na visão do professor.

const LICOES = Array.from({ length: 18 }, (_, i) => ({ numero: i + 1, bloqueada: false, atual: false, concluida: false }))
const MEDICINA = 'Heartbeat'

function blocoDaLicao(numero) {
  const i = Math.floor((numero - 1) / 3)
  return { numero: i + 1, inicio: i * 3 + 1, fim: i * 3 + 3, trio: LICOES.slice(i * 3, i * 3 + 3) }
}

export function ConteudoProfessor({ onSair }) {
  const [colecao, setColecao] = useState(null) // null | 'english' | 'medicina' | nome da série de conversa
  const [nivelSel, setNivelSel] = useState(null)
  const [blocoSel, setBlocoSel] = useState(null)
  const [licaoSel, setLicaoSel] = useState(null)
  const aulasConversa = useAulasConversa()
  const series = [...new Set(aulasConversa.map((a) => a.nivel))]

  const livros = CURSO.map((nivel) => ({ nivel, bloqueado: false }))

  function abrirColecao(c) {
    setColecao(c)
    setNivelSel(c === 'medicina' ? MEDICINA : null)
    setBlocoSel(null); setLicaoSel(null)
  }

  function abrirBloco(bloco) {
    setBlocoSel(blocoDaLicao(bloco.inicio))
    setLicaoSel(bloco.inicio)
  }

  function irParaHome() {
    setColecao(null); setNivelSel(null); setBlocoSel(null); setLicaoSel(null)
  }

  function voltarUmNivel() {
    if (blocoSel) { setBlocoSel(null); setLicaoSel(null); return }
    if (nivelSel && colecao === 'english') { setNivelSel(null); return }
    if (colecao) { irParaHome(); return }
    onSair?.()
  }

  // estante: as coleções
  if (!colecao) {
    return (
      <div className="grid grid-cols-1 gap-3 pb-4">
        <CartaoMenu grande imagem="spark" foco="50% 18%" Icone={BookOpenText} indice={0}
          sobre="General English" titulo="English" sub={`${CURSO.length} books · Spark to Beyond`}
          onClick={() => abrirColecao('english')} />
        {series.map((s, k) => {
          const lista = aulasConversa.filter((a) => a.nivel === s)
          return (
            <CartaoMenu key={s} grande arte={<ArteLondres />} Icone={MessagesSquare} indice={k + 1}
              sobre="Conversation classes" titulo={s}
              sub={`${lista.length} lessons · ${lista[0].conteudo.nivel_cefr} · 60 min each`}
              onClick={() => abrirColecao(s)} />
          )
        })}
        <CartaoMenu grande imagem="heartbeat" foco="50% 40%" Icone={HeartPulse} indice={series.length + 1}
          sobre="English for Medicine" titulo="Heartbeat" sub="English for Cardiology · B1+ · 18 lessons"
          onClick={() => abrirColecao('medicina')} />
      </div>
    )
  }

  if (colecao !== 'english' && colecao !== 'medicina') {
    return <AulasConversa aulas={aulasConversa} serie={colecao} onSair={irParaHome} />
  }

  const titulo = blocoSel
    ? `${nomeLivro(nivelSel)} · Unit ${blocoSel.numero}`
    : nivelSel ? nomeLivro(nivelSel) : 'English'

  return (
    <div>
      <NavTopo onVoltar={voltarUmNivel} onHome={irParaHome} titulo={titulo} />

      {!nivelSel && <LivrosGrid livros={livros} onSelecionar={(l) => setNivelSel(l.nivel)} />}

      {nivelSel && !blocoSel && <BlocosLicoes licoes={LICOES} onSelecionarBloco={abrirBloco} />}

      {blocoSel && licaoSel && (
        <LicaoCaderno nivel={nivelSel} trio={blocoSel.trio} licao={licaoSel} onTrocarLicao={setLicaoSel} audiencia="professor" />
      )}
    </div>
  )
}
