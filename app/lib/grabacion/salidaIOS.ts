// Con el micrófono abierto, iOS baja lo que suena por Web Audio y puede mandarlo
// al parlante de las llamadas (bugs.webkit.org 236219 y 326286). Un <audio> que
// reproduce un MediaStream no sufre esa baja y además deja elegir el parlante.

import { anotarDiagnostico } from '@/app/lib/diagnostico'

const PARLANTE = /speaker|altavoz|parlante/i
// El parlante principal y el de las llamadas. Si hay más, algo está conectado.
const SALIDAS_PROPIAS = 2

// El iPad se presenta como una Mac, pero con pantalla táctil.
export function esIOS(): boolean {
  const { userAgent, maxTouchPoints } = navigator
  return /iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1)
}

export type SalidaIOS = {
  nodo: AudioNode
  // Se llama con el micrófono ya abierto: antes, iOS no muestra los parlantes.
  usarParlante: () => void
  cerrar: () => void
}

// Hay que crearla dentro del toque, para que iOS la deje sonar.
export function crearSalidaIOS(ctx: AudioContext): SalidaIOS {
  const nodo = ctx.createMediaStreamDestination()
  const audio = new Audio()
  audio.srcObject = nodo.stream
  const reproducir = () => void audio.play().catch(() => {})
  reproducir()

  // iOS solo deja elegir el parlante dentro de un toque. Si al abrir el micrófono
  // ya no cuenta (el permiso tardó), queda buscado y se elige en el siguiente.
  let parlante: MediaDeviceInfo | undefined

  async function buscar() {
    const dispositivos = await navigator.mediaDevices.enumerateDevices().catch(() => [])
    const salidas = dispositivos.filter(
      ({ kind, deviceId }) => kind === 'audiooutput' && deviceId && deviceId !== 'default'
    )
    parlante =
      salidas.length > SALIDAS_PROPIAS
        ? undefined
        : salidas.find(({ label }) => PARLANTE.test(label))
    const nombres = salidas.map(({ label }) => label).join(', ') || 'sin lista'
    anotarDiagnostico({ salida: `automática (${nombres})` })
    elegir()
  }

  function elegir() {
    if (audio.paused) reproducir()
    if (!parlante || !audio.setSinkId) return
    const { deviceId, label } = parlante
    audio.setSinkId(deviceId).then(
      () => {
        document.removeEventListener('click', elegir)
        anotarDiagnostico({ salida: label })
      },
      (error: Error) => anotarDiagnostico({ salida: `${label}: ${error.name}` })
    )
  }

  return {
    nodo,
    usarParlante: () => {
      document.addEventListener('click', elegir)
      void buscar()
    },
    cerrar: () => {
      document.removeEventListener('click', elegir)
      audio.pause()
      audio.srcObject = null
    },
  }
}
