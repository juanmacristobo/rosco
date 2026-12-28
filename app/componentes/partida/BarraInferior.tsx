import { useEffect, useState, type CSSProperties } from 'react'

import { BotonFlotante } from '@/app/componentes/ui/BotonFlotante'
import { COLOR } from '@/app/componentes/ui/estilos'
import { siguienteModoEfectos, type ModoEfectos } from '@/app/lib/preferencias'
import { IconoCambiarCamara, IconoEfectos, IconoTV } from './iconos'
import { desdeBorde } from './posiciones'

const DURACION_CARTEL_MS = 1800

const NOMBRE_EFECTOS: Record<ModoEfectos, string> = {
  parlanteYVideo: 'Efectos: parlante y video',
  soloVideo: 'Efectos: solo en el video',
  apagados: 'Efectos apagados',
}

function nombreEfectos(modo: ModoEfectos, sinCamara: boolean): string {
  if (!sinCamara) return NOMBRE_EFECTOS[modo]
  return modo === 'parlanteYVideo' ? 'Efectos prendidos' : 'Efectos apagados'
}

const ESTILO_BARRA: CSSProperties = {
  position: 'absolute',
  left: 0,
  right: 0,
  bottom: 0,
  zIndex: 1,
  display: 'flex',
  alignItems: 'flex-end',
  gap: 10,
  paddingLeft: desdeBorde('left', 16),
  paddingRight: desdeBorde('right', 16),
  paddingBottom: desdeBorde('bottom', 24),
  pointerEvents: 'none',
}

const ESTILO_REDONDO: CSSProperties = {
  width: 40,
  height: 40,
  padding: 0,
  display: 'grid',
  placeItems: 'center',
}

const ESTILO_CARTEL: CSSProperties = {
  position: 'absolute',
  left: desdeBorde('left', 16),
  bottom: desdeBorde('bottom', 72),
  padding: '6px 12px',
  borderRadius: 999,
  background: 'rgba(0, 0, 0, 0.75)',
  color: '#fff',
  fontSize: 13,
  fontWeight: 700,
}

// Los controles que están siempre: efectos, tele, cambiar de cámara y cortar.
export function BarraInferior({
  sinCamara,
  modoEfectos,
  onCambiarEfectos,
  onTV,
  transmitiendo,
  camaraOcupada,
  onCambiarCamara,
  onDetener,
}: {
  sinCamara: boolean
  modoEfectos: ModoEfectos
  onCambiarEfectos: (modo: ModoEfectos) => void
  // Sin onTV (la nube no está configurada) no se muestra el botón.
  onTV?: () => void
  transmitiendo: boolean
  camaraOcupada: boolean
  onCambiarCamara: () => void
  // Solo si hay algo para cortar: la grabación o la partida sin cámara.
  onDetener?: () => void
}) {
  // Dice qué quedó elegido después de tocar el ícono de efectos.
  const [cartel, setCartel] = useState<string | null>(null)

  useEffect(() => {
    if (!cartel) return
    const id = window.setTimeout(() => setCartel(null), DURACION_CARTEL_MS)
    return () => window.clearTimeout(id)
  }, [cartel])

  function cambiarEfectos() {
    const siguiente = siguienteModoEfectos(modoEfectos, sinCamara)
    onCambiarEfectos(siguiente)
    setCartel(nombreEfectos(siguiente, sinCamara))
  }

  return (
    <div style={ESTILO_BARRA}>
      {cartel && (
        <div role="status" style={ESTILO_CARTEL}>
          {cartel}
        </div>
      )}

      <BotonFlotante
        variante="chico"
        aria-label={nombreEfectos(modoEfectos, sinCamara)}
        onClick={cambiarEfectos}
        style={ESTILO_REDONDO}
      >
        <IconoEfectos modo={sinCamara && modoEfectos === 'soloVideo' ? 'apagados' : modoEfectos} />
      </BotonFlotante>

      {onTV && (
        <BotonFlotante
          variante="chico"
          aria-label={transmitiendo ? 'Modo TV: transmitiendo' : 'Modo TV'}
          onClick={onTV}
          style={{
            ...ESTILO_REDONDO,
            ...(transmitiendo && { background: COLOR.verde, color: COLOR.textoSobreClaro }),
          }}
        >
          <IconoTV />
        </BotonFlotante>
      )}

      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 10, marginLeft: 'auto' }}>
        {!sinCamara && (
          <BotonFlotante
            variante="chico"
            aria-label="Cambiar cámara"
            aria-busy={camaraOcupada}
            onClick={onCambiarCamara}
            disabled={camaraOcupada}
            style={{ ...ESTILO_REDONDO, opacity: camaraOcupada ? 0.6 : 1 }}
          >
            <IconoCambiarCamara />
          </BotonFlotante>
        )}
        {onDetener && (
          <BotonFlotante variante="detener" onClick={onDetener}>
            {sinCamara ? 'Terminar' : 'Detener'}
          </BotonFlotante>
        )}
      </div>
    </div>
  )
}
