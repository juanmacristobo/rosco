import { useEffect, useState } from 'react'

import { useBanco } from '@/app/hooks/useBanco'
import { guardarLocal, leerLocal } from '@/app/lib/almacenLocal'
import { candidatasPendientes, claveCandidata, type Candidata } from '@/app/lib/banco/candidatas'
import { crearEntrada, validarEntrada } from '@/app/lib/banco/entradas'
import { cargarBancosIncluidos } from '@/app/lib/banco/incluidos'
import { sincronizar } from '@/app/lib/nube/sincronizacion'
import propuestas from '@/data/propuestas.json'

const CANDIDATAS = propuestas as Candidata[]

// Las ya decididas en este dispositivo. Las aprobadas además quedan en el banco.
const CLAVE_DECIDIDAS = 'rosco-elegir-decididas'

function leerDecididas(): string[] {
  const guardadas = leerLocal(CLAVE_DECIDIDAS)
  return Array.isArray(guardadas)
    ? guardadas.filter((una): una is string => typeof una === 'string')
    : []
}

// La última decisión, para deshacerla. Con idEntrada si se aprobó.
type Ultima = { candidata: Candidata; idEntrada?: string }

export function useElegir() {
  const banco = useBanco()
  const { recargar } = banco
  const [listo, setListo] = useState(false)
  const [decididas, setDecididas] = useState(leerDecididas)
  const [ultima, setUltima] = useState<Ultima | null>(null)
  const [ocupado, setOcupado] = useState(false)

  // Primero se trae la nube, para no ofrecer algo que ya está en el banco.
  useEffect(() => {
    void cargarBancosIncluidos()
      .then(sincronizar)
      .then(() => {
        recargar()
        setListo(true)
      })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- solo al abrir
  }, [])

  const entradas = banco.entradas ?? []
  const pendientes = candidatasPendientes(CANDIDATAS, entradas, decididas)

  function guardarDecididas(nuevas: string[]) {
    setDecididas(nuevas)
    guardarLocal(CLAVE_DECIDIDAS, nuevas)
  }

  function decidir(candidata: Candidata, idEntrada?: string) {
    guardarDecididas([...decididas, claveCandidata(candidata)])
    setUltima({ candidata, idEntrada })
  }

  // La suma al banco con esa pista. Devuelve qué falló, o null si se guardó.
  async function aprobar(candidata: Candidata, pista: string): Promise<string | null> {
    const { letra, tipo, respuesta } = candidata
    const datos = { letra, tipo, respuesta, pista }
    const invalida = validarEntrada(datos)
    if (invalida) return invalida

    setOcupado(true)
    const entrada = crearEntrada(datos)
    const error = await banco.guardar(entrada)
    setOcupado(false)
    if (!error) decidir(candidata, entrada.id)
    return error
  }

  async function deshacer() {
    if (!ultima) return
    setOcupado(true)
    const entrada = entradas.find(({ id }) => id === ultima.idEntrada)
    if (entrada) await banco.borrar(entrada)
    setOcupado(false)
    const clave = claveCandidata(ultima.candidata)
    guardarDecididas(decididas.filter((una) => una !== clave))
    setUltima(null)
  }

  return {
    cargando: !listo || banco.entradas === null,
    actual: pendientes[0] ?? null,
    faltan: pendientes.length,
    ocupado,
    recargar,
    aprobar,
    rechazar: (candidata: Candidata) => decidir(candidata),
    ultima,
    deshacer,
  }
}
