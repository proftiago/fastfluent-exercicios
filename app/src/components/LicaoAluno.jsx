import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import { corLivro } from '../lib/coresLivros'
import { partesFeitas, marcarParteFeita, guardarTotalPartes } from '../lib/progressoLicao'
import { montarLicao, textoAluno, TIPO_PARTE, TelaTexto } from './LicaoCaderno'
import { EstudoPlayer } from './EstudoPlayer'
import { ListaExercicios } from './ListaExercicios'
import { Carregando } from './Carregando'
import { nomeLivro } from './LivrosGrid'
import { ChevronLeft, ChevronRight, Check, X, Lock } from 'lucide-react'

// Lição do aluno (redesenho de 2026-12-10): um roteiro curto com o que já
// foi feito marcado, e cada parte estudada uma frase por vez. Os nomes da
// marca (Liftoff, Stardust, Beacon) ficam pequenos; o aluno lê o que tem
// dentro (Ações, Palavras, Expressões).

const NOME_PT = {
  Actions: 'Ações', Words: 'Palavras', Expressions: 'Expressões',
  'Business words': 'Palavras de negócios', Dialogue: 'Diálogo',
}

const pad = (n) => String(n).padStart(2, '0')

function nomeParte(c) {
  const tipo = TIPO_PARTE[c.titulo]
  return { titulo: (tipo && NOME_PT[tipo]) || c.titulo, marca: tipo ? c.titulo : null }
}

function abasDaParte(parte) {
  const itens = parte.itens || []
  const frases = parte.frases_repetir || []
  const perguntas = parte.perguntas_pratica || []
  const comImagem = itens.filter((i) => i.imagem_url)
  return [
    itens.length && { id: 'palavras', rotulo: 'Vocabulário', instrucao: 'Ouça e repita a palavra', itens: itens.map((i) => ({ texto: i.texto, imagem: i.imagem_url })) },
    (frases.length || comImagem.length) && { id: 'frases', rotulo: 'Frases', instrucao: 'Ouça e repita a frase', itens: frases.length ? frases.map((f) => ({ texto: f.texto })) : comImagem.map((i) => ({ texto: i.texto, imagem: i.imagem_url })) },
    perguntas.length && { id: 'perguntas', rotulo: 'Perguntas', instrucao: 'Responda em voz alta, com frase completa', itens: perguntas.map((p) => ({ texto: textoAluno(p.texto) })) },
  ].filter(Boolean)
}

function resumo(c) {
  if (!c.parte) return 'Leitura'
  const p = c.parte
  const n = (p.itens || []).length, f = (p.frases_repetir || []).length, q = (p.perguntas_pratica || []).length
  return [n && `${n} palavras`, f && `${f} frases`, q && `${q} perguntas`].filter(Boolean).join(' · ')
}

