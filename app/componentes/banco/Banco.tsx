import Link from 'next/link'
import { useState } from 'react'

import { Boton, estiloBoton } from '@/app/componentes/ui/Boton'
import { DialogoConfirmacion } from '@/app/componentes/ui/DialogoConfirmacion'
import { Panel } from '@/app/componentes/ui/Panel'
import { Texto } from '@/app/componentes/ui/Texto'
import { useBanco } from '@/app/hooks/useBanco'
import { categoriasDe, filtroPorCategorias, listarCategorias } from '@/app/lib/banco/categorias'
import { crearEntrada, type EntradaBanco, type EntradaNueva } from '@/app/lib/banco/entradas'
import { contar } from '@/app/lib/formato'
import { borrarPropuesta, type Propuesta } from '@/app/lib/nube/propuestas'
import { leerSesion } from '@/app/lib/nube/sesion'
import { AccionesArchivo } from './AccionesArchivo'
import { AvisoBanco } from './AvisoBanco'
import { FiltroCategorias } from './FiltroCategorias'
import { FormularioEntrada, type Borrador } from './FormularioEntrada'
import { GrillaLetras } from './GrillaLetras'
import { ListaEntradas } from './ListaEntradas'
import { SeccionNube } from './SeccionNube'
import { SeccionPropuestas } from './SeccionPropuestas'

function textoGuardada({ id, propuestaId }: Borrador): string {
  if (propuestaId) return 'Pregunta del amigo sumada al banco.'
  return id ? 'Entrada actualizada.' : 'Entrada agregada.'
}

export function Banco({ onVolver }: { onVolver: () => void }) {
  const banco = useBanco()
  const { aviso, setAviso } = banco
  // null: se ve la grilla con todas las letras.
  const [letra, setLetra] = useState<string | null>(null)
  const [filtro, setFiltro] = useState<string[]>([])
  const [borrador, setBorrador] = useState<Borrador | null>(null)
  const [aBorrar, setABorrar] = useState<EntradaBanco | null>(null)
  // Cambia al sumar una propuesta, para volver a bajar la lista.
  const [versionPropuestas, setVersionPropuestas] = useState(0)

  const entradas = banco.entradas ?? []
  const visibles = entradas.filter(filtroPorCategorias(filtro))
  const deLaLetra = visibles.filter((entrada) => entrada.letra === letra)

  function elegirLetra(nueva: string | null) {
    setLetra(nueva)
    abrirBorrador(null)
  }

  function abrirBorrador(nuevo: Borrador | null) {
    setBorrador(nuevo)
    setAviso(null)
  }

  function revisarPropuesta(propuesta: Propuesta) {
    setLetra(propuesta.letra)
    setFiltro([])
    abrirBorrador({ propuestaId: propuesta.id, datos: propuesta })
  }

  async function guardar(guardado: Borrador, datos: EntradaNueva): Promise<string | null> {
    const error = await banco.guardar(crearEntrada(datos, guardado.id))
    if (error) return error

    setBorrador(null)
    setAviso({ tipo: 'ok', lineas: [textoGuardada(guardado)] })
    if (guardado.propuestaId) {
      void borrarPropuesta(guardado.propuestaId).then(() =>
        setVersionPropuestas((version) => version + 1)
      )
    }
    return null
  }

  function borrar(entrada: EntradaBanco) {
    if (borrador?.id === entrada.id) setBorrador(null)
    void banco.borrar(entrada)
  }

  function contenido() {
    if (banco.entradas === null) return <Texto tamano={16}>Cargando banco…</Texto>

    if (letra === null) {
      return (
        <>
          <GrillaLetras entradas={visibles} onElegir={elegirLetra}>
            {listarCategorias(entradas).length > 0 && (
              <FiltroCategorias entradas={entradas} elegidas={filtro} onCambiar={setFiltro} />
            )}
          </GrillaLetras>
          <Link
            href="/palabras"
            style={{ ...estiloBoton('claro'), display: 'grid', placeItems: 'center' }}
          >
            Crear y acomodar palabras
          </Link>
          {leerSesion() && (
            <Link
              href="/elegir"
              style={{ ...estiloBoton('oscuro'), display: 'grid', placeItems: 'center' }}
            >
              Elegir preguntas nuevas
            </Link>
          )}
          {aviso && <AvisoBanco aviso={aviso} />}
          <AccionesArchivo
            entradas={entradas}
            ocupado={banco.ocupado}
            onImportar={banco.importar}
            onCargarEjemplo={banco.cargarEjemplo}
          />
          <SeccionNube onSincronizado={banco.recargar} />
          <SeccionPropuestas key={versionPropuestas} onRevisar={revisarPropuesta} />
        </>
      )
    }

    return (
      <>
        <Texto tamano={15}>
          {contar(deLaLetra.length, 'opción', 'opciones')} para la letra {letra}.
        </Texto>
        {aviso && <AvisoBanco aviso={aviso} />}
        {borrador ? (
          <FormularioEntrada
            key={borrador.id ?? borrador.propuestaId}
            borrador={borrador}
            categorias={listarCategorias(entradas)}
            onGuardar={(datos) => guardar(borrador, datos)}
            onCancelar={() => setBorrador(null)}
          />
        ) : (
          <Boton
            variante="claro"
            onClick={() =>
              abrirBorrador({
                datos: { letra, tipo: 'empieza', pista: '', respuesta: '', categorias: filtro },
              })
            }
          >
            Agregar opción
          </Boton>
        )}
        <ListaEntradas
          letra={letra}
          entradas={deLaLetra}
          onEditar={(entrada) =>
            abrirBorrador({
              id: entrada.id,
              datos: { ...entrada, categorias: categoriasDe(entrada) },
            })
          }
          onBorrar={setABorrar}
        />
      </>
    )
  }

  return (
    <>
      <Panel
        titulo={letra ? `Letra ${letra}` : 'Banco de palabras'}
        capa={30}
        izquierda={
          letra && (
            <Boton onClick={() => elegirLetra(null)} style={{ minHeight: 40, fontSize: 15 }}>
              ← Letras
            </Boton>
          )
        }
        onVolver={onVolver}
      >
        {contenido()}
      </Panel>

      {aBorrar && (
        <DialogoConfirmacion
          mensaje={`¿Borrar la entrada "${aBorrar.respuesta}" de la letra ${aBorrar.letra}?`}
          textoConfirmar="Borrar"
          onCerrar={() => setABorrar(null)}
          onConfirmar={() => borrar(aBorrar)}
        />
      )}
    </>
  )
}
