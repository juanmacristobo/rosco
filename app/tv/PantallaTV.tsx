'use client'

import { useState } from 'react'

import { LARGO_SALA, normalizarSala } from '@/app/lib/nube/canalTV'
import { nubeConfigurada } from '@/app/lib/nube/supabase'
import { FormularioSala } from './FormularioSala'
import { Transmision } from './Transmision'

// El QR del iPhone abre /tv?sala=ABCD.
function salaDeLaDireccion(): string | null {
  const sala = normalizarSala(new URLSearchParams(window.location.search).get('sala') ?? '')
  return sala.length === LARGO_SALA ? sala : null
}

export default function PantallaTV() {
  const [sala, setSala] = useState(salaDeLaDireccion)

  if (!nubeConfigurada()) {
    return <p style={{ color: '#fff', padding: 24 }}>Esta página no está conectada a la nube.</p>
  }

  if (sala === null) {
    return (
      <FormularioSala
        onConectar={(nueva) => {
          // Así, al recargar se vuelve a la misma sala.
          window.history.replaceState(null, '', `/tv?sala=${nueva}`)
          setSala(nueva)
        }}
      />
    )
  }

  return <Transmision sala={sala} />
}
