// Animação de "abrir o livro": a capa sai do cartão, cresce até ocupar a tela
// e gira pela lombada (lado esquerdo) como a capa de um livro de verdade,
// revelando por trás a tela das lições, que já foi trocada pelo app.
//
//   abrirLivro(elementoDoCartao, urlDaCapa, () => abrirATelaDoLivro())
//
// Feito com a Web Animations API e um elemento solto no <body>, fora do
// React, para não depender do que a tela de baixo faz enquanto troca.

const reduzido = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

export function abrirLivro(origem, capa, trocarTela) {
  if (!origem || reduzido() || !document.body.animate) { trocarTela(); return }

  const r = origem.getBoundingClientRect()
  const W = window.innerWidth
  const H = window.innerHeight
  const raio = getComputedStyle(origem).borderRadius || '16px'

  const palco = document.createElement('div')
  palco.setAttribute('aria-hidden', 'true')
  Object.assign(palco.style, {
    position: 'fixed', inset: '0', zIndex: '80', pointerEvents: 'none', perspective: '1800px',
  })

  // véu escuro atrás da capa enquanto ela cresce
  const veu = document.createElement('div')
  Object.assign(veu.style, { position: 'absolute', inset: '0', background: 'rgba(10,16,31,.55)', opacity: '0' })

  // a capa (frente = foto; verso = "papel" de dentro da capa)
  const esc = Math.max(H / r.height, W / r.width)
  const largura = r.width * esc, altura = r.height * esc
  const topoFim = (H - altura) / 2
  const livro = document.createElement('div')
  Object.assign(livro.style, {
    position: 'absolute', left: '0px', top: `${topoFim}px`, width: `${largura}px`, height: `${altura}px`,
    transformOrigin: '0 0', transformStyle: 'preserve-3d',
  })
  const frente = document.createElement('div')
  Object.assign(frente.style, {
    position: 'absolute', inset: '0', borderRadius: raio, overflow: 'hidden', backfaceVisibility: 'hidden',
    background: `#14213D url("${capa}") center/cover no-repeat`, boxShadow: '0 24px 60px rgba(0,0,0,.45)',
  })
  // lombada e brilho que se mexem com o giro
  const lombada = document.createElement('div')
  Object.assign(lombada.style, {
    position: 'absolute', top: '0', bottom: '0', left: '0', width: '7%',
    background: 'linear-gradient(90deg, rgba(0,0,0,.35), rgba(255,255,255,.08) 60%, transparent)',
  })
  const sombraGiro = document.createElement('div')
  Object.assign(sombraGiro.style, { position: 'absolute', inset: '0', background: 'linear-gradient(90deg, rgba(0,0,0,0), rgba(0,0,0,.55))', opacity: '0' })
  frente.append(lombada, sombraGiro)

  const verso = document.createElement('div')
  Object.assign(verso.style, {
    position: 'absolute', inset: '0', borderRadius: raio, backfaceVisibility: 'hidden', transform: 'rotateY(180deg)',
    background: 'linear-gradient(270deg, #E9E1CF, #F6F1E6 30%, #F6F1E6)', boxShadow: 'inset -18px 0 30px rgba(0,0,0,.12)',
  })
  livro.append(frente, verso)
  palco.append(veu, livro)
  document.body.append(palco)
  origem.style.visibility = 'hidden'

  const acabar = () => { palco.remove(); origem.style.visibility = '' }

  // 1) zoom: a capa cresce mantendo o formato do livro, com a lombada
  //    encostada na borda esquerda da tela e a altura da tela inteira
  const zoom = 460
  const facil = 'cubic-bezier(.2,.8,.2,1)'
  const inicio = `translate(${r.left}px, ${r.top - topoFim}px) scale(${1 / esc})`
  const fim = 'translate(0px, 0px) scale(1)'
  livro.style.transform = inicio
  veu.animate([{ opacity: 0 }, { opacity: 1 }], { duration: zoom, fill: 'forwards', easing: facil })
  const z = livro.animate([{ transform: inicio }, { transform: fim }], { duration: zoom, fill: 'forwards', easing: facil })
  const raioGrande = `${parseFloat(raio) * esc || 0}px`
  frente.animate([{ borderRadius: raioGrande }, { borderRadius: '0px' }], { duration: zoom, fill: 'forwards', easing: facil })
  verso.animate([{ borderRadius: raioGrande }, { borderRadius: '0px' }], { duration: zoom, fill: 'forwards', easing: facil })

  z.finished.then(() => {
    // 2) troca a tela por baixo (a capa cobre tudo, ninguém vê a troca)
    trocarTela()
    requestAnimationFrame(() => requestAnimationFrame(() => {
      // 3) a capa abre pela lombada e mostra as lições
      const abre = 780
      const curva = 'cubic-bezier(.55,.05,.35,1)'
      veu.animate([{ opacity: 1 }, { opacity: 0 }], { duration: abre * 0.7, fill: 'forwards', easing: 'ease-out' })
      sombraGiro.animate([{ opacity: 0 }, { opacity: 1 }], { duration: abre / 2, fill: 'forwards', easing: 'ease-in' })
      const g = livro.animate([
        { transform: `${fim} rotateY(0deg)` },
        { transform: `${fim} rotateY(-165deg)` },
      ], { duration: abre, fill: 'forwards', easing: curva })
      livro.animate([{ opacity: 1 }, { opacity: 1, offset: 0.75 }, { opacity: 0 }], { duration: abre, fill: 'forwards' })
      g.finished.then(acabar, acabar)
    }))
  }, () => { trocarTela(); acabar() })
}
