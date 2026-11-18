import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'

// Quantas tentativas do simulador DET esperam correção (cartão do menu do professor)
export function useDetPendentes(professorId) {
  const [n, setN] = useState(0)
  useEffect(() => {
    if (!professorId) return
    supabase.from('det_tentativas').select('id', { count: 'exact', head: true }).eq('status', 'aguardando')
      .then(({ count }) => setN(count || 0))
  }, [professorId])
  return n
}
