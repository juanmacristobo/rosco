import type { ReactNode } from 'react'

import { COLOR, ESTILO_TARJETA } from '@/app/componentes/ui/estilos'
import { Texto } from '@/app/componentes/ui/Texto'
import { categoriasDe } from '@/app/lib/banco/categorias'
import { textoTipo, type EntradaNueva } from '@/app/lib/banco/entradas'

// Una pregunta en una lista: del banco o propuesta por un amigo.
export function TarjetaEntrada({
  entrada,
  autor,
  children,
}: {
  entrada: EntradaNueva
  autor?: string
  // Los botones.
  children: ReactNode
}) {
  const categorias = categoriasDe(entrada)

  return (
    <li style={{ ...ESTILO_TARJETA, display: 'grid', gap: 4 }}>
      <Texto tono="tenue" tamano={13} style={{ fontWeight: 700, letterSpacing: 0.4 }}>
        {textoTipo(entrada.tipo, entrada.letra).toUpperCase()}
        {autor && ` · de ${autor}`}
      </Texto>
      <Texto tono="normal" tamano={16}>
        {entrada.pista}
      </Texto>
      <Texto tamano={17} style={{ color: COLOR.verde, fontWeight: 700 }}>
        {entrada.respuesta}
      </Texto>
      {categorias.length > 0 && (
        <Texto tono="tenue" tamano={13}>
          {categorias.join(' · ')}
        </Texto>
      )}
      <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>{children}</div>
    </li>
  )
}
