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
  // Solo mientras se seleccionan varias; pueden ser de distintas letras.
  const [elegidas, setElegidas] = useState<ReadonlySet<string> | null>(null)
  // La palabra que se está creando o editando.
  const [formulario, setFormulario] = useState<'nueva' | EntradaBanco | null>(null)
  const [palabraABorrar, setPalabraABorrar] = useState<EntradaBanco | null>(null)
  // Las categorías que se pidió borrar, a la espera de la confirmación.
  const [aBorrar, setABorrar] = useState<string[] | null>(null)

  const deLaLetra = entradas
    .filter((entrada) => entrada.letra === letra)
    .sort((a, b) => a.respuesta.localeCompare(b.respuesta, 'es'))

  const seleccion = entradas.filter((entrada) => elegidas?.has(entrada.id))

  const enCategoria = (categoria: string) => (entrada: EntradaBanco) =>
    tieneCategoria(entrada, categoria)

  // Tocar una palabra la abre; si se están seleccionando varias, la suma o la saca.
  function tocar(entrada: EntradaBanco) {
    if (!elegidas) {
      setFormulario(entrada)
      return
    }
    const nuevas = new Set(elegidas)
    if (!nuevas.delete(entrada.id)) nuevas.add(entrada.id)
    setElegidas(nuevas)
  }

  // Si la que se arrastra está elegida, van todas las elegidas.
  function soltar(id: string, desde: string | null, hasta: string | null) {
    if (desde === hasta) return
    tablero.mover(elegidas?.has(id) ? elegidas : new Set([id]), desde, hasta)
  }

  const comunes = { elegidas, onTocar: tocar }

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
              onElegir={setLetra}
            />
          </Tarjeta>

          <Tarjeta titulo={`2. Palabras de la ${letra} (${deLaLetra.length})`}>
            <div style={ESTILO_FILA}>
              <Boton variante="claro" onClick={() => setFormulario('nueva')}>
                + Crear palabra con {letra}
              </Boton>
              {hayCategorias && !elegidas && (
                <Boton onClick={() => setElegidas(new Set())}>Seleccionar varias</Boton>
              )}
            </div>
            <Texto tamano={15}>
              {elegidas
                ? 'Tocá las palabras que quieras juntar y elegí la categoría abajo. Podés cambiar de letra.'
                : 'Tocá una palabra para ver su pista y editarla.'}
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

      {elegidas && (
        <BarraSeleccion
          seleccion={seleccion}
          categorias={categorias}
          onAlternar={(categoria) => tablero.alternar(seleccion, categoria)}
          onListo={() => setElegidas(null)}
        />
      )}

      {formulario && (
        <FormularioPalabra
          letra={letra}
          entrada={formulario === 'nueva' ? undefined : formulario}
          categorias={categorias}
          onGuardar={tablero.guardarPalabra}
          onBorrar={setPalabraABorrar}
          onCerrar={() => setFormulario(null)}
        />
      )}

      {palabraABorrar && (
        <DialogoConfirmacion
          mensaje={`¿Borrar la palabra "${palabraABorrar.respuesta}" y su pista?`}
          textoConfirmar="Borrar"
          onCerrar={() => setPalabraABorrar(null)}
          onConfirmar={() => {
            setFormulario(null)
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
