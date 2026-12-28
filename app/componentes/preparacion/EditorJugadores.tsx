import { Boton } from '@/app/componentes/ui/Boton'
import { ESTILO_CAMPO, ESTILO_FILA } from '@/app/componentes/ui/estilos'
import { Texto } from '@/app/componentes/ui/Texto'
import { MAX_JUGADORES } from '@/app/lib/config'
import { nombrePorDefecto } from '@/app/lib/configuracion'
import { mezclar } from '@/app/lib/juego/sorteo'
import { BotonIcono } from './BotonIcono'

export function EditorJugadores({
  nombres,
  onRenombrar,
  onReordenar,
}: {
  nombres: string[]
  onRenombrar: (nombres: string[]) => void
  // Cambió la cantidad o el orden: los roscos ya sorteados no sirven.
  onReordenar: (nombres: string[]) => void
}) {
  function renombrar(indice: number, valor: string) {
    onRenombrar(nombres.map((nombre, posicion) => (posicion === indice ? valor : nombre)))
  }

  function mover(indice: number, destino: number) {
    const orden = nombres.filter((_, posicion) => posicion !== indice)
    orden.splice(destino, 0, nombres[indice])
    onReordenar(orden)
  }

  return (
    <>
      {nombres.map((nombre, indice) => {
        const quien = nombre || `jugador ${indice + 1}`
        return (
          <div key={indice} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <input
              type="text"
              value={nombre}
              maxLength={20}
              aria-label={`Nombre del jugador ${indice + 1}`}
              onChange={(event) => renombrar(indice, event.target.value)}
              style={{ ...ESTILO_CAMPO, flex: 1, minWidth: 0 }}
            />
            <BotonIcono
              icono="↑"
              etiqueta={`Subir a ${quien}`}
              disabled={indice === 0}
              onClick={() => mover(indice, indice - 1)}
            />
            <BotonIcono
              icono="↓"
              etiqueta={`Bajar a ${quien}`}
              disabled={indice === nombres.length - 1}
              onClick={() => mover(indice, indice + 1)}
            />
            <BotonIcono
              icono="✕"
              etiqueta={`Quitar a ${quien}`}
              peligro
              disabled={nombres.length === 1}
              onClick={() => onReordenar(nombres.filter((_, posicion) => posicion !== indice))}
            />
          </div>
        )
      })}

      {nombres.some((nombre) => !nombre.trim()) && (
        <Texto tono="error">Completá el nombre de todos los jugadores.</Texto>
      )}

      <div style={ESTILO_FILA}>
        <Boton
          disabled={nombres.length >= MAX_JUGADORES}
          onClick={() => onReordenar([...nombres, nombrePorDefecto(nombres.length)])}
          style={{ flex: '1 1 150px' }}
        >
          Agregar jugador
        </Boton>
        <Boton
          disabled={nombres.length < 2}
          onClick={() => onReordenar(mezclar(nombres))}
          style={{ flex: '1 1 150px' }}
        >
          Sortear orden
        </Boton>
      </div>
    </>
  )
}
