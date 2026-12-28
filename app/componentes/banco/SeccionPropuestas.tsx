import { useEffect, useState } from 'react'

import { Boton } from '@/app/componentes/ui/Boton'
import { DialogoConfirmacion } from '@/app/componentes/ui/DialogoConfirmacion'
import { Tarjeta } from '@/app/componentes/ui/Tarjeta'
import { Texto } from '@/app/componentes/ui/Texto'
import { bajarPropuestas, borrarPropuesta, type Propuesta } from '@/app/lib/nube/propuestas'
import { leerSesion } from '@/app/lib/nube/sesion'
import { nubeConfigurada } from '@/app/lib/nube/supabase'
import { DialogoInvitar } from './DialogoInvitar'
import { TarjetaEntrada } from './TarjetaEntrada'

// Preguntas que mandaron los amigos desde /sumar. Solo el dueño las ve.
export function SeccionPropuestas({ onRevisar }: { onRevisar: (propuesta: Propuesta) => void }) {
  // null: no se bajaron.
  const [propuestas, setPropuestas] = useState<Propuesta[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [aRechazar, setARechazar] = useState<Propuesta | null>(null)
  const [invitando, setInvitando] = useState(false)
  const esDueno = nubeConfigurada() && leerSesion() !== null

  useEffect(() => {
    if (!esDueno) return
    let cancelado = false
    void bajarPropuestas().then((resultado) => {
      if (cancelado) return
      if (resultado.ok) setPropuestas(resultado.propuestas)
      setError(resultado.ok ? null : resultado.error)
    })
    return () => {
      cancelado = true
    }
  }, [esDueno])

  if (!nubeConfigurada()) return null

  async function rechazar({ id }: Propuesta) {
    const fallo = await borrarPropuesta(id)
    if (fallo) {
      setError(`No se pudo borrar: ${fallo}`)
      return
    }
    setPropuestas((actuales) => actuales?.filter((actual) => actual.id !== id) ?? null)
  }

  const cantidad = propuestas?.length ?? 0

  return (
    <Tarjeta titulo={cantidad > 0 ? `Preguntas de amigos (${cantidad})` : 'Preguntas de amigos'}>
      <Boton onClick={() => setInvitando(true)}>Invitar a sumar preguntas</Boton>

      {!esDueno && (
        <Texto>Entrá como dueño (arriba) para ver y aprobar las preguntas que te mandan.</Texto>
      )}
      {error && <Texto tono="error">{error}</Texto>}
      {esDueno && propuestas?.length === 0 && <Texto>No hay preguntas nuevas.</Texto>}

      {cantidad > 0 && (
        <ul style={{ display: 'grid', gap: 10, margin: 0, padding: 0, listStyle: 'none' }}>
          {propuestas?.map((propuesta) => (
            <TarjetaEntrada key={propuesta.id} entrada={propuesta} autor={propuesta.autor}>
              <Boton variante="claro" onClick={() => onRevisar(propuesta)} style={{ flex: 1 }}>
                Revisar y sumar
              </Boton>
              <Boton variante="peligro" onClick={() => setARechazar(propuesta)} style={{ flex: 1 }}>
                Rechazar
              </Boton>
            </TarjetaEntrada>
          ))}
        </ul>
      )}

      {aRechazar && (
        <DialogoConfirmacion
          mensaje={`¿Rechazar "${aRechazar.respuesta}"? Se borra la propuesta.`}
          textoConfirmar="Rechazar"
          onCerrar={() => setARechazar(null)}
          onConfirmar={() => void rechazar(aRechazar)}
        />
      )}

      {invitando && <DialogoInvitar onCerrar={() => setInvitando(false)} />}
    </Tarjeta>
  )
}
