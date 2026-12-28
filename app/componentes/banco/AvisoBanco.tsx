import { COLOR } from '@/app/componentes/ui/estilos'
import type { Aviso } from '@/app/hooks/useBanco'

export function AvisoBanco({ aviso }: { aviso: Aviso }) {
  const esError = aviso.tipo === 'error'
  const rgb = esError ? '255, 69, 58' : '48, 209, 88'

  return (
    <div
      role={esError ? 'alert' : 'status'}
      style={{
        display: 'grid',
        gap: 4,
        padding: '10px 14px',
        border: `1px solid rgba(${rgb}, 0.5)`,
        borderRadius: 10,
        background: `rgba(${rgb}, 0.14)`,
        color: COLOR.texto,
        fontSize: 15,
        lineHeight: 1.4,
      }}
    >
      {aviso.lineas.map((linea, indice) => (
        <p key={indice} style={{ margin: 0 }}>
          {linea}
        </p>
      ))}
    </div>
  )
}
