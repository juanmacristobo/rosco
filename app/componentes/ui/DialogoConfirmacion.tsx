import { Boton } from './Boton'
import { Dialogo } from './Dialogo'
import { Texto } from './Texto'

// Reemplaza a window.confirm: en iOS Safari el cartel nativo puede no aparecer
// o trabar los toques después de rotar.
export function DialogoConfirmacion({
  mensaje,
  textoConfirmar,
  onConfirmar,
  onCerrar,
}: {
  mensaje: string
  textoConfirmar: string
  onConfirmar: () => void
  // Se llama siempre, se haya confirmado o no.
  onCerrar: () => void
}) {
  return (
    <Dialogo rol="alertdialog" etiqueta={mensaje} onTocarFondo={onCerrar}>
      <Texto tono="normal" tamano={17}>
        {mensaje}
      </Texto>
      <div style={{ display: 'flex', gap: 10 }}>
        <Boton onClick={onCerrar} style={{ flex: 1 }}>
          Cancelar
        </Boton>
        <Boton
          variante="alerta"
          onClick={() => {
            onCerrar()
            onConfirmar()
          }}
          style={{ flex: 1 }}
        >
          {textoConfirmar}
        </Boton>
      </div>
    </Dialogo>
  )
}
