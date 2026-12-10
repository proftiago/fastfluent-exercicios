// Marca, no aparelho do aluno, quais partes da lição ele já terminou
// (Palavras, Frases… Revisão). Fica no localStorage: é só um guia de
// "onde eu parei", não vale nota. Chave por aluno + livro + lição.
const chave = (clienteId, nivel, licao) => `ff_licao_feita_${clienteId}_${nivel}_${licao}`

export function partesFeitas(clienteId, nivel, licao) {
  try { return JSON.parse(localStorage.getItem(chave(clienteId, nivel, licao)) || '[]') } catch { return [] }
}

export function marcarParteFeita(clienteId, nivel, licao, parte) {
  const atual = partesFeitas(clienteId, nivel, licao)
  if (atual.includes(parte)) return atual
  const nova = [...atual, parte]
  try { localStorage.setItem(chave(clienteId, nivel, licao), JSON.stringify(nova)) } catch { /* sem espaço: ignora */ }
  return nova
}

// quantas partes a lição tem (a tela da lição grava; o início lê)
export function guardarTotalPartes(clienteId, nivel, licao, total) {
  try { localStorage.setItem(`${chave(clienteId, nivel, licao)}_total`, String(total)) } catch { /* ignora */ }
}

export function totalPartes(clienteId, nivel, licao) {
  try { return Number(localStorage.getItem(`${chave(clienteId, nivel, licao)}_total`)) || null } catch { return null }
}
