import { useState } from 'react'
import { LivrosGrid, NIVEIS, nomeLivro } from './LivrosGrid'
import { BlocosLicoes } from './BlocosLicoes'
import { LicaoCaderno } from './LicaoCaderno'
import { NavTopo } from './NavTopo'
import { AulasConversa, CartaoConversa, useAulasConversa } from './AulasConversa'

// Livro do professor no MESMO caminho do aluno: estante de livros (com a
// animação de abrir) → unidades (os mesmos quadrados do aluno) → lição no
// formato Park, na visão do professor (Class Plan, Checkpoint, Final check).
// Só o inglês está ativo, então não há mais a tela de escolher a trilha.

const LICOES = Array.from({ length: 18 }, (_, i) => ({ numero: i + 1, bloqueada: false, atual: false, concluida: false }))

function blocoDaLicao(numero) {
  const i = Math.floor((numero - 1) / 3)
  return { numero: i + 1, inicio: i * 3 + 1, fim: i * 3 + 3, trio: LICOES.slice(i * 3, i * 3 + 3) }
}

export function ConteudoProfessor({ nivelInicial = null, serieInicial = null, onSair }) {
  const [nivelSel, setNivelSel] = useState(nivelInicial)
  const [blocoSel, setBlocoSel] = useState(null)
  const [licaoSel, setLicaoSel] = useState(null)
  const [serieConversa, setSerieConversa] = useState(serieInicial)
  const aulasConversa = useAulasConversa()

  const livros = NIVEIS.map((nivel) => ({ nivel, bloqueado: false }))

  function abrirBloco(bloco) {
    setBlocoSel(blocoDaLicao(bloco.inicio))
    setLicaoSel(bloco.inicio)
  }

  function irParaHome() {
    setNivelSel(null); setBlocoSel(null); setLicaoSel(null)
  }

  function voltarUmNivel() {
    if (blocoSel) { setBlocoSel(null); setLicaoSel(null); return }
    if (nivelSel) { setNivelSel(null); return }
    onSair?.()
  }

  const titulo = blocoSel
    ? `${nomeLivro(nivelSel)} · Unit ${blocoSel.numero}`
    : nivelSel ? nomeLivro(nivelSel) : "Teacher's books"

  if (serieConversa) {
    return <AulasConversa aulas={aulasConversa} serie={serieConversa} onSair={() => (serieInicial ? onSair?.() : setSerieConversa(null))} />
  }

  return (
    <div>
      {nivelSel && <NavTopo onVoltar={voltarUmNivel} onHome={irParaHome} titulo={titulo} />}

      {!nivelSel && (
        <>
          <CartaoConversa aulas={aulasConversa} onAbrir={setSerieConversa} />
          <h2 className="font-display text-lg font-semibold text-ink mb-3">Teacher's books</h2>
          <LivrosGrid livros={livros} onSelecionar={(l) => setNivelSel(l.nivel)} />
        </>
      )}

      {nivelSel && !blocoSel && <BlocosLicoes licoes={LICOES} onSelecionarBloco={abrirBloco} />}

      {blocoSel && licaoSel && (
        <LicaoCaderno nivel={nivelSel} trio={blocoSel.trio} licao={licaoSel} onTrocarLicao={setLicaoSel} audiencia="professor" />
      )}
    </div>
  )
}
