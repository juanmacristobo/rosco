'use client'

import { useEffect, useState, type CSSProperties } from 'react'

import {
  bajarPropuestas,
  borrarPropuesta,
  leerSesion,
  nubeConfigurada,
  type Propuesta,
} from '../lib/nube'
import { DialogoConfirmacion } from './DialogoConfirmacion'
import { DialogoInvitar } from './DialogoInvitar'

const ESTILO_BOTON: CSSProperties = {
  minHeight: 44,
  padding: '0 14px',
  border: 'none',
  borderRadius: 10,
  background: 'rgba(255, 255, 255, 0.12)',
  color: '#f5f5f7',
  fontFamily: 'inherit',
  fontSize: 15,
  fontWeight: 700,
  touchAction: 'manipulation',
  WebkitTapHighlightColor: 'transparent',
  cursor: 'pointer',
}

// Preguntas que mandaron los amigos desde /sumar. Solo el dueño las ve.
// "Revisar" abre el formulario del Banco con la propuesta cargada; al guardarla
// se borra de la lista.
export function SeccionPropuestas({
  onRevisar,
  version,
}: {
  onRevisar: (propuesta: Propuesta) => void
  // Cambia cuando el Banco aprobó una propuesta, para recargar la lista.
  version: number
}) {
  const [propuestas, setPropuestas] = useState<Propuesta[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [aRechazar, setARechazar] = useState<Propuesta | null>(null)
  const [invitando, setInvitando] = useState(false)
  const dueno = nubeConfigurada() && leerSesion() !== null

  useEffect(() => {
    if (!dueno) return
    let cancelado = false
    void bajarPropuestas().then((resultado) => {
      if (cancelado) return
      if (resultado.ok) {
        setPropuestas(resultado.propuestas)
        setError(null)
      } else {
        setError(resultado.error)
      }
    })
    return () => {
      cancelado = true
    }
  }, [dueno, version])

  if (!nubeConfigurada()) return null

  async function rechazar(propuesta: Propuesta) {
    const fallo = await borrarPropuesta(propuesta.id)
    if (fallo) {
      setError(`No se pudo borrar: ${fallo}`)
      return
    }
    setPropuestas((actuales) => actuales?.filter((actual) => actual.id !== propuesta.id) ?? null)
  }

  return (
    <section
      style={{
        display: 'grid',
        gap: 10,
        padding: 14,
        border: '1px solid rgba(255, 255, 255, 0.12)',
        borderRadius: 12,
        background: '#1c1c1e',
      }}
    >
      <h2 style={{ margin: 0, fontSize: 17 }}>
        Preguntas de amigos
        {propuestas && propuestas.length > 0 ? ` (${propuestas.length})` : ''}
      </h2>

      <button type="button" onClick={() => setInvitando(true)} style={ESTILO_BOTON}>
        Invitar a sumar preguntas
      </button>

      {!dueno && (
        <p style={{ margin: 0, color: '#c7c7cc', fontSize: 14, lineHeight: 1.4 }}>
          Entrá como dueño (arriba) para ver y aprobar las preguntas que te mandan.
        </p>
      )}

      {error && <p style={{ margin: 0, color: '#ff6961', fontSize: 14 }}>{error}</p>}

      {dueno && propuestas && propuestas.length === 0 && (
        <p style={{ margin: 0, color: '#c7c7cc', fontSize: 14 }}>No hay preguntas nuevas.</p>
      )}

      {propuestas && propuestas.length > 0 && (
        <ul style={{ display: 'grid', gap: 10, margin: 0, padding: 0, listStyle: 'none' }}>
          {propuestas.map((propuesta) => (
            <li
              key={propuesta.id}
              style={{ padding: 12, borderRadius: 10, border: '1px solid rgba(255, 255, 255, 0.12)' }}
            >
              <p style={{ margin: 0, color: '#8e8e93', fontSize: 13, fontWeight: 700 }}>
                {propuesta.tipo === 'empieza' ? 'EMPIEZA CON' : 'CONTIENE LA'} {propuesta.letra}
                {propuesta.autor ? ` · de ${propuesta.autor}` : ''}
              </p>
              <p style={{ margin: '6px 0 0', fontSize: 16, lineHeight: 1.35 }}>{propuesta.pista}</p>
              <p style={{ margin: '4px 0 0', color: '#30d158', fontSize: 17, fontWeight: 700 }}>
                {propuesta.respuesta}
              </p>
              {propuesta.categorias.length > 0 && (
                <p style={{ margin: '4px 0 0', color: '#8e8e93', fontSize: 13 }}>
                  {propuesta.categorias.join(' · ')}
                </p>
              )}
              <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                <button
                  type="button"
                  onClick={() => onRevisar(propuesta)}
                  style={{ ...ESTILO_BOTON, flex: 1, background: '#f5f5f7', color: '#111' }}
                >
                  Revisar y sumar
                </button>
                <button
                  type="button"
                  onClick={() => setARechazar(propuesta)}
                  style={{ ...ESTILO_BOTON, flex: 1, color: '#ff6961' }}
                >
                  Rechazar
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {aRechazar && (
        <DialogoConfirmacion
          mensaje={`¿Rechazar "${aRechazar.respuesta}"? Se borra la propuesta.`}
          textoConfirmar="Rechazar"
          peligro
          onCancelar={() => setARechazar(null)}
          onConfirmar={() => {
            const propuesta = aRechazar
            setARechazar(null)
            void rechazar(propuesta)
          }}
        />
      )}

      {invitando && <DialogoInvitar onCerrar={() => setInvitando(false)} />}
    </section>
  )
}
