import type { ReactNode } from 'react'

import type { ModoEfectos } from '@/app/lib/preferencias'

function Icono({ children }: { children: ReactNode }) {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  )
}

const PARLANTE = <path d="M4 9h4l5-4v14l-5-4H4z" />

const DIBUJO_EFECTOS: Record<ModoEfectos, ReactNode> = {
  parlanteYVideo: (
    <>
      {PARLANTE}
      <path d="M16.5 8.5a5 5 0 0 1 0 7" />
      <path d="M19 6a8.5 8.5 0 0 1 0 12" />
    </>
  ),
  // Cámara de video: los efectos quedan solo en la grabación.
  soloVideo: (
    <>
      <rect x="3" y="6.5" width="12" height="11" rx="2" />
      <path d="M15 10.5l6-3.5v10l-6-3.5z" />
    </>
  ),
  apagados: (
    <>
      {PARLANTE}
      <path d="M17 9.5l5 5M22 9.5l-5 5" />
    </>
  ),
}

export function IconoEfectos({ modo }: { modo: ModoEfectos }) {
  return <Icono>{DIBUJO_EFECTOS[modo]}</Icono>
}

export function IconoTV() {
  return (
    <Icono>
      <rect x="3" y="5" width="18" height="12" rx="2" />
      <path d="M8 21h8M12 17v4" />
    </Icono>
  )
}

export function IconoCambiarCamara() {
  return (
    <Icono>
      <path d="M4 8h3l2-2.5h6L17 8h3v11H4z" />
      <path d="M9.5 13a2.5 2.5 0 0 1 4.5-1.5M14.5 14a2.5 2.5 0 0 1-4.5 1.5" />
      <path d="M14 10v1.5h-1.5M10 17v-1.5h1.5" />
    </Icono>
  )
}
