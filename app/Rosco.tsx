'use client'

import { useEffect, useEffectEvent, useRef, useState } from 'react'

import { Banco } from '@/app/componentes/banco/Banco'
import { AvisoOrientacion } from '@/app/componentes/inicio/AvisoOrientacion'
import { PantallaInicio } from '@/app/componentes/inicio/PantallaInicio'
import {
  AvisoSinMicrofono,
  MensajesError,
  RespuestaOperador,
} from '@/app/componentes/partida/Avisos'
import { BarraInferior } from '@/app/componentes/partida/BarraInferior'
import { ControlesDeFase } from '@/app/componentes/partida/ControlesDeFase'
import { DialogoTV } from '@/app/componentes/partida/DialogoTV'
import { Escenario } from '@/app/componentes/partida/Escenario'
import { EtiquetaDiagnostico } from '@/app/componentes/partida/EtiquetaDiagnostico'
import { EtiquetaGrabacion } from '@/app/componentes/partida/EtiquetaGrabacion'
import { OpcionesPrevias } from '@/app/componentes/partida/OpcionesPrevias'
import { Preparacion } from '@/app/componentes/preparacion/Preparacion'
import { Repaso } from '@/app/componentes/repaso/Repaso'
import { PantallaRevision } from '@/app/componentes/revision/PantallaRevision'
import { DialogoConfirmacion } from '@/app/componentes/ui/DialogoConfirmacion'
import { useCamara } from '@/app/hooks/useCamara'
import { useGrabacion } from '@/app/hooks/useGrabacion'
import { useJuego } from '@/app/hooks/useJuego'
import { usePartidaRapida } from '@/app/hooks/usePartidaRapida'
import { usePartidaSinCamara } from '@/app/hooks/usePartidaSinCamara'
import { useRenderLoop } from '@/app/hooks/useRenderLoop'
import { useTransmisionTV } from '@/app/hooks/useTransmisionTV'
import { useVertical } from '@/app/hooks/useVertical'
import { datosDeJuego } from '@/app/lib/dibujo/datos'
import {
  COLOR_FONDO_SIN_CAMARA,
  DISPOSICION_CELULAR,
  DISPOSICION_SIN_CAMARA,
} from '@/app/lib/dibujo/disposiciones'
import { enCurso } from '@/app/lib/juego/juego'
import { nubeConfigurada } from '@/app/lib/nube/supabase'
import {
  cargarPreferencias,
  guardarPreferencias,
  type ModoEfectos,
  type Preferencias,
} from '@/app/lib/preferencias'

const conDiagnostico = () => new URLSearchParams(window.location.search).get('debug') === '1'

