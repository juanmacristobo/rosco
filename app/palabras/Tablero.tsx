'use client'

import Link from 'next/link'
import { useState } from 'react'

import { AvisoBanco } from '@/app/componentes/banco/AvisoBanco'
import { SeccionNube } from '@/app/componentes/banco/SeccionNube'
import { Boton, estiloBoton } from '@/app/componentes/ui/Boton'
import { DialogoConfirmacion } from '@/app/componentes/ui/DialogoConfirmacion'
import { COLOR, ESTILO_FILA } from '@/app/componentes/ui/estilos'
import { Tarjeta } from '@/app/componentes/ui/Tarjeta'
import { Texto } from '@/app/componentes/ui/Texto'
import { categoriasDe, tieneCategoria } from '@/app/lib/banco/categorias'
import type { EntradaBanco } from '@/app/lib/banco/entradas'
import { leerSesion } from '@/app/lib/nube/sesion'
import { nubeConfigurada } from '@/app/lib/nube/supabase'
import { BarraSeleccion } from './BarraSeleccion'
import { Columna } from './Columna'
import { FormularioPalabra } from './FormularioPalabra'
import { NuevaCategoria } from './NuevaCategoria'
import { TiraLetras } from './TiraLetras'
import { useTablero } from './useTablero'

const margen = (lado: string, minimo: number) =>
  `calc(env(safe-area-inset-${lado}, 0px) + ${minimo}px)`

