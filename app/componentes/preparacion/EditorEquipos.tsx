import { useState, type CSSProperties } from 'react'

import { Boton } from '@/app/componentes/ui/Boton'
import { COLOR, ESTILO_CAMPO_EN_TARJETA } from '@/app/componentes/ui/estilos'
import { Texto } from '@/app/componentes/ui/Texto'
import { MAX_INTEGRANTES, MAX_LARGO_NOMBRE_EQUIPO, type Equipo } from '@/app/lib/configuracion'
import { mezclar } from '@/app/lib/juego/sorteo'

const COLORES = ['#0a84ff', '#ff375f']

const ESTILO_BOTON: CSSProperties = { minHeight: 44, padding: '0 14px', fontSize: 15 }
const ESTILO_BOTON_INTEGRANTE: CSSProperties = {
  ...ESTILO_BOTON,
  minHeight: 36,
  background: 'transparent',
}

// Dos equipos con nombre e integrantes. Tocar un integrante lo pasa al otro
// equipo; la cruz lo saca.
export function EditorEquipos({
  equipos,
  onCambiar,
}: {
  equipos: Equipo[]
  onCambiar: (equipos: Equipo[]) => void
}) {
  function actualizar(indice: number, cambio: Partial<Equipo>) {
    onCambiar(
      equipos.map((equipo, posicion) => (posicion === indice ? { ...equipo, ...cambio } : equipo))
    )
  }

  // El otro equipo es el único distinto de `indice`: siempre son dos.
  function pasarAlOtro(indice: number, integrante: number) {
    const nombre = equipos[indice].integrantes[integrante]
    if (equipos[1 - indice].integrantes.length >= MAX_INTEGRANTES) return
    onCambiar(
      equipos.map((equipo, posicion) => ({
        ...equipo,
        integrantes:
          posicion === indice
            ? equipo.integrantes.filter((_, i) => i !== integrante)
            : [...equipo.integrantes, nombre],
      }))
    )
  }

  // Mezcla a todos y los reparte alternando, así quedan parejos.
  function armarAlAzar() {
    const todos = mezclar(equipos.flatMap((equipo) => equipo.integrantes))
    onCambiar(
      equipos.map((equipo, indice) => ({
        ...equipo,
        integrantes: todos.filter((_, posicion) => posicion % 2 === indice),
      }))
    )
  }

  const total = equipos.flatMap((equipo) => equipo.integrantes).length

  return (
    <>
      <Texto>
        Cada equipo juega un rosco y responde un integrante por letra, rotando. Tocá un nombre para
        pasarlo al otro equipo. Podés agregar varios separados por coma.
      </Texto>

      {equipos.map((equipo, indice) => (
        <div
          key={indice}
          style={{
            display: 'grid',
            gap: 8,
            padding: 12,
            borderRadius: 10,
            border: `2px solid ${COLORES[indice]}`,
          }}
        >
          <input
            type="text"
            value={equipo.nombre}
            onChange={(event) => actualizar(indice, { nombre: event.target.value })}
            placeholder={`Nombre del equipo ${indice + 1}`}
            maxLength={MAX_LARGO_NOMBRE_EQUIPO}
            aria-label={`Nombre del equipo ${indice + 1}`}
            style={{ ...ESTILO_CAMPO_EN_TARJETA, fontWeight: 700 }}
          />

          {equipo.integrantes.length === 0 ? (
            <Texto tono="error">Agregá al menos un integrante.</Texto>
          ) : (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {equipo.integrantes.map((integrante, posicion) => (
                <Integrante
                  key={`${integrante}-${posicion}`}
                  nombre={integrante}
                  onPasar={() => pasarAlOtro(indice, posicion)}
                  onSacar={() =>
                    actualizar(indice, {
                      integrantes: equipo.integrantes.filter((_, i) => i !== posicion),
                    })
                  }
                />
              ))}
            </div>
          )}

          {equipo.integrantes.length < MAX_INTEGRANTES && (
            <AgregarIntegrantes
              equipo={equipo.nombre}
              onAgregar={(nuevos) =>
                actualizar(indice, {
                  integrantes: [...equipo.integrantes, ...nuevos].slice(0, MAX_INTEGRANTES),
                })
              }
            />
          )}
        </div>
      ))}

      <Boton onClick={armarAlAzar} disabled={total < 2} style={ESTILO_BOTON}>
        Armar equipos al azar
      </Boton>
    </>
  )
}

function Integrante({
  nombre,
  onPasar,
  onSacar,
}: {
  nombre: string
  onPasar: () => void
  onSacar: () => void
}) {
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        borderRadius: 999,
        background: COLOR.relleno,
      }}
    >
      <Boton
        aria-label={`Pasar a ${nombre} al otro equipo`}
        onClick={onPasar}
        style={{ ...ESTILO_BOTON_INTEGRANTE, fontWeight: 600 }}
      >
        {nombre}
      </Boton>
      <Boton
        variante="peligro"
        aria-label={`Sacar a ${nombre}`}
        onClick={onSacar}
        style={{ ...ESTILO_BOTON_INTEGRANTE, padding: '0 10px' }}
      >
        ×
      </Boton>
    </span>
  )
}

function AgregarIntegrantes({
  equipo,
  onAgregar,
}: {
  equipo: string
  onAgregar: (nombres: string[]) => void
}) {
  const [texto, setTexto] = useState('')

  function agregar() {
    const nombres = texto
      .split(',')
      .map((nombre) => nombre.trim())
      .filter(Boolean)
    if (nombres.length === 0) return
    onAgregar(nombres)
    setTexto('')
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        agregar()
      }}
      style={{ display: 'flex', gap: 6 }}
    >
      <input
        type="text"
        value={texto}
        onChange={(event) => setTexto(event.target.value)}
        placeholder="Agregar integrante"
        aria-label={`Agregar integrante a ${equipo}`}
        style={ESTILO_CAMPO_EN_TARJETA}
      />
      <Boton type="submit" style={ESTILO_BOTON}>
        Agregar
      </Boton>
    </form>
  )
}
