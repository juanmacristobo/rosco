'use client'

import { useEffect, useRef, useState } from 'react'

import Banco from './Banco'
import Preparacion from './Preparacion'
import { AvisoOrientacion } from './componentes/AvisoOrientacion'
import { AvisoSinAudio } from './componentes/AvisoSinAudio'
import { BotonFlotante } from './componentes/BotonFlotante'
import {
  BotonEmpezarTurno,
  BotonIniciarPartida,
  BotonReiniciar,
  BotonesJugando,
} from './componentes/BotonesJuego'
import { CartelRespuestaOperador } from './componentes/CartelRespuestaOperador'
import { ControlesGrabacion } from './componentes/ControlesGrabacion'
import { DialogoConfirmacion } from './componentes/DialogoConfirmacion'
import {
  ESTILO_BOTON_COLUMNA_SIN_CAMARA,
  ESTILO_BOTONES_JUEGO_COLUMNA,
  ESTILO_CANVAS,
  ESTILO_COLUMNA_SIN_CAMARA,
  ESTILO_MAIN,
} from './componentes/estilos'
import { EtiquetaDebug } from './componentes/EtiquetaDebug'
import { EtiquetaGrabacion } from './componentes/EtiquetaGrabacion'
import { MensajesError } from './componentes/MensajesError'
import { PantallaInicio } from './componentes/PantallaInicio'
import { cargarConfiguracion, hayConfiguracionGuardada } from './lib/configuracion'
import { armarPartidaRapida } from './lib/partidaRapida'
import { cargarBanco } from './lib/almacenamiento'
import { cargarBancoFamilia } from './lib/bancoFamilia'
import type { EntradaBanco } from './lib/banco'
import { PantallaRevision } from './componentes/PantallaRevision'
import { VideoInvisible } from './componentes/VideoInvisible'
import { useCamara } from './hooks/useCamara'
import { useDebug } from './hooks/useDebug'
import { useGrabacion } from './hooks/useGrabacion'
import { useJuego, type GrabacionParaJuego } from './hooks/useJuego'
import { useOrientacion } from './hooks/useOrientacion'
import { usePartidaSinCamara } from './hooks/usePartidaSinCamara'
import { useRenderLoop } from './hooks/useRenderLoop'
import { CANVAS_ALTO, CANVAS_ANCHO } from './lib/config'
import { COLOR_FONDO_SIN_CAMARA, DISPOSICION_SIN_CAMARA } from './lib/dibujo'
import {
  cargarPreferencias,
  guardarPreferencias,
  siguienteModoEfectos,
  type Preferencias,
} from './lib/preferencias'
import { nubeConfigurada, sincronizar } from './lib/nube'
import { tvDisponible } from './lib/tv'
import { quienResponde } from './lib/juego'
import { useTransmisionTV } from './hooks/useTransmisionTV'
import { DialogoTV } from './componentes/DialogoTV'

const ESTILO_MAIN_SIN_CAMARA = { ...ESTILO_MAIN, background: COLOR_FONDO_SIN_CAMARA }
const ESTILO_CANVAS_SIN_CAMARA = { ...ESTILO_CANVAS, background: COLOR_FONDO_SIN_CAMARA }

