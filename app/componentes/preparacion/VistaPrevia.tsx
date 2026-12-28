import { useState } from 'react'

import { COLOR, estiloPastilla } from '@/app/componentes/ui/estilos'
import { Texto } from '@/app/componentes/ui/Texto'
import type { ControlSorteo } from '@/app/hooks/useSorteo'
import type { LetraRosco } from '@/app/lib/juego/juego'
import { BotonIcono } from './BotonIcono'
import { FormularioConsigna } from './FormularioConsigna'

// Los roscos sorteados, uno por pestaña, con la opción de cambiar consignas.
export function VistaPrevia({
  roscos,
  participantes,
  control,
}: {
  roscos: LetraRosco[][]
  participantes: string[]
  control: ControlSorteo
}) {
  const [jugador, setJugador] = useState(0)
  const { edicion, aviso, esPropia, editar, reemplazar, restaurar } = control
  const rosco = roscos[jugador]
  const editada = edicion && rosco.find((consigna) => consigna.letra === edicion.letra)

  return (
    <>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {participantes.map((nombre, indice) => (
          <button
            key={indice}
            type="button"
            onClick={() => {
              setJugador(indice)
              editar(null)
            }}
            style={{ ...estiloPastilla(indice === jugador), minHeight: 40 }}
          >
            {nombre}
          </button>
        ))}
      </div>

      {aviso && !edicion && (
        <Texto role="status" tono="exito">
          {aviso}
        </Texto>
      )}

      {edicion && editada ? (
        <FormularioConsigna
          consigna={editada}
          nombreJugador={participantes[jugador]}
          esPropia={esPropia(edicion)}
          onGuardar={(nueva, enBanco) => reemplazar(jugador, nueva, participantes, enBanco)}
          onRestaurar={() => restaurar(edicion)}
          onCancelar={() => editar(null)}
        />
      ) : (
        <>
          <Texto>Tocá ✎ para reemplazar una consigna por una propia.</Texto>
          <div
            style={{
              maxHeight: 320,
              overflowY: 'auto',
              border: `1px solid ${COLOR.linea}`,
              borderRadius: 10,
            }}
          >
            {rosco.map((consigna) => {
              const casillero = { jugador, letra: consigna.letra }
              return (
                <FilaConsigna
                  key={consigna.letra}
                  consigna={consigna}
                  esPropia={esPropia(casillero)}
                  onEditar={() => editar(casillero)}
                  onRestaurar={() => restaurar(casillero)}
                />
              )
            })}
          </div>
        </>
      )}
    </>
  )
}

function FilaConsigna({
  consigna: { letra, tipo, pista, respuesta },
  esPropia,
  onEditar,
  onRestaurar,
}: {
  consigna: LetraRosco
  esPropia: boolean
  onEditar: () => void
  onRestaurar: () => void
}) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        padding: '6px 8px 6px 12px',
        borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
        borderLeft: `4px solid ${esPropia ? COLOR.naranja : 'transparent'}`,
        background: esPropia ? 'rgba(255, 159, 10, 0.1)' : 'transparent',
        fontSize: 14,
        lineHeight: 1.35,
      }}
    >
      <span style={{ minWidth: 22, fontWeight: 800, color: '#8ab4f8' }}>{letra}</span>
      <span style={{ flex: 1, minWidth: 0 }}>
        {esPropia && (
          <span
            style={{
              marginRight: 6,
              padding: '1px 6px',
              borderRadius: 6,
              background: COLOR.naranja,
              color: COLOR.textoSobreClaro,
              fontSize: 12,
              fontWeight: 800,
            }}
          >
            PROPIA
          </span>
        )}
        <span style={{ color: COLOR.textoSuave }}>
          {tipo === 'empieza' ? 'Empieza con' : 'Contiene'}:
        </span>{' '}
        {pista}
      </span>
      <span style={{ fontWeight: 700, textAlign: 'right', overflowWrap: 'anywhere' }}>
        {respuesta}
      </span>
      {esPropia && (
        <BotonIcono
          icono="↺"
          etiqueta={`Restaurar la consigna original de la letra ${letra}`}
          onClick={onRestaurar}
        />
      )}
      <BotonIcono
        icono="✎"
        etiqueta={`Cambiar la consigna de la letra ${letra}`}
        onClick={onEditar}
      />
    </div>
  )
}
