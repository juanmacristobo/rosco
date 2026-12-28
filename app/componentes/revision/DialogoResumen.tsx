import { useEffect, useState } from 'react'

import { Boton, estiloBoton } from '@/app/componentes/ui/Boton'
import { Dialogo } from '@/app/componentes/ui/Dialogo'
import { COLOR } from '@/app/componentes/ui/estilos'
import { Texto } from '@/app/componentes/ui/Texto'
import { compartirArchivo, sePuedeCompartir } from '@/app/lib/archivos'
import type { TrabajoResumen } from '@/app/lib/grabacion/clipResumen'
import { extensionDe } from '@/app/lib/grabacion/formatoVideo'

type Estado =
  | { tipo: 'armando'; hechoMs: number; totalMs: number }
  | { tipo: 'listo'; archivo: File; url: string }
  | { tipo: 'error'; mensaje: string }

function Progreso({ hechoMs, totalMs }: { hechoMs: number; totalMs: number }) {
  const porcentaje = totalMs > 0 ? Math.min(100, (hechoMs / totalMs) * 100) : 0
  return (
    <>
      <Texto tamano={15}>
        Armando el clip con los errores, los pasapalabras y el final. Tarda lo mismo que dura el
        resumen: dejá la pantalla prendida y la app abierta.
      </Texto>
      <div
        style={{
          height: 10,
          borderRadius: 5,
          background: 'rgba(255, 255, 255, 0.15)',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            height: '100%',
            width: `${porcentaje}%`,
            background: COLOR.verde,
            transition: 'width 0.2s linear',
          }}
        />
      </div>
      <Texto>
        {totalMs > 0
          ? `${Math.floor(hechoMs / 1000)} de ${Math.round(totalMs / 1000)} segundos`
          : 'Preparando…'}
      </Texto>
    </>
  )
}

function BotonGuardar({ archivo, url }: { archivo: File; url: string }) {
  if (sePuedeCompartir(archivo)) {
    return (
      <Boton
        variante="claro"
        onClick={() => compartirArchivo(archivo, 'Resumen del Rosco')}
        style={{ flex: 1 }}
      >
        Compartir
      </Boton>
    )
  }
  return (
    <a
      href={url}
      download={archivo.name}
      style={{
        ...estiloBoton('claro'),
        flex: 1,
        display: 'grid',
        placeItems: 'center',
        textDecoration: 'none',
      }}
    >
      Descargar
    </a>
  )
}

// El trabajo arranca en el toque de "Hacer resumen" (iOS necesita ese toque
// para reproducir el video con sonido); acá solo se muestra el avance.
export function DialogoResumen({
  trabajo,
  onCerrar,
}: {
  trabajo: TrabajoResumen
  onCerrar: () => void
}) {
  const [estado, setEstado] = useState<Estado>({ tipo: 'armando', hechoMs: 0, totalMs: 0 })

  useEffect(() => {
    let activo = true
    let url: string | null = null
    trabajo.alProgresar((hechoMs, totalMs) => {
      if (activo) setEstado({ tipo: 'armando', hechoMs, totalMs })
    })
    trabajo.promesa
      .then(({ blob, mimeType }) => {
        if (!activo) return
        const fecha = new Date().toISOString().slice(0, 10)
        const nombre = `rosco-resumen-${fecha}.${extensionDe(mimeType)}`
        const archivo = new File([blob], nombre, { type: mimeType })
        url = URL.createObjectURL(blob)
        setEstado({ tipo: 'listo', archivo, url })
      })
      .catch((error: unknown) => {
        if (!activo) return
        const mensaje = error instanceof Error ? error.message : 'No se pudo armar el resumen.'
        setEstado({ tipo: 'error', mensaje })
      })
    return () => {
      activo = false
      trabajo.cancelar()
      if (url) URL.revokeObjectURL(url)
    }
  }, [trabajo])

  return (
    <Dialogo etiqueta="Resumen" titulo="Resumen para compartir" anchoMax={640}>
      {estado.tipo === 'armando' && <Progreso {...estado} />}
      {estado.tipo === 'listo' && (
        <video
          controls
          playsInline
          src={estado.url}
          style={{ width: '100%', maxHeight: '50vh', borderRadius: 10, background: '#000' }}
        />
      )}
      {estado.tipo === 'error' && (
        <Texto role="alert" tono="error" tamano={15}>
          No se pudo armar el resumen: {estado.mensaje}
        </Texto>
      )}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {estado.tipo === 'listo' && <BotonGuardar archivo={estado.archivo} url={estado.url} />}
        <Boton onClick={onCerrar} style={{ flex: 1 }}>
          {estado.tipo === 'armando' ? 'Cancelar' : 'Cerrar'}
        </Boton>
      </div>
    </Dialogo>
  )
}
