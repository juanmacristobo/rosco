import { useState, type ReactNode } from 'react'

import { COLOR, TOQUE } from '@/app/componentes/ui/estilos'
import { Texto } from '@/app/componentes/ui/Texto'
import type { EntradaBanco } from '@/app/lib/banco/entradas'
import { ALFABETO } from '@/app/lib/config'
import { cargarConfiguracion, participantesDe } from '@/app/lib/configuracion'
import { contar } from '@/app/lib/formato'

// Las letras del rosco con cuántas opciones tiene cada una. En rojo, las que no
// alcanzan para la última partida que se preparó.
export function GrillaLetras({
  entradas,
  onElegir,
  children,
}: {
  entradas: EntradaBanco[]
  onElegir: (letra: string) => void
  // Va entre la explicación y las letras.
  children: ReactNode
}) {
  // Cada jugador necesita una opción distinta por letra para poder sortear.
  const [necesarias] = useState(() => participantesDe(cargarConfiguracion()).length)

  return (
    <>
      <Texto tamano={15}>
        Elegí una letra para ver y editar sus opciones. Las letras en rojo tienen menos de{' '}
        {contar(necesarias, 'opción', 'opciones')}, que es lo que hace falta para{' '}
        {contar(necesarias, 'jugador', 'jugadores')}.
      </Texto>

      {children}

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(48px, 1fr))',
          gap: 8,
        }}
      >
        {ALFABETO.map((letra) => {
          const cantidad = entradas.filter((entrada) => entrada.letra === letra).length
          return (
            <BotonLetra
              key={letra}
              letra={letra}
              cantidad={cantidad}
              faltan={cantidad < necesarias}
              onClick={() => onElegir(letra)}
            />
          )
        })}
      </div>
    </>
  )
}

function BotonLetra({
  letra,
  cantidad,
  faltan,
  onClick,
}: {
  letra: string
  cantidad: number
  faltan: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Letra ${letra}, ${contar(cantidad, 'opción', 'opciones')}`}
      style={{
        ...TOQUE,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 2,
        minHeight: 54,
        padding: '6px 2px',
        border: `1px solid ${faltan ? '#ff453a' : 'rgba(255, 255, 255, 0.18)'}`,
        borderRadius: 10,
        background: faltan ? 'rgba(255, 69, 58, 0.16)' : COLOR.tarjeta,
        color: faltan ? COLOR.peligro : COLOR.texto,
        fontFamily: 'inherit',
        cursor: 'pointer',
      }}
    >
      <span style={{ fontSize: 20, fontWeight: 800 }}>{letra}</span>
      <span style={{ fontSize: 12, opacity: 0.85 }}>{cantidad}</span>
    </button>
  )
}
