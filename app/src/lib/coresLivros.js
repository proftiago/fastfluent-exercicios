// Cor de cada livro (a mesma das capas minimalistas de 2026-12-10,
// ~/Documents/fast-fluent/capas-livros/v6-minimal). Usada no cartão
// "Continuar", no topo da lição e na barra de progresso do estudo.
const CORES = {
  Spark: { fundo: '#E4573D', tinta: '#FFFFFF', ponto: '#FFE3A3', forte: '#B8402A' },
  Ignition: { fundo: '#D9692B', tinta: '#FFFFFF', ponto: '#FFE3A3', forte: '#A9501F' },
  Cruise: { fundo: '#E9B949', tinta: '#1B1B1B', ponto: '#FFFFFF', forte: '#8A6A1F' },
  Momentum: { fundo: '#7DB46C', tinta: '#10240C', ponto: '#FFFFFF', forte: '#3F7A2F' },
  Propulsion: { fundo: '#2E8B7A', tinta: '#FFFFFF', ponto: '#FFE3A3', forte: '#226B5E' },
  Velocity: { fundo: '#2E6FA7', tinta: '#FFFFFF', ponto: '#FFE3A3', forte: '#245A88' },
  Mastery: { fundo: '#3A4A9A', tinta: '#FFFFFF', ponto: '#FFE3A3', forte: '#3A4A9A' },
  Synergy: { fundo: '#5B3F8F', tinta: '#FFFFFF', ponto: '#FFE3A3', forte: '#5B3F8F' },
  Apex: { fundo: '#24305E', tinta: '#FFFFFF', ponto: '#FFE3A3', forte: '#24305E' },
  Beyond: { fundo: '#0F1424', tinta: '#FFFFFF', ponto: '#FFE3A3', forte: '#2A3350' },
  Heartbeat: { fundo: '#B8333D', tinta: '#FFFFFF', ponto: '#FFE3A3', forte: '#9C2A33' },
}
const PADRAO = { fundo: '#14213D', tinta: '#FFFFFF', ponto: '#FFE3A3', forte: '#14213D' }

export function corLivro(nivel) {
  return CORES[nivel] || PADRAO
}
