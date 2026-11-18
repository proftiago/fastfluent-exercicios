import { ArrowRight } from 'lucide-react'

// Cartão do menu inicial: a arte vem das capas dos livros, recortada na parte da foto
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

export function CartaoMenu({ imagem, arte, foco, Icone, sobre, titulo, sub, destaque, grande, indice, onClick }) {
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

