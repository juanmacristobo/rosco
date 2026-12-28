'use client'

import { useState } from 'react'

import { COLOR } from '@/app/componentes/ui/estilos'
import { LARGO_SALA, normalizarSala } from '@/app/lib/nube/canalTV'
import { ESTILO_BOTON_TV } from './estilos'

export function FormularioSala({ onConectar }: { onConectar: (sala: string) => void }) {
  const [texto, setTexto] = useState('')

  return (
    <main
      style={{
        minHeight: '100dvh',
        display: 'grid',
        placeItems: 'center',
        padding: 24,
        color: COLOR.texto,
        textAlign: 'center',
      }}
    >
      <form
        onSubmit={(event) => {
          event.preventDefault()
          if (texto.length === LARGO_SALA) onConectar(texto)
        }}
        style={{ display: 'grid', gap: 16, justifyItems: 'center' }}
      >
        <h1 style={{ margin: 0, fontSize: 34 }}>Rosco en la tele</h1>
        <p
          style={{
            margin: 0,
            color: COLOR.textoSuave,
            fontSize: 18,
            maxWidth: 460,
            lineHeight: 1.4,
          }}
        >
          En el iPhone tocá el botón de la tele y poné acá el código de {LARGO_SALA} letras.
        </p>
        <input
          value={texto}
          onChange={(event) => setTexto(normalizarSala(event.target.value))}
          placeholder="ABCD"
          autoFocus
          autoCapitalize="characters"
          autoComplete="off"
          aria-label="Código de la sala"
          style={{
            width: 260,
            minHeight: 72,
            textAlign: 'center',
            fontSize: 44,
            fontWeight: 800,
            letterSpacing: 10,
            borderRadius: 12,
            border: '1px solid rgba(255, 255, 255, 0.3)',
            background: COLOR.tarjeta,
            color: '#fff',
          }}
        />
        <button type="submit" disabled={texto.length !== LARGO_SALA} style={ESTILO_BOTON_TV}>
          Conectar
        </button>
      </form>
    </main>
  )
}
