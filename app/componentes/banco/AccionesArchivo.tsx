import { useRef, type ChangeEvent } from 'react'

import { Boton } from '@/app/componentes/ui/Boton'
import { ESTILO_FILA } from '@/app/componentes/ui/estilos'
import { exportarBanco } from '@/app/lib/banco/archivos'
import type { EntradaBanco } from '@/app/lib/banco/entradas'

export function AccionesArchivo({
  entradas,
  ocupado,
  onImportar,
  onCargarEjemplo,
}: {
  entradas: EntradaBanco[]
  ocupado: boolean
  onImportar: (archivos: File[]) => Promise<void>
  onCargarEjemplo: () => Promise<void>
}) {
  const inputRef = useRef<HTMLInputElement>(null)

  function alElegirArchivos(event: ChangeEvent<HTMLInputElement>) {
    const archivos = Array.from(event.target.files ?? [])
    // Vacío, para poder elegir el mismo archivo otra vez.
    event.target.value = ''
    if (archivos.length > 0) void onImportar(archivos)
  }

  return (
    <div style={ESTILO_FILA}>
      <input
        ref={inputRef}
        type="file"
        accept=".json,application/json"
        multiple
        onChange={alElegirArchivos}
        style={{ display: 'none' }}
      />
      <Boton
        onClick={() => inputRef.current?.click()}
        disabled={ocupado}
        style={{ flex: '1 1 150px' }}
      >
        Importar JSON
      </Boton>
      <Boton
        onClick={() => exportarBanco(entradas)}
        disabled={ocupado}
        style={{ flex: '1 1 150px' }}
      >
        Exportar JSON
      </Boton>
      <Boton
        onClick={() => void onCargarEjemplo()}
        disabled={ocupado}
        style={{ flex: '1 1 100%' }}
      >
        Cargar banco de ejemplo
      </Boton>
    </div>
  )
}
