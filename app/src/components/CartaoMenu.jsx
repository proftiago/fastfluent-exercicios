import { ArrowRight } from 'lucide-react'
import { corLivro } from '../lib/coresLivros'

export function ArteLondres() {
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

// Ornamento das capas minimalistas: o arco de voo (ou o ECG do Heartbeat)
function Ornamento({ cor, ecg }) {
  if (ecg) {
    return (
      <svg viewBox="0 0 320 200" preserveAspectRatio="xMaxYMin meet" className="absolute inset-0 h-full w-full" aria-hidden="true">
        <path d="M120 70 H210 L222 40 L236 104 L250 22 L262 70 H340" fill="none" stroke={cor.tinta} strokeOpacity=".55" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
        <circle cx="262" cy="70" r="6" fill={cor.ponto} />
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 320 200" preserveAspectRatio="xMaxYMin meet" className="absolute inset-0 h-full w-full" aria-hidden="true">
      <path d="M150 96 Q 230 30 340 14" fill="none" stroke={cor.tinta} strokeOpacity=".35" strokeWidth="2" strokeDasharray="2 7" strokeLinecap="round" />
      <path d="M150 96 Q 176 74 204 58" fill="none" stroke={cor.tinta} strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="204" cy="58" r="7" fill={cor.ponto} />
    </svg>
  )
}

// Cartão do menu do professor, no mesmo visual das capas: cor chapada do livro + arco.
// `imagem` = nome do livro em minúsculas (dá a cor); `arte` = ilustração própria (Londres, DET).
export function CartaoMenu({ imagem, arte, Icone, sobre, titulo, sub, destaque, grande, indice, onClick }) {
  const nomeLivro = imagem ? imagem[0].toUpperCase() + imagem.slice(1) : null
  const cor = corLivro(nomeLivro)
  const claro = cor.tinta !== '#FFFFFF'
  return (
    <button onClick={onClick} style={{ animationDelay: `${indice * 55}ms`, background: cor.fundo, color: cor.tinta }}
      className={`pressionavel animar-entrada group relative block overflow-hidden rounded-3xl text-left ${grande ? 'col-span-2 h-44' : 'h-40'}`}>
      {arte ? (
        <>
          {arte}
          <span className="absolute inset-0 bg-gradient-to-t from-[#0A1124]/80 via-[#0A1124]/20 to-transparent" />
        </>
      ) : (
        <Ornamento cor={cor} ecg={imagem === 'heartbeat'} />
      )}
      <span className={`absolute left-4 top-4 flex h-10 w-10 items-center justify-center rounded-full ${claro ? 'bg-black/10' : 'bg-white/15'}`}>
        <Icone size={19} />
      </span>
      {destaque != null && (
        <span className="absolute right-4 top-4 flex h-7 min-w-7 items-center justify-center rounded-full bg-white px-2 text-sm font-bold text-[#14213D]">{destaque}</span>
      )}
      <span className={`absolute inset-x-4 bottom-4 flex items-end gap-3 ${grande ? 'justify-between' : ''}`}>
        <span className="min-w-0">
          <span className={`block text-[13px] font-medium ${claro ? 'opacity-75' : 'opacity-80'}`}>{sobre}</span>
          <span className={`block font-display font-semibold leading-tight ${grande ? 'text-[26px]' : 'text-xl'}`}>{titulo}</span>
          <span className={`mt-0.5 block truncate text-[13px] ${claro ? 'opacity-75' : 'opacity-80'}`}>{sub}</span>
        </span>
        {grande && (
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white transition group-hover:translate-x-0.5">
            <ArrowRight size={19} className="text-[#14213D]" />
          </span>
        )}
      </span>
    </button>
  )
}