// Las palabras de cada letra: crearlas, cambiarlas y, si hay categorías, repartirlas
// en columnas arrastrándolas o tocándolas.
export default function Tablero() {
  const tablero = useTablero()
  const { entradas, categorias } = tablero
  const hayCategorias = categorias.length > 0
  const [letra, setLetra] = useState('A')
  const [elegidas, setElegidas] = useState<ReadonlySet<string>>(new Set())
  // La palabra que se está creando o editando.
  const [formulario, setFormulario] = useState<'nueva' | EntradaBanco | null>(null)
  const [palabraABorrar, setPalabraABorrar] = useState<EntradaBanco | null>(null)
  // Las categorías que se pidió borrar, a la espera de la confirmación.
  const [aBorrar, setABorrar] = useState<string[] | null>(null)

  const deLaLetra = entradas
    .filter((entrada) => entrada.letra === letra)
    .sort((a, b) => a.respuesta.localeCompare(b.respuesta, 'es'))
  const seleccion = deLaLetra.filter((entrada) => elegidas.has(entrada.id))

  const enCategoria = (categoria: string) => (entrada: EntradaBanco) =>
    tieneCategoria(entrada, categoria)

  function elegirLetra(nueva: string) {
    setLetra(nueva)
    setElegidas(new Set())
    // Si se está creando una palabra, se sigue con la letra nueva.
    if (formulario !== 'nueva') setFormulario(null)
  }

  function abrirFormulario(cual: 'nueva' | EntradaBanco) {
    setFormulario(cual)
    setElegidas(new Set())
  }

  function alternar(id: string) {
    const nuevas = new Set(elegidas)
    if (!nuevas.delete(id)) nuevas.add(id)
    setElegidas(nuevas)
  }

  // Si la que se arrastra está elegida, van todas las elegidas.
  function soltar(id: string, desde: string | null, hasta: string | null) {
    if (desde === hasta) return
    tablero.mover(elegidas.has(id) ? elegidas : new Set([id]), desde, hasta)
    setElegidas(new Set())
  }

  const comunes = { elegidas, onAlternar: alternar }

  return (
    <main
      style={{
        minHeight: '100dvh',
        boxSizing: 'border-box',
        display: 'grid',
        gap: 16,
        alignContent: 'start',
        padding: `${margen('top', 16)} ${margen('right', 16)} ${margen('bottom', 24)} ${margen('left', 16)}`,
        background: COLOR.fondo,
        color: COLOR.texto,
      }}
    >
      <header style={{ ...ESTILO_FILA, alignItems: 'center' }}>
        <h1 style={{ flex: 1, minWidth: 200, margin: 0, fontSize: 24 }}>Palabras del Rosco</h1>
        {tablero.deshacer && <Boton onClick={tablero.deshacer}>Deshacer</Boton>}
        <Link href="/" style={{ ...estiloBoton('oscuro'), display: 'grid', placeItems: 'center' }}>
          Volver al juego
        </Link>
      </header>

      {tablero.aviso && <AvisoBanco aviso={tablero.aviso} />}

      {nubeConfigurada() && !leerSesion() && (
        <Texto tamano={15} style={{ color: COLOR.naranja }}>
          No entraste como dueño: lo que cambies queda solo en este dispositivo. Entrá más abajo,
          en &quot;Banco en la nube&quot;, para que llegue a los demás.
        </Texto>
      )}

      {tablero.cargando ? (
        <Texto tamano={16}>Cargando palabras…</Texto>
      ) : (
        <>
          <Tarjeta titulo="1. Elegí una letra">
            <TiraLetras
              entradas={entradas}
              conCategorias={hayCategorias}
              elegida={letra}
              onElegir={elegirLetra}
            />
          </Tarjeta>

          <Tarjeta titulo={`2. Palabras de la ${letra} (${deLaLetra.length})`}>
            {formulario ? (
              <FormularioPalabra
                key={formulario === 'nueva' ? `nueva-${letra}` : formulario.id}
                letra={letra}
                entrada={formulario === 'nueva' ? undefined : formulario}
                categorias={categorias}
                onGuardar={tablero.guardarPalabra}
                onCerrar={() => setFormulario(null)}
              />
            ) : (
              <Boton
                variante="claro"
                onClick={() => abrirFormulario('nueva')}
                style={{ justifySelf: 'start' }}
              >
                + Crear palabra con {letra}
              </Boton>
            )}
            <Texto tamano={15}>
              Tocá una palabra para ver su pista, sus categorías, editarla o borrarla.
              {hayCategorias && ' También la podés arrastrar a otra categoría.'}
            </Texto>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: hayCategorias
                  ? 'repeat(auto-fill, minmax(min(100%, 260px), 1fr))'
                  : '1fr',
                gap: 12,
              }}
            >
              <Columna
                {...comunes}
                categoria={null}
                titulo={hayCategorias ? 'Sin categoría' : undefined}
                entradas={deLaLetra.filter((entrada) => categoriasDe(entrada).length === 0)}
                onSoltar={soltar}
              />
              {categorias.map((categoria) => (
                <Columna
                  {...comunes}
                  key={categoria}
                  categoria={categoria}
                  titulo={categoria}
                  total={entradas.filter(enCategoria(categoria)).length}
                  entradas={deLaLetra.filter(enCategoria(categoria))}
                  onSoltar={soltar}
                  onBorrar={() => setABorrar([categoria])}
                />
              ))}
            </div>
          </Tarjeta>

          <Tarjeta titulo="3. Categorías (opcional)">
            <Texto tamano={15}>
              Sirven para jugar solo con un tema, por ejemplo Música. Al crear una aparece arriba,
              al lado de las palabras. Si no usás ninguna, se juega con todas.
            </Texto>
            <NuevaCategoria onCrear={tablero.crear} />
            {hayCategorias && (
              <Boton
                variante="peligro"
                onClick={() => setABorrar(categorias)}
                style={{ justifySelf: 'start' }}
              >
                Borrar todas las categorías
              </Boton>
            )}
          </Tarjeta>
        </>
      )}

      <SeccionNube onSincronizado={tablero.recargar} />

      {seleccion.length > 0 && (
        <BarraSeleccion
          seleccion={seleccion}
          categorias={categorias}
          onAlternar={(categoria) => tablero.alternar(seleccion, categoria)}
          onEditar={abrirFormulario}
          onBorrar={setPalabraABorrar}
          onCancelar={() => setElegidas(new Set())}
        />
      )}

      {palabraABorrar && (
        <DialogoConfirmacion
          mensaje={`¿Borrar la palabra "${palabraABorrar.respuesta}" y su pista?`}
          textoConfirmar="Borrar"
          onCerrar={() => setPalabraABorrar(null)}
          onConfirmar={() => {
            setElegidas(new Set())
            tablero.borrarPalabra(palabraABorrar)
          }}
        />
      )}

      {aBorrar && (
        <DialogoConfirmacion
          mensaje={
            aBorrar.length === 1
              ? `¿Borrar la categoría "${aBorrar[0]}"? Las palabras no se borran.`
              : `¿Borrar las ${aBorrar.length} categorías? Las palabras no se borran: quedan todas sin categoría.`
          }
          textoConfirmar="Borrar"
          onCerrar={() => setABorrar(null)}
          onConfirmar={() => tablero.borrarCategorias(aBorrar)}
        />
      )}
    </main>
  )
}