// La app entera: conecta el juego con la cámara, la grabación y las pantallas.
export default function Rosco() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [preferencias, setPreferencias] = useState(cargarPreferencias)
  // Partida abierta en el modo sin cámara (la preferencia es lo elegido en el inicio).
  const [sinCamara, setSinCamara] = useState(false)
  const [mostrarBanco, setMostrarBanco] = useState(false)
  const [mostrarPreparacion, setMostrarPreparacion] = useState(false)
  const [dialogo, setDialogo] = useState<
    'tv' | 'descartar' | 'terminar' | 'revanchaConVideo' | null
  >(null)
  const [mostrarRepaso, setMostrarRepaso] = useState(false)
  // Por qué no se pudo sortear la revancha.
  const [avisoRevancha, setAvisoRevancha] = useState<string | null>(null)
  const [diagnostico] = useState(conDiagnostico)

  const vertical = useVertical()
  const tv = useTransmisionTV()
  const camara = useCamara()
  const grabacion = useGrabacion(canvasRef)
  const partidaSinCamara = usePartidaSinCamara(sinCamara)
  const grabador = sinCamara ? partidaSinCamara : grabacion.grabador
  // Con la compu grabando, los efectos suenan solo allá.
  const suenaLaCompu = sinCamara && (tv.compu === 'lista' || tv.compu === 'grabando')
  const conEfectos = preferencias.efectos === 'parlanteYVideo'
  const { juego, dispatch, partidaPendiente } = useJuego(
    suenaLaCompu ? { ...grabador, sonar: () => {} } : grabador,
    (aviso) => {
      const enCompu = sinCamara && conEfectos
      tv.avisar({ ...aviso, sonidos: enCompu ? aviso.sonidos : [], conMusica: enCompu })
    }
  )

  // Si la compu se suma o se cierra en pleno turno, la música cambia de lugar.
  const musicaAca = juego.fase === 'jugando' && !suenaLaCompu
  const ponerMusica = useEffectEvent(() => grabador.musica(musicaAca))
  useEffect(() => ponerMusica(), [musicaAca])

  // Estas pantallas tapan todo: mientras tanto no se dibuja ni avanza el juego.
  const editando = mostrarBanco || mostrarPreparacion
  const tapado = editando || grabacion.revision !== null
  const rapida = usePartidaRapida(editando)

  const abierto = camara.activa || sinCamara
  const grabando = grabacion.estado !== 'inactivo'
  const pedirGiro =
    vertical && juego.fase === 'listo' && !grabando && !tapado && !grabacion.buscando
  const cortable = sinCamara ? enCurso(juego) : grabando

  useRenderLoop({
    activo: abierto && !tapado,
    canvasRef,
    videoRef: camara.videoRef,
    disposicion: sinCamara ? DISPOSICION_SIN_CAMARA : DISPOSICION_CELULAR,
    avanzar: (ahora) => {
      const datos = datosDeJuego(dispatch({ tipo: 'TICK', ahora }), ahora)
      tv.publicar(datos)
      return datos
    },
  })

  function cambiarPreferencias(cambios: Partial<Preferencias>) {
    const nuevas = { ...preferencias, ...cambios }
    guardarPreferencias(nuevas)
    setPreferencias(nuevas)
  }

  function cambiarEfectos(efectos: ModoEfectos) {
    cambiarPreferencias({ efectos })
    grabador.ajustarEfectos(efectos)
  }

  // iOS pide que la cámara se abra dentro del toque: acá no puede haber awaits.
  function abrir(modoSinCamara = preferencias.sinCamara) {
    setSinCamara(modoSinCamara)
    if (modoSinCamara) return
    grabacion.olvidarErrorMicrofono()
    camara.empezar()
  }

  // Antes de iniciar la partida se puede pasar de un modo al otro.
  function cambiarModo() {
    cambiarPreferencias({ sinCamara: !sinCamara })
    if (!sinCamara) camara.apagar()
    abrir(!sinCamara)
  }

  function jugarRapida() {
    const jugadores = rapida.armar()
    if (!jugadores) return
    dispatch({ tipo: 'CONFIGURAR', jugadores })
    abrir()
  }

  const retomar = partidaPendiente
    ? () => dispatch({ tipo: 'RETOMAR', juego: partidaPendiente })
    : undefined

  function detenerGrabacion() {
    grabacion.detener()
    dispatch({ tipo: 'REINICIAR' })
  }

  function descartarVideo() {
    grabacion.descartar()
    dispatch({ tipo: 'REINICIAR' })
  }

  // Los mismos jugadores con preguntas nuevas. Queda lista para iniciar.
  function jugarRevancha() {
    const partida = rapida.revancha(juego.iniciales)
    if (partida.ok) empezarDeNuevo(partida.jugadores)
    else setAvisoRevancha(partida.aviso)
  }

  function empezarDeNuevo(jugadores = juego.iniciales) {
    // Si se está mirando el video, su copia queda hasta que se grabe otro.
    if (grabacion.revision) grabacion.cerrarRevision()
    dispatch({ tipo: 'REINICIAR' })
    dispatch({ tipo: 'CONFIGURAR', jugadores })
  }

  const cerrarDialogo = () => setDialogo(null)
  const abrirBanco = () => setMostrarBanco(true)
  const abrirPreparacion = () => setMostrarPreparacion(true)
  const abrirRepaso = () => setMostrarRepaso(true)

  return (
    <Escenario
      canvasRef={canvasRef}
      videoRef={camara.videoRef}
      fondo={sinCamara ? COLOR_FONDO_SIN_CAMARA : '#000'}
    >
      {diagnostico && (
        <EtiquetaDiagnostico fase={juego.fase} vertical={vertical} videoRef={camara.videoRef} />
      )}

      <RespuestaOperador juego={juego} sinCamara={sinCamara} />

      {grabando && (
        <EtiquetaGrabacion
          pausada={grabacion.estado === 'pausado'}
          tiempoGrabadoMs={grabacion.grabador.tiempoGrabadoMs}
        />
      )}
      {grabando && grabacion.sinMicrofono && <AvisoSinMicrofono />}

      {!abierto && !tapado && !grabacion.buscando && !pedirGiro && (
        <PantallaInicio
          iniciando={camara.iniciando}
          sinCamara={preferencias.sinCamara}
          onSinCamara={(elegido) => cambiarPreferencias({ sinCamara: elegido })}
          onEmpezar={() => abrir()}
          onAbrirBanco={abrirBanco}
          onAbrirPreparacion={abrirPreparacion}
          onRetomar={
            retomar &&
            (() => {
              retomar()
              abrir()
            })
          }
          partidaRapida={
            rapida.detalle
              ? { detalle: rapida.detalle, aviso: rapida.aviso, onJugar: jugarRapida }
              : undefined
          }
        />
      )}

      {abierto && !grabacion.revision && (
        <>
          <BarraInferior
            sinCamara={sinCamara}
            modoEfectos={preferencias.efectos}
            onCambiarEfectos={cambiarEfectos}
            onTV={nubeConfigurada() ? () => setDialogo('tv') : undefined}
            transmitiendo={tv.sala !== null}
            camaraOcupada={camara.cambiando || camara.iniciando}
            onCambiarCamara={camara.cambiar}
            onDetener={
              cortable ? (sinCamara ? () => setDialogo('terminar') : detenerGrabacion) : undefined
            }
          />
          <ControlesDeFase
            juego={juego}
            sinCamara={sinCamara}
            grabando={grabando}
            ocultarIniciar={pedirGiro}
            compu={sinCamara ? tv.compu : null}
            onRevancha={jugarRevancha}
            onRepasar={abrirRepaso}
            dispatch={dispatch}
            opciones={
              <OpcionesPrevias
                sinCamara={sinCamara}
                cambiandoCamara={camara.cambiando}
                onRetomar={retomar}
                onPreparar={abrirPreparacion}
                onCambiarModo={cambiarModo}
              />
            }
          />
        </>
      )}

      {!sinCamara && (
        <MensajesError
          errores={[camara.error, grabacion.errorMicrofono, grabacion.errorGrabacion]}
        />
      )}

      {pedirGiro && (
        <AvisoOrientacion onAbrirBanco={abrirBanco} onAbrirPreparacion={abrirPreparacion} />
      )}

      {grabacion.revision && (
        <PantallaRevision
          video={grabacion.revision}
          partida={
            juego.fase === 'fin'
              ? { onRepasar: abrirRepaso, onRevancha: () => setDialogo('revanchaConVideo') }
              : undefined
          }
          onDescartar={() => setDialogo('descartar')}
        />
      )}

      {mostrarPreparacion && (
        <Preparacion
          onVolver={() => setMostrarPreparacion(false)}
          onAbrirBanco={abrirBanco}
          onConfirmar={(jugadores) => {
            dispatch({ tipo: 'CONFIGURAR', jugadores })
            setMostrarPreparacion(false)
            rapida.releer()
          }}
        />
      )}
      {mostrarRepaso && (
        <Repaso jugadores={juego.jugadores} onVolver={() => setMostrarRepaso(false)} />
      )}
      {mostrarBanco && <Banco onVolver={() => setMostrarBanco(false)} />}

      {dialogo === 'tv' && (
        <DialogoTV
          sala={tv.sala}
          estado={tv.estado}
          detalle={tv.detalle}
          compu={tv.compu}
          onEmpezar={tv.empezar}
          onDetener={tv.detener}
          onCerrar={cerrarDialogo}
        />
      )}
      {dialogo === 'descartar' && (
        <DialogoConfirmacion
          mensaje="¿Descartar este video? Si no lo guardaste, se pierde."
          textoConfirmar="Descartar"
          onCerrar={cerrarDialogo}
          onConfirmar={descartarVideo}
        />
      )}
      {dialogo === 'revanchaConVideo' && (
        <DialogoConfirmacion
          mensaje="¿Ya guardaste el video? Cuando empiece la revancha, se reemplaza por el nuevo."
          textoConfirmar="Jugar revancha"
          onCerrar={cerrarDialogo}
          onConfirmar={jugarRevancha}
        />
      )}
      {avisoRevancha && (
        <DialogoConfirmacion
          mensaje={`No hay preguntas nuevas para la revancha. ${avisoRevancha}`}
          textoConfirmar="Repetir las mismas"
          onCerrar={() => setAvisoRevancha(null)}
          onConfirmar={() => empezarDeNuevo()}
        />
      )}
      {dialogo === 'terminar' && (
        <DialogoConfirmacion
          mensaje="¿Terminar esta partida? Se vuelve a empezar de cero."
          textoConfirmar="Terminar"
          onCerrar={cerrarDialogo}
          onConfirmar={() => dispatch({ tipo: 'REINICIAR' })}
        />
      )}
    </Escenario>
  )
}
