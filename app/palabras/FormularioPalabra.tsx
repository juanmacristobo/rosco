import { useRef, useState, type FormEvent } from 'react'

import { Boton } from '@/app/componentes/ui/Boton'
import { Dialogo } from '@/app/componentes/ui/Dialogo'
import { ESTILO_CAMPO_EN_TARJETA, ESTILO_ETIQUETA } from '@/app/componentes/ui/estilos'
import { SelectorCategorias } from '@/app/componentes/ui/SelectorCategorias'
import { Texto } from '@/app/componentes/ui/Texto'
import { categoriasDe } from '@/app/lib/banco/categorias'
import {
  textoTipo,
  tipoSegun,
  validarEntrada,
  type EntradaBanco,
  type EntradaNueva,
} from '@/app/lib/banco/entradas'

// Crea una palabra o edita una que ya existe. Si empieza con la letra o la contiene
// se resuelve solo, por cómo está escrita.
export function FormularioPalabra({
  letra,
  entrada,
  categorias,
  onGuardar,
  onBorrar,
  onCerrar,
}: {
  letra: string
  // Solo si se edita.
  entrada?: EntradaBanco
  categorias: string[]
  // Devuelve qué falló, o null si se guardó.
  onGuardar: (datos: EntradaNueva, id?: string) => Promise<string | null>
  onBorrar: (entrada: EntradaBanco) => void
  onCerrar: () => void
}) {
  const [respuesta, setRespuesta] = useState(entrada?.respuesta ?? '')
  const [pista, setPista] = useState(entrada?.pista ?? '')
  const [elegidas, setElegidas] = useState(entrada ? categoriasDe(entrada) : [])
  const [error, setError] = useState<string | null>(null)
  const [guardada, setGuardada] = useState<string | null>(null)
  const [guardando, setGuardando] = useState(false)
  const campoRef = useRef<HTMLInputElement>(null)

  // Al editar se respeta el tipo que tenía, si la palabra no cambió.
  const tipo =
    entrada && respuesta.trim() === entrada.respuesta ? entrada.tipo : tipoSegun(letra, respuesta)

  const titulo = entrada ? 'Editar palabra' : `Palabra nueva para la ${letra}`

  async function guardar(event: FormEvent) {
    event.preventDefault()
    if (guardando) return
    setGuardada(null)

    if (!respuesta.trim()) return setError('Escribí la palabra.')
    if (!tipo) return setError(`La palabra tiene que tener la letra ${letra}.`)
    const datos: EntradaNueva = { letra, tipo, pista, respuesta, categorias: elegidas }
    const invalida = validarEntrada(datos)
    if (invalida) return setError(invalida)

    setGuardando(true)
    const fallo = await onGuardar(datos, entrada?.id)
    setGuardando(false)
    setError(fallo)
    if (fallo) return
    if (entrada) return onCerrar()

    // Queda abierto, para cargar varias seguidas.
    setGuardada(respuesta.trim())
    setRespuesta('')
    setPista('')
    campoRef.current?.focus()
  }

  return (
    <Dialogo etiqueta={titulo} anchoMax={520}>
      <form onSubmit={(event) => void guardar(event)} style={{ display: 'grid', gap: 12 }}>
        <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>{titulo}</h2>

        <label>
          <span style={ESTILO_ETIQUETA}>Palabra (la respuesta)</span>
          <input
            ref={campoRef}
            type="text"
            value={respuesta}
            onChange={(event) => setRespuesta(event.target.value)}
            // Al editar no, para que el teclado no tape la pista.
            autoFocus={!entrada}
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            style={ESTILO_CAMPO_EN_TARJETA}
          />
          {tipo && (
            <Texto tono="tenue" style={{ marginTop: 6 }}>
              En el juego se va a leer: “{textoTipo(tipo, letra)}”.
            </Texto>
          )}
        </label>

        <label>
          <span style={ESTILO_ETIQUETA}>Pista (lo que se lee en voz alta)</span>
          <textarea
            value={pista}
            onChange={(event) => setPista(event.target.value)}
            rows={3}
            autoComplete="off"
            style={{ ...ESTILO_CAMPO_EN_TARJETA, resize: 'vertical' }}
          />
        </label>

        <div>
          <span style={ESTILO_ETIQUETA}>Categorías (opcional: ninguna, una o varias)</span>
          <SelectorCategorias
            opciones={categorias}
            elegidas={elegidas}
            onCambiar={setElegidas}
            permitirNueva
          />
        </div>

        {error && (
          <Texto role="alert" tono="error" tamano={15}>
            {error}
          </Texto>
        )}
        {guardada && (
          <Texto role="status" tono="exito" tamano={15}>
            Se agregó “{guardada}”. Podés escribir otra.
          </Texto>
        )}

        <div style={{ display: 'flex', gap: 8 }}>
          <Boton type="submit" variante="claro" disabled={guardando} style={{ flex: 1 }}>
            {guardando ? 'Guardando…' : 'Guardar'}
          </Boton>
          {entrada && (
            <Boton variante="peligro" onClick={() => onBorrar(entrada)}>
              Borrar
            </Boton>
          )}
          <Boton onClick={onCerrar} style={{ flex: 1 }}>
            Cerrar
          </Boton>
        </div>
      </form>
    </Dialogo>
  )
}