export function LicaoAluno({ nivel, trio, licao, onTrocarLicao, clienteId, abrirExercicios, onVoltar, unidade }) {
  const cor = corLivro(nivel)
  const [material, setMaterial] = useState(null)
  const [carregando, setCarregando] = useState(true)
  const [tela, setTela] = useState(null) // null = roteiro
  const [feitas, setFeitas] = useState(() => partesFeitas(clienteId, nivel, licao))

  useEffect(() => {
    let ativo = true
    setCarregando(true)
    setFeitas(partesFeitas(clienteId, nivel, licao))
    supabase.from('materiais_aula').select('titulo, conteudo').eq('nivel', nivel).eq('licao', licao).maybeSingle()
      .then(({ data }) => {
        if (!ativo) return
        setMaterial(data)
        setTela(abrirExercicios ? { tipo: 'dever' } : null)
        setCarregando(false)
      })
    return () => { ativo = false }
  }, [nivel, licao, abrirExercicios, clienteId])

  const { conteudo, wrapup } = useMemo(() => montarLicao(material, false), [material])

  const passos = useMemo(() => [
    ...conteudo.map((c, i) => ({ id: `parte:${c.titulo}`, tipo: 'parte', indice: i, ...nomeParte(c), sub: resumo(c) })),
    ...(wrapup.length ? [{ id: 'revisao', tipo: 'revisao', titulo: 'Revisão', sub: `${wrapup.length} perguntas da lição toda` }] : []),
    { id: 'dever', tipo: 'dever', titulo: 'Dever de casa', sub: 'Exercícios para fazer em casa' },
  ], [conteudo, wrapup])

  useEffect(() => {
    if (!carregando && material) guardarTotalPartes(clienteId, nivel, licao, passos.length)
  }, [carregando, material, passos.length, clienteId, nivel, licao])

  function abrir(t) {
    window.speechSynthesis?.cancel()
    setTela(t)
    window.scrollTo({ top: 0 })
  }

  function concluir(passo) {
    setFeitas(marcarParteFeita(clienteId, nivel, licao, passo.id))
    const prox = passos[passos.indexOf(passo) + 1]
    abrir({ tipo: 'fim', passo, proximo: prox })
  }

  const proximoAFazer = passos.find((p) => !feitas.includes(p.id))
  const passoDaTela = tela && tela.tipo !== 'fim' ? passos.find((p) => p.tipo === tela.tipo && (p.indice ?? -1) === (tela.indice ?? -1)) : null

  if (carregando) return <Carregando />

  // ---------- roteiro da lição ----------
  if (!tela) {
    const tempo = Math.max(10, passos.length * 5)
    return (
      <div className="animar-entrada -mx-4 -mt-6">
        <div className="px-4 pt-4 pb-5" style={{ background: cor.fundo, color: cor.tinta }}>
          <div className="flex items-center justify-between">
            <button onClick={onVoltar} className="flex items-center gap-1 h-11 -ml-2 pl-1 pr-3 text-[15px] font-medium">
              <ChevronLeft size={20} /> {nomeLivro(nivel)}
            </button>
            {unidade && <span className="text-sm opacity-90">Unidade {unidade}</span>}
          </div>
          <h1 className="font-display text-[34px] leading-none font-semibold mt-2">Lesson {pad(licao)}</h1>
          {trio?.length > 1 && (
            <div className="flex gap-2 mt-4" role="tablist" aria-label="Lições desta unidade">
              {trio.map((l) => {
                const sel = l.numero === licao
                return (
                  <button key={l.numero} role="tab" aria-selected={sel} disabled={l.bloqueada} onClick={() => onTrocarLicao(l.numero)}
                    className="h-9 px-3.5 rounded-full text-sm font-semibold flex items-center gap-1 disabled:opacity-50"
                    style={sel ? { background: cor.tinta, color: cor.fundo } : { boxShadow: `inset 0 0 0 1.5px ${cor.tinta}`, opacity: l.bloqueada ? 0.5 : 0.9 }}>
                    {l.bloqueada && <Lock size={12} />}{pad(l.numero)}
                    {l.atual && !sel && <span className="w-1.5 h-1.5 rounded-full" style={{ background: cor.ponto }} aria-label="lição atual" />}
                  </button>
                )
              })}
            </div>
          )}
        </div>

        <div className="px-4 pt-5">
          {!material ? <p className="text-sm text-ink-soft">Esta lição ainda não tem material publicado.</p> : (
            <>
              <p className="text-sm font-semibold text-ink-soft mb-2.5">Seu roteiro · uns {tempo} min</p>
              <ol className="space-y-2.5">
                {passos.map((p, i) => {
                  const feito = feitas.includes(p.id)
                  const agora = p === proximoAFazer
                  return (
                    <li key={p.id}>
                      <button onClick={() => abrir(p.tipo === 'parte' ? { tipo: 'parte', indice: p.indice } : { tipo: p.tipo })}
                        className="pressionavel w-full bg-surface rounded-2xl shadow-card px-4 py-3.5 flex items-center gap-3 text-left"
                        style={agora ? { boxShadow: `0 0 0 2px ${cor.fundo}` } : undefined}>
                        <span className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-[13px] font-bold ${feito ? 'bg-teal text-white' : 'border-2 text-ink-soft'}`}
                          style={!feito ? { borderColor: agora ? cor.fundo : 'var(--color-line-strong)', color: agora ? cor.forte : undefined } : undefined}>
                          {feito ? <Check size={16} strokeWidth={3} /> : i + 1}
                        </span>
                        <span className="flex-1 min-w-0">
                          <span className="flex items-baseline gap-2">
                            <span className="text-[15px] font-semibold text-ink">{p.titulo}</span>
                            {p.marca && <span className="text-xs text-ink-soft">{p.marca}</span>}
                          </span>
                          <span className="block text-[13px] text-ink-soft truncate">{feito ? `${p.sub} · feito` : p.sub}</span>
                        </span>
                        <ChevronRight size={18} className="text-ink-faint shrink-0" />
                      </button>
                    </li>
                  )
                })}
              </ol>
              <button onClick={() => { const p = proximoAFazer || passos[0]; abrir(p.tipo === 'parte' ? { tipo: 'parte', indice: p.indice } : { tipo: p.tipo }) }}
                className="pressionavel mt-6 w-full h-[52px] rounded-full bg-navy text-white text-[15px] font-semibold">
                {!proximoAFazer ? 'Revisar do começo' : feitas.length ? `Continuar: ${proximoAFazer.titulo}` : 'Começar a lição'}
              </button>
            </>
          )}
        </div>
      </div>
    )
  }

  // ---------- fim de uma parte ----------
  if (tela.tipo === 'fim') {
    const { passo, proximo } = tela
    return (
      <div className="animar-entrada min-h-[70dvh] flex flex-col items-center justify-center text-center px-2">
        <span className="w-20 h-20 rounded-full flex items-center justify-center mb-5" style={{ background: cor.fundo, color: cor.tinta }}>
          <Check size={40} strokeWidth={3} />
        </span>
        <p className="font-display text-3xl font-semibold text-ink">{passo.titulo}: feito!</p>
        <p className="text-[15px] text-ink-soft mt-2">{feitas.length} de {passos.length} partes da Lesson {pad(licao)}</p>
        <div className="w-full mt-8 flex flex-col gap-3">
          {proximo && (
            <button onClick={() => abrir(proximo.tipo === 'parte' ? { tipo: 'parte', indice: proximo.indice } : { tipo: proximo.tipo })}
              className="pressionavel w-full h-[52px] rounded-full bg-navy text-white text-[15px] font-semibold">
              Próxima: {proximo.titulo}
            </button>
          )}
          <button onClick={() => abrir(null)} className="w-full h-[52px] rounded-full border-2 border-line-strong text-ink text-[15px] font-semibold">
            Ver o roteiro
          </button>
        </div>
      </div>
    )
  }

  // ---------- uma parte (modo foco) ----------
  return (
    <div className="animar-entrada" key={`${tela.tipo}-${tela.indice ?? ''}`}>
      <div className="flex items-center gap-2 mb-4">
        <button onClick={() => abrir(null)} aria-label="Fechar e voltar ao roteiro"
          className="w-11 h-11 -ml-2 rounded-full flex items-center justify-center text-ink"><X size={22} /></button>
        <div className="flex-1 min-w-0">
          <p className="font-display text-xl font-semibold text-ink leading-tight truncate">{passoDaTela?.titulo}</p>
          <p className="text-[13px] text-ink-soft">Lesson {pad(licao)}{passoDaTela?.marca ? ` · ${passoDaTela.marca}` : ''}</p>
        </div>
      </div>

      {tela.tipo === 'parte' && conteudo[tela.indice]?.parte && (
        <ParteFoco parte={conteudo[tela.indice].parte} cor={cor} onFim={() => concluir(passoDaTela)} />
      )}
      {tela.tipo === 'parte' && conteudo[tela.indice]?.bloco && (
        <>
          <TelaTexto bloco={conteudo[tela.indice].bloco} />
          <button onClick={() => concluir(passoDaTela)} className="pressionavel mt-6 w-full h-[52px] rounded-full bg-navy text-white text-[15px] font-semibold">Li, concluir</button>
        </>
      )}
      {tela.tipo === 'revisao' && (
        <EstudoPlayer itens={wrapup.map((t) => ({ texto: textoAluno(t) }))} cor={cor.forte}
          rotulo="Responda em voz alta para revisar a lição" textoFim="Concluir revisão" onFim={() => concluir(passoDaTela)} />
      )}
      {tela.tipo === 'dever' && (
        <ListaExercicios clienteId={clienteId} nivel={nivel} licao={licao} dentroDaLicao
          onTudoFeito={() => setFeitas(marcarParteFeita(clienteId, nivel, licao, 'dever'))} />
      )}
    </div>
  )
}

function ParteFoco({ parte, cor, onFim }) {
  const abas = useMemo(() => abasDaParte(parte), [parte])
  const [aba, setAba] = useState(0)
  if (!abas.length) return <p className="text-sm text-ink-soft">Esta parte ainda está vazia.</p>
  const atual = abas[Math.min(aba, abas.length - 1)]
  const ultima = aba >= abas.length - 1
  return (
    <div>
      {abas.length > 1 && (
        <div role="tablist" className="grid gap-1 bg-surface rounded-2xl shadow-card p-1 mb-5"
          style={{ gridTemplateColumns: `repeat(${abas.length}, minmax(0, 1fr))` }}>
          {abas.map((a, i) => (
            <button key={a.id} role="tab" aria-selected={i === aba} onClick={() => { window.speechSynthesis?.cancel(); setAba(i) }}
              className={`h-10 rounded-xl text-sm transition ${i === aba ? 'bg-navy text-white font-semibold' : 'text-ink-soft'}`}>
              {a.rotulo}
            </button>
          ))}
        </div>
      )}
      <EstudoPlayer key={atual.id} itens={atual.itens} cor={cor.forte} rotulo={atual.instrucao}
        textoFim={ultima ? 'Concluir parte' : `Ir para ${abas[aba + 1].rotulo}`}
        onFim={() => { if (ultima) onFim(); else { setAba(aba + 1); window.scrollTo({ top: 0 }) } }} />
    </div>
  )
}
