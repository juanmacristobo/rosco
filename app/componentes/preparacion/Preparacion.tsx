'use client'

import { useEffect, useState } from 'react'

import { Boton } from '@/app/componentes/ui/Boton'
import { ESTILO_CAMPO, ESTILO_ETIQUETA, estiloOpcion } from '@/app/componentes/ui/estilos'
import { Panel } from '@/app/componentes/ui/Panel'
import { SelectorCategorias } from '@/app/componentes/ui/SelectorCategorias'
import { Tarjeta } from '@/app/componentes/ui/Tarjeta'
import { Texto } from '@/app/componentes/ui/Texto'
import { useSorteo } from '@/app/hooks/useSorteo'
import { cargarBanco } from '@/app/lib/banco/almacen'
import { categoriasVigentes, listarCategorias } from '@/app/lib/banco/categorias'
import { TIEMPO_MAX_SEGUNDOS, TIEMPO_MIN_SEGUNDOS } from '@/app/lib/config'
import {
  cargarConfiguracion,
  equiposValidos,
  guardarConfiguracion,
  limitarSegundos,
  nombrePorDefecto,
  participantesDe,
  type Configuracion,
  type ModoJuego,
} from '@/app/lib/configuracion'
import { armarJugadores } from '@/app/lib/juego/armarJugadores'
import type { JugadorInicial } from '@/app/lib/juego/juego'
import { EditorEquipos } from './EditorEquipos'
import { EditorJugadores } from './EditorJugadores'
import { SeccionRoscos } from './SeccionRoscos'

const NOMBRE_MODO: Record<ModoJuego, string> = { individual: 'Individual', equipos: 'Equipos' }
const MODOS: ModoJuego[] = ['individual', 'equipos']

function sonValidos(segundos: number): boolean {
  return Number.isInteger(segundos) && limitarSegundos(segundos) === segundos
}

export function Preparacion({
  onVolver,
  onAbrirBanco,
  onConfirmar,
}: {
  onVolver: () => void
  onAbrirBanco: () => void
  onConfirmar: (jugadores: JugadorInicial[]) => void
}) {
  const [configuracion, setConfiguracion] = useState(cargarConfiguracion)
  // Lo que se está escribiendo: puede no ser un número válido todavía.
  const [segundosTexto, setSegundosTexto] = useState(String(configuracion.segundos))
  const [opcionesCategoria, setOpcionesCategoria] = useState<string[]>([])
  const control = useSorteo()

  useEffect(() => {
    void cargarBanco().then((banco) => setOpcionesCategoria(listarCategorias(banco)))
  }, [])

  const { modo, nombres, equipos } = configuracion
  const categorias = categoriasVigentes(configuracion.categorias, opcionesCategoria)
  const { sorteo } = control
  const enEquipos = modo === 'equipos'
  const participantes = participantesDe(configuracion).map(
    (nombre, indice) => nombre.trim() || nombrePorDefecto(indice)
  )
  const nombresValidos = enEquipos
    ? equiposValidos(equipos)
    : nombres.every((nombre) => nombre.trim())
  const segundosValidos = sonValidos(Number(segundosTexto))
  const puedeConfirmar = nombresValidos && segundosValidos && sorteo && !control.edicion

  function cambiar(cambio: Partial<Configuracion>) {
    setConfiguracion((actual) => ({ ...actual, ...cambio }))
  }

  // Para los cambios que dejan viejo el sorteo.
  function cambiarYDescartar(cambio: Partial<Configuracion>) {
    cambiar(cambio)
    control.descartar()
  }

  function confirmar() {
    if (!sorteo) return
    const final: Configuracion = {
      ...configuracion,
      categorias,
      nombres: nombres.map((nombre) => nombre.trim()),
      equipos: equipos.map((equipo) => ({ ...equipo, nombre: equipo.nombre.trim() })),
      segundos: Number(segundosTexto),
    }
    guardarConfiguracion(final)
    onConfirmar(armarJugadores(final, sorteo.roscos))
  }

  return (
    <Panel
      titulo="Preparar partida"
      capa={25}
      onVolver={onVolver}
      pie={
        <>
          <Boton onClick={onVolver} style={{ flex: 1 }}>
            Cancelar
          </Boton>
          <Boton
            variante="claro"
            onClick={confirmar}
            disabled={!puedeConfirmar}
            style={{ flex: 1, opacity: puedeConfirmar ? 1 : 0.5 }}
          >
            Listo
          </Boton>
        </>
      }
    >
      <Tarjeta titulo="Modo">
        <div style={{ display: 'flex', gap: 8 }}>
          {MODOS.map((opcion) => (
            <button
              key={opcion}
              type="button"
              aria-pressed={modo === opcion}
              onClick={() => {
                if (opcion !== modo) cambiarYDescartar({ modo: opcion })
              }}
              style={estiloOpcion(modo === opcion)}
            >
              {NOMBRE_MODO[opcion]}
            </button>
          ))}
        </div>
      </Tarjeta>

      {enEquipos ? (
        <Tarjeta titulo="Equipos">
          <EditorEquipos equipos={equipos} onCambiar={(nuevos) => cambiar({ equipos: nuevos })} />
        </Tarjeta>
      ) : (
        <Tarjeta titulo="Jugadores">
          <EditorJugadores
            nombres={nombres}
            onRenombrar={(nuevos) => cambiar({ nombres: nuevos })}
            onReordenar={(nuevos) => cambiarYDescartar({ nombres: nuevos })}
          />
        </Tarjeta>
      )}

      <Tarjeta>
        <div>
          <label style={ESTILO_ETIQUETA} htmlFor="segundos">
            Tiempo por {enEquipos ? 'equipo' : 'jugador'} (segundos)
          </label>
          <input
            id="segundos"
            type="number"
            inputMode="numeric"
            min={TIEMPO_MIN_SEGUNDOS}
            max={TIEMPO_MAX_SEGUNDOS}
            step={1}
            value={segundosTexto}
            onChange={(event) => setSegundosTexto(event.target.value)}
            onBlur={() => setSegundosTexto(String(limitarSegundos(Number(segundosTexto))))}
            style={{ ...ESTILO_CAMPO, maxWidth: 220 }}
          />
        </div>
        <Texto>
          Entre {TIEMPO_MIN_SEGUNDOS} y {TIEMPO_MAX_SEGUNDOS} segundos. Se usa el mismo tiempo para
          todos.
        </Texto>
        {!segundosValidos && (
          <Texto tono="error">
            Ingresá un tiempo entre {TIEMPO_MIN_SEGUNDOS} y {TIEMPO_MAX_SEGUNDOS} segundos.
          </Texto>
        )}
      </Tarjeta>

      {opcionesCategoria.length > 0 && (
        <Tarjeta titulo="Categorías">
          <Texto>
            {categorias.length === 0
              ? 'Juegan todas las palabras. Tocá una o varias para jugar solo con esas.'
              : 'Se sortea solo de estas. Si una letra no alcanza, se completa con otras.'}
          </Texto>
          <SelectorCategorias
            opciones={opcionesCategoria}
            elegidas={categorias}
            onCambiar={(elegidas) => cambiarYDescartar({ categorias: elegidas })}
          />
        </Tarjeta>
      )}

      <SeccionRoscos
        control={control}
        participantes={participantes}
        enEquipos={enEquipos}
        onSortear={() => void control.sortear(participantes.length, categorias)}
        onAbrirBanco={onAbrirBanco}
      />
    </Panel>
  )
}
