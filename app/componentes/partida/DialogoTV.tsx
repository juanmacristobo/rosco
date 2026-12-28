import { Boton } from '@/app/componentes/ui/Boton'
import { CodigoQR } from '@/app/componentes/ui/CodigoQR'
import { Dialogo } from '@/app/componentes/ui/Dialogo'
import { COLOR } from '@/app/componentes/ui/estilos'
import { Texto } from '@/app/componentes/ui/Texto'
import type { EstadoConexion } from '@/app/lib/nube/canalTV'

const TEXTO_ESTADO: Record<EstadoConexion, string> = {
  conectando: 'Conectando…',
  conectado: 'Transmitiendo',
  desconectado: 'Sin conexión, reintentando…',
}

function Explicacion() {
  return (
    <>
      <Texto tamano={15}>
        En la tele, la compu o una tablet abrí <b>{window.location.host}/tv</b> y poné el código que
        te voy a dar. Se ve el rosco, el reloj y la pista, nunca la respuesta.
      </Texto>
      <Texto tono="tenue" tamano={13}>
        Otra opción: duplicar la pantalla del iPhone con AirPlay (Centro de control → Duplicar
        pantalla), pero se ven también los botones y la respuesta.
      </Texto>
    </>
  )
}

function DatosDeSala({
  sala,
  estado,
  detalle,
}: {
  sala: string
  estado: EstadoConexion
  detalle: string | null
}) {
  const url = `${window.location.origin}/tv?sala=${sala}`
  const conectado = estado === 'conectado'

  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 16,
      }}
    >
      <CodigoQR url={url} descripcion="Código QR para abrir la tele" lado={170} />
      <div style={{ display: 'grid', gap: 4 }}>
        <span style={{ color: COLOR.textoSuave, fontSize: 14 }}>Código de la sala</span>
        <span style={{ fontSize: 52, fontWeight: 800, letterSpacing: 8 }}>{sala}</span>
        <span style={{ color: COLOR.textoSuave, fontSize: 13, wordBreak: 'break-all' }}>{url}</span>
        <span
          role="status"
          style={{
            color: conectado ? COLOR.verde : COLOR.naranja,
            fontSize: 15,
            fontWeight: 700,
          }}
        >
          {TEXTO_ESTADO[estado]}
        </span>
        {detalle && !conectado && (
          <span style={{ color: COLOR.peligro, fontSize: 13 }}>{detalle}</span>
        )}
      </div>
    </div>
  )
}

export function DialogoTV({
  sala,
  estado,
  detalle,
  onEmpezar,
  onDetener,
  onCerrar,
}: {
  // null si no se está transmitiendo.
  sala: string | null
  estado: EstadoConexion
  detalle: string | null
  onEmpezar: () => void
  onDetener: () => void
  onCerrar: () => void
}) {
  return (
    <Dialogo etiqueta="Modo TV" titulo="Ver el rosco en la tele" anchoMax={560}>
      {sala ? <DatosDeSala sala={sala} estado={estado} detalle={detalle} /> : <Explicacion />}
      <div style={{ display: 'flex', gap: 8 }}>
        {sala ? (
          <>
            <Boton variante="peligro" onClick={onDetener} style={{ flex: 1 }}>
              Dejar de transmitir
            </Boton>
            <Boton variante="claro" onClick={onCerrar} style={{ flex: 1 }}>
              Listo
            </Boton>
          </>
        ) : (
          <>
            <Boton variante="claro" onClick={onEmpezar} style={{ flex: 1 }}>
              Empezar a transmitir
            </Boton>
            <Boton onClick={onCerrar} style={{ flex: 1 }}>
              Cerrar
            </Boton>
          </>
        )}
      </div>
    </Dialogo>
  )
}
