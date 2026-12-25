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
  ESTILO_BOTONES_JUEGO_COLUMNA,
  ESTILO_CANVAS,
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
import { useRenderLoop } from './hooks/useRenderLoop'
import { CANVAS_ALTO, CANVAS_ANCHO } from './lib/config'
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

  useEffect(() => {
    grabacionRef.current = {
      pedirWakeLock,
      empezarGrabacion,
      pausarGrabacionPorTurno,
      reanudarGrabacionPorTurno,
      programarFinGrabacion,
      cancelarFinGrabacion,
      tiempoGrabadoMs,
    }
  })

  const { vertical, ultimoCambioOrientacionRef } = useOrientacion()

  const { fpsRef } = useRenderLoop({
    activa,
    pausado: estadoGrabacion === 'revisando' || mostrarBanco || mostrarPreparacion,
    canvasRef,
    videoRef,
    rafRef,
    dispatchRef,
    juegoRef,
    publicarRef: tv.publicarRef,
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
    <main style={ESTILO_MAIN}>
      <canvas
        ref={canvasRef}
        width={CANVAS_ANCHO}
        height={CANVAS_ALTO}
        style={ESTILO_CANVAS}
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
        <CartelRespuestaOperador respuesta={respuestaOperador} />
      )}

      {estadoGrabacion === 'grabando' && (
        <EtiquetaGrabacion
          recPausado={recPausado}
          segundosGrabacion={segundosGrabacion}
        />
      )}

      {estadoGrabacion === 'grabando' && avisoSinAudio && <AvisoSinAudio />}

      {!activa && estadoGrabacion !== 'revisando' && !cargandoRespaldo && !mostrarBanco && !mostrarPreparacion && !mostrarAvisoOrientacion && (
        <PantallaInicio
          iniciando={iniciando}
          onEmpezar={empezar}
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
                  void empezar()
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
                  void empezar()
                }
              : undefined
          }
        />
      )}

      {activa && estadoGrabacion !== 'revisando' && (
        <ControlesGrabacion
          cambiando={cambiando}
          iniciando={iniciando}
          grabando={estadoGrabacion === 'grabando'}
          onCambiarCamara={cambiarCamara}
          onDetener={detenerYReiniciar}
          modoEfectos={preferencias.efectos}
          onCambiarEfectos={() => {
            const efectos = siguienteModoEfectos(preferencias.efectos)
            const nuevas = { ...preferencias, efectos }
            guardarPreferencias(nuevas)
            setPreferencias(nuevas)
            sonidosRef.current?.ajustarModo(efectos)
          }}
          onTV={tvDisponible() ? () => setMostrarTV(true) : undefined}
          transmitiendo={tv.sala !== null}
        />
      )}

      {activa && faseJuego === 'listo' && estadoGrabacion === 'inactivo' && (
        <div style={ESTILO_BOTONES_JUEGO_COLUMNA}>
          {partidaPendiente && (
            <BotonFlotante
              variante="banco"
              onClick={retomarPartida}
              estilo={{ background: '#ff9f0a', color: '#111' }}
            >
              Retomar partida
            </BotonFlotante>
          )}
          <BotonFlotante
            variante="banco"
            onClick={() => setMostrarPreparacion(true)}
          >
            Preparar partida
          </BotonFlotante>
        </div>
      )}

      {activa && faseJuego === 'listo' && estadoGrabacion === 'inactivo' && !mostrarAvisoOrientacion && (
        <BotonIniciarPartida
          onClick={() => dispatch({ tipo: 'INICIAR', ahora: performance.now() })}
        />
      )}

      {faseJuego === 'jugando' && estadoGrabacion !== 'revisando' && (
        <BotonesJugando
          onError={() => dispatch({ tipo: 'ERROR', ahora: performance.now() })}
          onPasapalabra={() =>
            dispatch({ tipo: 'PASAPALABRA', ahora: performance.now() })
          }
          onCorrecta={() => dispatch({ tipo: 'CORRECTA', ahora: performance.now() })}
        />
      )}

      {activa && faseJuego === 'esperandoTurno' && estadoGrabacion !== 'revisando' && (
        <BotonEmpezarTurno
          // eslint-disable-next-line react-hooks/refs
          nombreTurno={nombreTurno}
          responde={respondeTurno}
          onClick={() => dispatch({ tipo: 'SIGUIENTE_TURNO', ahora: performance.now() })}
        />
      )}

      {faseJuego === 'fin' && estadoGrabacion === 'inactivo' && (
        <BotonReiniciar onClick={() => dispatch({ tipo: 'REINICIAR' })} />
      )}

      {(errorCamara || errorAudio || errorGrabacion) && (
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
