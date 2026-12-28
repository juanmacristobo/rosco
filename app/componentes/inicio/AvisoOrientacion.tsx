import { BotonFlotante } from '@/app/componentes/ui/BotonFlotante'

export function AvisoOrientacion({
  onAbrirBanco,
  onAbrirPreparacion,
}: {
  onAbrirBanco: () => void
  onAbrirPreparacion: () => void
}) {
  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 10,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 20,
        padding: 24,
        background: 'rgba(0, 0, 0, 0.9)',
        color: '#fff',
        fontSize: 24,
        fontWeight: 700,
        textAlign: 'center',
      }}
    >
      <p style={{ margin: 0 }}>Girá el teléfono a horizontal</p>
      <BotonFlotante variante="opcion" onClick={onAbrirBanco}>
        Banco de palabras
      </BotonFlotante>
      <BotonFlotante variante="opcion" onClick={onAbrirPreparacion}>
        Preparar partida
      </BotonFlotante>
    </div>
  )
}
