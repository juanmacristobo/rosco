'use client'

import Link from 'next/link'
import { useState } from 'react'

import { AvisoBanco } from '@/app/componentes/banco/AvisoBanco'
import { SeccionNube } from '@/app/componentes/banco/SeccionNube'
import { Boton, estiloBoton } from '@/app/componentes/ui/Boton'
import { DialogoConfirmacion } from '@/app/componentes/ui/DialogoConfirmacion'
import { COLOR, ESTILO_FILA } from '@/app/componentes/ui/estilos'
import { Texto } from '@/app/componentes/ui/Texto'
import { categoriasDe } from '@/app/lib/banco/categorias'
import type { EntradaBanco } from '@/app/lib/banco/entradas'
import { contar, normalizar } from '@/app/lib/formato'
import { leerSesion } from '@/app/lib/nube/sesion'
import { nubeConfigurada } from '@/app/lib/nube/supabase'
import { BarraSeleccion } from './BarraSeleccion'
import { Columna } from './Columna'
import { NuevaCategoria } from './NuevaCategoria'
import { TiraLetras } from './TiraLetras'
import { useTablero } from './useTablero'

const margen = (lado: string, minimo: number) =>
  `calc(env(safe-area-inset-${lado}, 0px) + ${minimo}px)`

// Las palabras de una letra repartidas en columnas, una por categoría. Se mueven
// arrastrándolas, o tocándolas y eligiendo a dónde van.
export default function Tablero() {
  const tablero = useTablero()
  const { entradas, categorias } = tablero
  const [letra, setLetra] = useState('A')
  const [elegidas, setElegidas] = useState<ReadonlySet<string>>(new Set())
  // Las categorías que se pidió borrar, a la espera de la confirmación.
  const [aBorrar, setABorrar] = useState<string[] | null>(null)

  const deLaLetra = entradas
    .filter((entrada) => entrada.letra === letra)
    .sort((a, b) => a.respuesta.localeCompare(b.respuesta, 'es'))
  const seleccion = deLaLetra.filter((entrada) => elegidas.has(entrada.id))

  const enCategoria = (categoria: string) => (entrada: EntradaBanco) =>
    categoriasDe(entrada).some((una) => normalizar(una) === normalizar(categoria))

  function elegirLetra(nueva: string) {
    setLetra(nueva)
    setElegidas(new Set())
  }

  function alternar(id: string) {
    const nuevas = new Set(elegidas)
    if (!nuevas.delete(id)) nuevas.add(id)
    setElegidas(nuevas)
  }

  function mover(ids: ReadonlySet<string>, categoria: string | null) {
    tablero.mover(ids, categoria)
    setElegidas(new Set())
  }

  // Si la que se arrastra está elegida, van todas las elegidas.
  function soltar(id: string, categoria: string | null) {
    mover(elegidas.has(id) ? elegidas : new Set([id]), categoria)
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
        <h1 style={{ flex: 1, minWidth: 200, margin: 0, fontSize: 24 }}>Acomodar palabras</h1>
        {tablero.deshacer && <Boton onClick={tablero.deshacer}>Deshacer</Boton>}
        <Link href="/" style={{ ...estiloBoton('oscuro'), display: 'grid', placeItems: 'center' }}>
          Volver al juego
        </Link>
      </header>

      {tablero.aviso && <AvisoBanco aviso={tablero.aviso} />}

      {nubeConfigurada() && !leerSesion() && (
        <Texto tamano={15} style={{ color: COLOR.naranja }}>
          No entraste como dueño: lo que acomodes queda solo en este dispositivo. Entrá más abajo,
          en &quot;Banco en la nube&quot;, para que llegue a los demás.
        </Texto>
      )}

      {tablero.cargando ? (
        <Texto tamano={16}>Cargando palabras…</Texto>
      ) : (
        <>
          <TiraLetras
            entradas={entradas}
            conCategorias={categorias.length > 0}
            elegida={letra}
            onElegir={elegirLetra}
          />

          <Texto tamano={15}>
            {contar(deLaLetra.length, 'palabra', 'palabras')} con la {letra}. Arrastralas a una
            categoría, o tocá una o varias y elegí a dónde van.
          </Texto>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 260px), 1fr))',
              gap: 12,
              alignItems: 'stretch',
            }}
          >
            <Columna
              {...comunes}
              titulo="Sin categoría"
              entradas={deLaLetra.filter((entrada) => categoriasDe(entrada).length === 0)}
              onSoltar={(id) => soltar(id, null)}
            />
            {categorias.map((categoria) => (
              <Columna
                {...comunes}
                key={categoria}
                titulo={categoria}
                total={entradas.filter(enCategoria(categoria)).length}
                entradas={deLaLetra.filter(enCategoria(categoria))}
                onSoltar={(id) => soltar(id, categoria)}
                onBorrar={() => setABorrar([categoria])}
              />
            ))}
            <NuevaCategoria onCrear={tablero.crear} />
          </div>

          {categorias.length > 0 && (
            <Boton
              variante="peligro"
              onClick={() => setABorrar(categorias)}
              style={{ justifySelf: 'start' }}
            >
              Borrar todas las categorías
            </Boton>
          )}
        </>
      )}

      <SeccionNube onSincronizado={tablero.recargar} />

      {seleccion.length > 0 && (
        <BarraSeleccion
          seleccion={seleccion}
          categorias={categorias}
          onMover={(categoria) => mover(elegidas, categoria)}
          onCancelar={() => setElegidas(new Set())}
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
