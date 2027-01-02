'use client'

import Link from 'next/link'

import { SeccionNube } from '@/app/componentes/banco/SeccionNube'
import { Boton, estiloBoton } from '@/app/componentes/ui/Boton'
import { COLOR, ESTILO_FILA } from '@/app/componentes/ui/estilos'
import { Tarjeta } from '@/app/componentes/ui/Tarjeta'
import { Texto } from '@/app/componentes/ui/Texto'
import { claveCandidata } from '@/app/lib/banco/candidatas'
import { leerSesion } from '@/app/lib/nube/sesion'
import { nubeConfigurada } from '@/app/lib/nube/supabase'
import { TarjetaCandidata } from './TarjetaCandidata'
import { useElegir } from './useElegir'

const margen = (lado: string) => `calc(env(safe-area-inset-${lado}, 0px) + 16px)`

// Ofrece preguntas nuevas de a una: las aprobadas entran al banco. Solo para el dueño.
export default function Elegir() {
  const elegir = useElegir()
  const { actual, ultima } = elegir
  const esDueno = !nubeConfigurada() || leerSesion() !== null

  function contenido() {
    if (!esDueno) {
      return (
        <>
          <Texto tamano={16}>Esta página es solo para el dueño. Entrá para elegir preguntas.</Texto>
          <SeccionNube onSincronizado={elegir.recargar} />
        </>
      )
    }
    if (elegir.cargando) return <Texto tamano={16}>Cargando preguntas…</Texto>

    return (
      <>
        {actual ? (
          <>
            <Texto tamano={15}>
              {elegir.faltan === 1 ? 'Queda 1 pregunta.' : `Quedan ${elegir.faltan} preguntas.`}
            </Texto>
            <TarjetaCandidata
              key={claveCandidata(actual)}
              candidata={actual}
              ocupado={elegir.ocupado}
              onAprobar={(pista) => elegir.aprobar(actual, pista)}
              onRechazar={() => elegir.rechazar(actual)}
            />
          </>
        ) : (
          <Tarjeta titulo="¡Listo!">
            <Texto tamano={16}>Ya decidiste todas. Las que aprobaste están en el banco.</Texto>
          </Tarjeta>
        )}
        {ultima && (
          <div style={{ ...ESTILO_FILA, alignItems: 'center' }}>
            <Texto role="status" tamano={15} style={{ flex: 1 }}>
              {ultima.candidata.respuesta}: {ultima.idEntrada ? 'agregada' : 'rechazada'}.
            </Texto>
            <Boton disabled={elegir.ocupado} onClick={() => void elegir.deshacer()}>
              Deshacer
            </Boton>
          </div>
        )}
      </>
    )
  }

  return (
    <main
      style={{
        maxWidth: 560,
        minHeight: '100dvh',
        boxSizing: 'border-box',
        margin: '0 auto',
        display: 'grid',
        gap: 14,
        alignContent: 'start',
        padding: `${margen('top')} ${margen('right')} ${margen('bottom')} ${margen('left')}`,
        color: COLOR.texto,
      }}
    >
      <header style={{ ...ESTILO_FILA, alignItems: 'center' }}>
        <h1 style={{ flex: 1, margin: 0, fontSize: 22 }}>Elegir preguntas</h1>
        <Link href="/" style={{ ...estiloBoton('oscuro'), display: 'grid', placeItems: 'center' }}>
          Volver
        </Link>
      </header>
      {contenido()}
    </main>
  )
}
