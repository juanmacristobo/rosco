// Node corre TypeScript sin compilar, pero no conoce el atajo `@/` ni los imports
// sin extensión que usa la app: esto se los explica.
import { registerHooks } from 'node:module'

const RAIZ = new URL('../', import.meta.url)

registerHooks({
  resolve(ruta, contexto, siguiente) {
    const propia = ruta.startsWith('@/') || ruta.startsWith('.')
    if (!propia || /\.\w+$/.test(ruta)) return siguiente(ruta, contexto)
    const base = ruta.startsWith('@/') ? RAIZ : contexto.parentURL
    return siguiente(new URL(`${ruta.replace('@/', './')}.ts`, base).href, contexto)
  },
})
