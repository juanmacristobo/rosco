import { BotonFlotante } from '@/app/componentes/ui/BotonFlotante'
import { COLOR } from '@/app/componentes/ui/estilos'
import { POSICIONES_CON_CAMARA, POSICIONES_SIN_CAMARA } from './posiciones'

// Lo que se puede hacer con el juego abierto, antes de iniciar la partida.
export function OpcionesPrevias({
  sinCamara,
  cambiandoCamara,
  onRetomar,
  onPreparar,
  onCambiarModo,
}: {
  sinCamara: boolean
  cambiandoCamara: boolean
  // Solo si quedó una partida a medias.
  onRetomar?: () => void
  onPreparar: () => void
  onCambiarModo: () => void
}) {
  const { opcion } = sinCamara ? POSICIONES_SIN_CAMARA : POSICIONES_CON_CAMARA

  return (
    <>
      {onRetomar && (
        <BotonFlotante
          variante="opcion"
          onClick={onRetomar}
          style={{ ...opcion, background: COLOR.naranja, color: COLOR.textoSobreClaro }}
        >
          Retomar partida
        </BotonFlotante>
      )}
      <BotonFlotante variante="opcion" onClick={onPreparar} style={opcion}>
        Preparar partida
      </BotonFlotante>
      <BotonFlotante
        variante="opcion"
        onClick={onCambiarModo}
        disabled={cambiandoCamara}
        style={opcion}
      >
        {sinCamara ? 'Usar cámara' : 'Jugar sin cámara'}
      </BotonFlotante>
    </>
  )
}
