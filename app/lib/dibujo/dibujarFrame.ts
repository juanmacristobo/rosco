import { CANVAS_ALTO, CANVAS_ANCHO } from '@/app/lib/config'
import { actualizarAnimaciones } from './animaciones'
import type { DatosDibujo } from './datos'
import type { Disposicion } from './disposiciones'
import { dibujarLetras } from './letras'
import { dibujarPista } from './pista'
import { dibujarReloj } from './reloj'
import { dibujarResponde } from './responde'
import { dibujarResultados } from './resultados'
import { dibujarTurno } from './turno'

// El video cubre todo el canvas: se agranda y se recorta centrado, sin deformar.
function dibujarVideo(ctx: CanvasRenderingContext2D, video: HTMLVideoElement): void {
  const escala = Math.max(CANVAS_ANCHO / video.videoWidth, CANVAS_ALTO / video.videoHeight)
  const ancho = video.videoWidth * escala
  const alto = video.videoHeight * escala
  ctx.drawImage(video, (CANVAS_ANCHO - ancho) / 2, (CANVAS_ALTO - alto) / 2, ancho, alto)
}

function dibujarFondo(
  ctx: CanvasRenderingContext2D,
  video: HTMLVideoElement | null,
  color = '#000'
): void {
  // Queda debajo del video, por si todavía no llegó ninguna imagen.
  ctx.fillStyle = color
  ctx.fillRect(0, 0, CANVAS_ANCHO, CANVAS_ALTO)
  if (video && video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA && video.videoWidth > 0) {
    dibujarVideo(ctx, video)
  }
}

// Dibuja un cuadro completo. Es lo que se ve y lo que se graba.
export function dibujarFrame(
  ctx: CanvasRenderingContext2D,
  video: HTMLVideoElement | null,
  datos: DatosDibujo,
  disposicion: Disposicion
): void {
  const animaciones = actualizarAnimaciones(datos)

  dibujarFondo(ctx, disposicion.fondo ? null : video, disposicion.fondo)

  if (datos.resultados) {
    dibujarResultados(ctx, datos.resultados, animaciones.filas, disposicion)
    return
  }

  dibujarLetras(ctx, animaciones.letras, disposicion)
  dibujarReloj(ctx, datos, animaciones.reloj, disposicion)
  dibujarResponde(ctx, datos, disposicion)
  // Sin cámara, antes de empezar va el botón de iniciar en el lugar de la pista.
  const tapadaPorBoton = disposicion.turnoAlCostado && datos.fase === 'listo'
  if (disposicion.pista && datos.pista && !tapadaPorBoton) {
    dibujarPista(ctx, datos.pista, disposicion.pista)
  }
  dibujarTurno(ctx, datos, animaciones, disposicion)
}
