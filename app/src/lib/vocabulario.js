// Monta o "Vocabulary Homework" de uma lição a partir do material dela
// (materiais_aula: palavras de Liftoff/Stardust/Beacon + frases) e do
// glossário em português guardado no próprio exercício. Tudo é corrigido no
// aparelho do aluno; nada depende do professor criar as perguntas.

export function embaralhar(lista, rnd = Math.random) {
  const a = [...lista]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

const NAO_E_PALAVRA = /^numbers?\b/i

export function palavrasDaLicao(material, glossario = {}) {
  const vistos = new Set()
  const out = []
  ;(material?.conteudo?.blocos || []).filter((b) => b.tipo === 'vocabulario').forEach((b) => {
    ;(b.partes || []).forEach((p) => {
      ;(p.itens || []).forEach((it) => {
        const texto = (it.texto || '').trim()
        if (!texto || NAO_E_PALAVRA.test(texto) || vistos.has(texto.toLowerCase())) return
        vistos.add(texto.toLowerCase())
        out.push({ texto, significado: glossario[texto] || null, imagem: it.imagem_url || null, parte: p.nome })
      })
    })
  })
  return out
}

export function frasesDaLicao(material) {
  const out = []
  ;(material?.conteudo?.blocos || []).filter((b) => b.tipo === 'vocabulario').forEach((b) => {
    ;(b.partes || []).forEach((p) => (p.frases_repetir || []).forEach((f) => f.texto && out.push(f.texto.trim())))
  })
  return out
}

// "To need — needed" → ["need", "needed"] · "Soda / soft drink" → ["soda", "soft drink"]
function formas(texto) {
  return texto.split(/—|–|\/|,/).map((s) => s.trim().replace(/^to\s+/i, '').replace(/[.!?]$/, '')).filter(Boolean)
}

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// separa a frase em pedaços pela barra do livro ("I need money./ I needed money.")
function pedacos(frase) {
  return frase.split(/\/\s*/).map((s) => s.trim()).filter((s) => s.length > 0)
}

// Complete the sentence: tira da frase uma palavra da lição
export function montarLacunas(palavras, frases, n = 6, rnd = Math.random) {
  const usadas = new Set()
  const out = []
  for (const frase of embaralhar(frases.flatMap(pedacos), rnd)) {
    if (out.length >= n) break
    if (frase.length > 90 || frase.includes('—') || frase.split(/\s+/).length < 4) continue
    // a forma mais longa que aparece na frase (evita "I", "My" dentro de palavras)
    let achada = null
    for (const p of palavras) {
      if (usadas.has(p.texto)) continue
      for (const f of formas(p.texto)) {
        if (f.length < 2 || (f.length < 3 && !/^(i|my)$/i.test(f))) continue
        const m = frase.match(new RegExp(`(^|[^A-Za-z'])(${esc(f)})(?=[^A-Za-z']|$)`, 'i'))
        if (m && (!achada || f.length > achada.forma.length)) achada = { palavra: p, forma: m[2], pos: m.index + m[1].length }
      }
    }
    if (!achada || achada.forma.length < 3) continue
    usadas.add(achada.palavra.texto)
    // distratores de OUTRO grupo (verbo × substantivo × expressão), para só uma opção caber na frase
    const forma0 = (p) => formas(p.texto)[0]
    let pool = palavras.filter((p) => p.texto !== achada.palavra.texto && p.parte !== achada.palavra.parte)
    if (pool.length < 3) pool = palavras.filter((p) => p.texto !== achada.palavra.texto)
    const outras = [...new Set(embaralhar(pool, rnd).map(forma0))]
      .filter((f) => f.toLowerCase() !== achada.forma.toLowerCase()).slice(0, 3)
    out.push({
      antes: frase.slice(0, achada.pos),
      depois: frase.slice(achada.pos + achada.forma.length),
      resposta: achada.forma,
      opcoes: embaralhar([achada.forma, ...outras], rnd),
      palavra: achada.palavra.texto,
    })
  }
  return out
}

// Unscramble: frases curtas da lição com as palavras embaralhadas
export function montarOrdenar(frases, n = 4, rnd = Math.random) {
  const out = []
  for (const frase of embaralhar(frases.flatMap(pedacos), rnd)) {
    if (out.length >= n) break
    if (frase.includes('—') || frase.includes('(')) continue
    const tokens = frase.split(/\s+/).filter(Boolean)
    if (tokens.length < 4 || tokens.length > 8) continue
    let mistura = embaralhar(tokens, rnd)
    for (let i = 0; i < 5 && mistura.join(' ') === tokens.join(' '); i++) mistura = embaralhar(tokens, rnd)
    out.push({ frase, tokens, mistura: mistura.map((t, i) => ({ id: i, t })) })
  }
  return out
}

// Listen & choose: ouve e escolhe a palavra certa entre 4
export function montarOuvir(palavras, n = 8, rnd = Math.random) {
  return embaralhar(palavras, rnd).slice(0, n).map((p) => ({
    palavra: p,
    opcoes: embaralhar([p, ...embaralhar(palavras.filter((o) => o.texto !== p.texto), rnd).slice(0, 3)], rnd),
  }))
}

export function falar(texto, rate = 0.9) {
  const s = window.speechSynthesis
  if (!s) return
  s.cancel()
  const u = new SpeechSynthesisUtterance(texto.replace(/\//g, ','))
  u.lang = 'en-US'
  u.rate = rate
  s.speak(u)
}
