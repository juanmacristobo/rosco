import { Boton } from '@/app/componentes/ui/Boton'

// Botón cuadrado con un símbolo. La etiqueta dice qué hace.
export function BotonIcono({
  icono,
  etiqueta,
  peligro = false,
  disabled,
  onClick,
}: {
  icono: string
  etiqueta: string
  peligro?: boolean
  disabled?: boolean
  onClick: () => void
}) {
  return (
    <Boton
      variante={peligro ? 'peligro' : 'oscuro'}
      aria-label={etiqueta}
      disabled={disabled}
      onClick={onClick}
      style={{ minWidth: 44, minHeight: 44, padding: 0, fontSize: 18 }}
    >
      {icono}
    </Boton>
  )
}