export default function Camara() {
  const desmontadoRef = useRef(false)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const rafRef = useRef<number | null>(null)
  const videoStreamRef = useRef<MediaStream | null>(null)
  const grabacionRef = useRef<GrabacionParaJuego | null>(null)

  const [mimeTypeElegido, setMimeTypeElegido] = useState('')
  const [tipoSesionAudioActual, setTipoSesionAudioActual] = useState('no soportado')
  const [errorAudio, setErrorAudio] = useState<string | null>(null)
  const [mostrarBanco, setMostrarBanco] = useState(false)
  const [mostrarPreparacion, setMostrarPreparacion] = useState(false)
  const [confirmandoDescarte, setConfirmandoDescarte] = useState(false)
  const [preferencias, setPreferencias] = useState<Preferencias>(cargarPreferencias)
  // Partida abierta en el modo sin cámara (la preferencia es lo elegido en el inicio).
  const [abiertaSinCamara, setAbiertaSinCamara] = useState(false)
  const [confirmandoTerminar, setConfirmandoTerminar] = useState(false)
  const [avisoRapida, setAvisoRapida] = useState<string | null>(null)
  const [mostrarTV, setMostrarTV] = useState(false)
  const tv = useTransmisionTV()
  // Se relee al volver de Preparar partida, que guarda la configuración.
  const [configRapida, setConfigRapida] = useState(() =>
    hayConfiguracionGuardada() ? cargarConfiguracion() : null
  )

  const debug = useDebug()

  // Banco local cargado de antemano para la partida rápida. Se recarga al
  // volver del Banco o de Preparar partida.
  const bancoRef = useRef<EntradaBanco[]>([])
  useEffect(() => {
    if (mostrarBanco || mostrarPreparacion) return
    void cargarBanco().then((banco) => {
      bancoRef.current = banco
    })
  }, [mostrarBanco, mostrarPreparacion])

  // Al abrir la app se suman las palabras de Familia (solo la primera vez) y se
  // trae el banco de la nube (si está configurada). Durante la partida no se usa
  // la red: el juego lee el banco local.
  useEffect(() => {
    void cargarBancoFamilia()
      .then(() => (nubeConfigurada() ? sincronizar() : undefined))
      .then(() => cargarBanco())
      .then((banco) => {
        bancoRef.current = banco
      })
  }, [])

  const {
    videoRef,
    activa,
    cambiando,
    iniciando,
    errorCamara,
    infoVideo,
    actualizarInfoVideo,
    empezar,
    apagar,
    cambiarCamara,
  } = useCamara({
    videoStreamRef,
    desmontadoRef,
    setMimeTypeElegido,
    setTipoSesionAudioActual,
    setErrorAudio,
  })

  const {
    dispatch,
    dispatchRef,
    juegoRef,
    faseJuego,
    turnoJuego,
    respuestaOperador,
    sonidosRef,
    ultimoNumeroCuentaRef,
    ultimoSegundoAvisoRef,
    partidaPendiente,
    retomarPartida,
  } = useJuego({ grabacionRef })

  const {
    estadoGrabacion,
    estadoRecorder,
    recPausado,
    avisoPausa,
    segundosGrabacion,
    urlGrabacion,
    infoGrabacion,
    errorGrabacion,
    avisoSinAudio,
    resolucionGrabacion,
    setResolucionGrabacion,
    puedeCompartir,
    errorCompartir,
    wakeLockActivo,
    cargandoRespaldo,
    estadoRespaldo,
    avisoRecuperada,
    infoPersistencia,
    infoAudio,
    sampleRateContexto,
    pedirWakeLock,
    soltarWakeLock,
    empezarGrabacion,
    pausarGrabacionPorTurno,
    reanudarGrabacionPorTurno,
    programarFinGrabacion,
    cancelarFinGrabacion,
    detenerYReiniciar,
    grabarDeNuevo,
    compartir,
    descargar,
    tiempoGrabadoMs,
  } = useGrabacion({
    activa,
    canvasRef,
    videoStreamRef,
    desmontadoRef,
    dispatchRef,
    sonidosRef,
    ultimoNumeroCuentaRef,
    ultimoSegundoAvisoRef,
    mimeTypeElegido,
    setMimeTypeElegido,
    setTipoSesionAudioActual,
    setErrorAudio,
    debug,
    rafRef,
  })

  const partidaSinCamara = usePartidaSinCamara({
    abierta: abiertaSinCamara,
    faseJuego,
    sonidosRef,
    pedirWakeLock,
    soltarWakeLock,
  })

  useEffect(() => {
    grabacionRef.current = abiertaSinCamara
      ? partidaSinCamara
      : {
          pedirWakeLock,
          empezarGrabacion,
          pausarGrabacionPorTurno,
          reanudarGrabacionPorTurno,
          programarFinGrabacion,
          cancelarFinGrabacion,
          tiempoGrabadoMs,
        }
  })

  const enPantalla = activa || abiertaSinCamara
  const partidaSinCamaraEnCurso =
    abiertaSinCamara && faseJuego !== 'listo' && faseJuego !== 'fin'
  const estiloBotonColumna = abiertaSinCamara ? ESTILO_BOTON_COLUMNA_SIN_CAMARA : undefined

  function cambiarPreferencias(cambios: Partial<Preferencias>) {
    const nuevas = { ...preferencias, ...cambios }
    guardarPreferencias(nuevas)
    setPreferencias(nuevas)
  }

  function abrirJuego() {
    if (preferencias.sinCamara) setAbiertaSinCamara(true)
    else void empezar()
  }

  // Antes de iniciar la partida se puede pasar de un modo al otro.
  function cambiarModo() {
    const sinCamara = !abiertaSinCamara
    cambiarPreferencias({ sinCamara })
    setAbiertaSinCamara(sinCamara)
    if (sinCamara) apagar()
    else void empezar()
  }

  const { vertical, ultimoCambioOrientacionRef } = useOrientacion()

  const { fpsRef } = useRenderLoop({
    activa: enPantalla,
    pausado: estadoGrabacion === 'revisando' || mostrarBanco || mostrarPreparacion,
    canvasRef,
    videoRef,
    rafRef,
    dispatchRef,
    juegoRef,
    publicarRef: tv.publicarRef,
    disposicion: abiertaSinCamara ? DISPOSICION_SIN_CAMARA : undefined,
  })

  // El nombre se lee del ref del juego, igual que en el original: solo cambia
  // cuando dispatch actualiza turnoJuego.
  // eslint-disable-next-line react-hooks/refs
  const nombreTurno = juegoRef.current.jugadores[turnoJuego]?.nombre ?? ''
  // eslint-disable-next-line react-hooks/refs
  const respondeTurno = quienResponde(juegoRef.current.jugadores[turnoJuego])

  // El aviso se muestra siempre en vertical mientras no haya partida en curso:
  // antes de abrir la cámara o con la cámara activa esperando para empezar.
  const mostrarAvisoOrientacion =
    vertical &&
    faseJuego === 'listo' &&
    estadoGrabacion === 'inactivo' &&
    !mostrarBanco &&
    !mostrarPreparacion &&
    !cargandoRespaldo

  return (
    <main style={abiertaSinCamara ? ESTILO_MAIN_SIN_CAMARA : ESTILO_MAIN}>
      <canvas
        ref={canvasRef}
        width={CANVAS_ANCHO}
        height={CANVAS_ALTO}
        style={abiertaSinCamara ? ESTILO_CANVAS_SIN_CAMARA : ESTILO_CANVAS}
      />

      <VideoInvisible videoRef={videoRef} onInfoVideo={actualizarInfoVideo} />

      {/* DEBUG TEMPORAL: solo con ?debug=1. Borrar este bloque cuando termine el diagnóstico. */}
      {debug && (
        <EtiquetaDebug
          infoVideo={infoVideo}
          mimeTypeElegido={mimeTypeElegido}
          estadoRecorder={estadoRecorder}
          faseJuego={faseJuego}
          infoAudio={infoAudio}
          sampleRateContexto={sampleRateContexto}
          tipoSesionAudioActual={tipoSesionAudioActual}
          wakeLockActivo={wakeLockActivo}
          avisoPausa={avisoPausa}
          infoPersistencia={infoPersistencia}
          // El overlay de debug muestra el estado de los sonidos leído del ref,
          // igual que en el original.
          // eslint-disable-next-line react-hooks/refs
          sonidos={sonidosRef.current}
          vertical={vertical}
          ultimoCambioOrientacionRef={ultimoCambioOrientacionRef}
          videoRef={videoRef}
          videoStreamRef={videoStreamRef}
          fpsRef={fpsRef}
        />
      )}

      {respuestaOperador && (
        <CartelRespuestaOperador
          respuesta={respuestaOperador}
          sinCamara={abiertaSinCamara}
        />
      )}

      {estadoGrabacion === 'grabando' && (
        <EtiquetaGrabacion
          recPausado={recPausado}
          segundosGrabacion={segundosGrabacion}
        />
      )}

      {estadoGrabacion === 'grabando' && avisoSinAudio && <AvisoSinAudio />}

      {!enPantalla && estadoGrabacion !== 'revisando' && !cargandoRespaldo && !mostrarBanco && !mostrarPreparacion && !mostrarAvisoOrientacion && (
        <PantallaInicio
          iniciando={iniciando}
          sinCamara={preferencias.sinCamara}
          onSinCamara={(sinCamara) => cambiarPreferencias({ sinCamara })}
          onEmpezar={abrirJuego}
          onAbrirBanco={() => setMostrarBanco(true)}
          onAbrirPreparacion={() => setMostrarPreparacion(true)}
          onPartidaRapida={
            configRapida
              ? () => {
                  const resultado = armarPartidaRapida(bancoRef.current)
                  if (!resultado.ok) {
                    setAvisoRapida(resultado.aviso)
                    return
                  }
                  setAvisoRapida(null)
                  dispatch({ tipo: 'CONFIGURAR', jugadores: resultado.jugadores })
                  abrirJuego()
                }
              : undefined
          }
          detalleRapida={
            configRapida
              ? `${configRapida.nombres.join(', ')} · ${
                  configRapida.categorias.length > 0
                    ? configRapida.categorias.join(', ')
                    : 'todas las categorías'
                }`
              : undefined
          }
          aviso={avisoRapida}
          onRetomar={
            partidaPendiente
              ? () => {
                  retomarPartida()
                  abrirJuego()
                }
              : undefined
          }
        />
      )}

      {enPantalla && estadoGrabacion !== 'revisando' && (
        <ControlesGrabacion
          cambiando={cambiando}
          iniciando={iniciando}
          sinCamara={abiertaSinCamara}
          partidaEnCurso={abiertaSinCamara ? partidaSinCamaraEnCurso : estadoGrabacion === 'grabando'}
          onCambiarCamara={cambiarCamara}
          onDetener={abiertaSinCamara ? () => setConfirmandoTerminar(true) : detenerYReiniciar}
          modoEfectos={preferencias.efectos}
          onCambiarEfectos={() => {
            const efectos = siguienteModoEfectos(preferencias.efectos, abiertaSinCamara)
            cambiarPreferencias({ efectos })
            sonidosRef.current?.ajustarModo(efectos)
          }}
          onTV={tvDisponible() ? () => setMostrarTV(true) : undefined}
          transmitiendo={tv.sala !== null}
        />
      )}

      {enPantalla && faseJuego === 'listo' && estadoGrabacion === 'inactivo' && (
        <div style={abiertaSinCamara ? ESTILO_COLUMNA_SIN_CAMARA : ESTILO_BOTONES_JUEGO_COLUMNA}>
          {partidaPendiente && (
            <BotonFlotante
              variante="banco"
              onClick={retomarPartida}
              estilo={{ ...estiloBotonColumna, background: '#ff9f0a', color: '#111' }}
            >
              Retomar partida
            </BotonFlotante>
          )}
          <BotonFlotante
            variante="banco"
            onClick={() => setMostrarPreparacion(true)}
            estilo={estiloBotonColumna}
          >
            Preparar partida
          </BotonFlotante>
          <BotonFlotante
            variante="banco"
            onClick={cambiarModo}
            disabled={cambiando}
            estilo={estiloBotonColumna}
          >
            {abiertaSinCamara ? 'Usar cámara' : 'Jugar sin cámara'}
          </BotonFlotante>
        </div>
      )}

      {enPantalla && faseJuego === 'listo' && estadoGrabacion === 'inactivo' && !mostrarAvisoOrientacion && (
        <BotonIniciarPartida
          sinCamara={abiertaSinCamara}
          onClick={() => dispatch({ tipo: 'INICIAR', ahora: performance.now() })}
        />
      )}

      {faseJuego === 'jugando' && estadoGrabacion !== 'revisando' && (
        <BotonesJugando
          sinCamara={abiertaSinCamara}
          onError={() => dispatch({ tipo: 'ERROR', ahora: performance.now() })}
          onPasapalabra={() =>
            dispatch({ tipo: 'PASAPALABRA', ahora: performance.now() })
          }
          onCorrecta={() => dispatch({ tipo: 'CORRECTA', ahora: performance.now() })}
        />
      )}

      {enPantalla && faseJuego === 'esperandoTurno' && estadoGrabacion !== 'revisando' && (
        <BotonEmpezarTurno
          sinCamara={abiertaSinCamara}
          // eslint-disable-next-line react-hooks/refs
          nombreTurno={nombreTurno}
          responde={respondeTurno}
          onClick={() => dispatch({ tipo: 'SIGUIENTE_TURNO', ahora: performance.now() })}
        />
      )}

      {faseJuego === 'fin' && estadoGrabacion === 'inactivo' && (
        <BotonReiniciar
          sinCamara={abiertaSinCamara}
          onClick={() => dispatch({ tipo: 'REINICIAR' })}
        />
      )}

      {!abiertaSinCamara && (errorCamara || errorAudio || errorGrabacion) && (
        <MensajesError
          errorCamara={errorCamara}
          errorAudio={errorAudio}
          errorGrabacion={errorGrabacion}
        />
      )}

      {mostrarAvisoOrientacion && (
        <AvisoOrientacion
          onAbrirBanco={() => setMostrarBanco(true)}
          onAbrirPreparacion={() => setMostrarPreparacion(true)}
        />
      )}

      {estadoGrabacion === 'revisando' && urlGrabacion && (
        <PantallaRevision
          urlGrabacion={urlGrabacion}
          avisoRecuperada={avisoRecuperada}
          estadoRespaldo={estadoRespaldo}
          infoGrabacion={infoGrabacion}
          resolucionGrabacion={resolucionGrabacion}
          errorCompartir={errorCompartir}
          puedeCompartir={puedeCompartir}
          onResolucion={(ancho, alto) => setResolucionGrabacion({ ancho, alto })}
          onCompartir={compartir}
          onDescargar={descargar}
          onGrabarDeNuevo={() => setConfirmandoDescarte(true)}
        />
      )}

      {confirmandoDescarte && estadoGrabacion === 'revisando' && (
        <DialogoConfirmacion
          mensaje="¿Descartar este video? Si no lo guardaste, se pierde."
          textoConfirmar="Descartar"
          peligro
          onCancelar={() => setConfirmandoDescarte(false)}
          onConfirmar={() => {
            setConfirmandoDescarte(false)
            grabarDeNuevo()
          }}
        />
      )}

      {confirmandoTerminar && partidaSinCamaraEnCurso && (
        <DialogoConfirmacion
          mensaje="¿Terminar esta partida? Se vuelve a empezar de cero."
          textoConfirmar="Terminar"
          peligro
          onCancelar={() => setConfirmandoTerminar(false)}
          onConfirmar={() => {
            setConfirmandoTerminar(false)
            dispatch({ tipo: 'REINICIAR' })
          }}
        />
      )}

      {mostrarPreparacion && (
        <Preparacion
          onVolver={() => setMostrarPreparacion(false)}
          onAbrirBanco={() => setMostrarBanco(true)}
          onConfirmar={(jugadores) => {
            dispatch({ tipo: 'CONFIGURAR', jugadores })
            setMostrarPreparacion(false)
            setConfigRapida(cargarConfiguracion())
            setAvisoRapida(null)
          }}
        />
      )}

      {mostrarTV && (
        <DialogoTV
          sala={tv.sala}
          estado={tv.estado}
          detalle={tv.detalle}
          onEmpezar={tv.empezar}
          onDetener={tv.detener}
          onCerrar={() => setMostrarTV(false)}
        />
      )}

      {mostrarBanco && <Banco onVolver={() => setMostrarBanco(false)} />}
    </main>
  )
}
