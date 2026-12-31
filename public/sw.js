// Service worker de Rosco, escrito a mano (sin dependencias).
// Guarda la app y los sonidos para que abra sin conexión.
// - Páginas: primero la red (con tiempo límite) y, si falla, la copia guardada.
// - Archivos de /_next/static (llevan un hash en el nombre): primero la copia.
// - Sonidos, íconos y manifest: primero la copia, y se actualiza en segundo plano.
// Los videos nunca pasan por acá: viven en IndexedDB.

const VERSION = 'rosco-v1'
const CACHE = `${VERSION}-app`
const TIEMPO_LIMITE_RED_MS = 3000

const PRECARGA = [
  '/',
  '/manifest.webmanifest',
  '/icon-192.png',
  '/icon-512.png',
]

const SONIDOS = [
  'acierto',
  'error',
  'pasapalabra',
  'tic',
  'ya',
  'tiempoAgotado',
  'fin',
]
  .map((nombre) => `/sonidos/${nombre}.mp3`)
  .concat('/sonidos/turno.wav')

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE)
      await cache.addAll(PRECARGA)
      // Los sonidos son opcionales: si alguno no existe, se sigue igual.
      await Promise.all(
        SONIDOS.map(async (url) => {
          try {
            const respuesta = await conTiempoLimite(fetch(url), TIEMPO_LIMITE_RED_MS)
            if (respuesta.ok) await cache.put(url, respuesta)
            // Si no existe, se descarta el cuerpo para no dejar la conexión abierta.
            else await respuesta.body?.cancel()
          } catch {
            // Sin ese archivo se usa el sonido sintético.
          }
        })
      )
      await self.skipWaiting()
    })()
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const nombres = await caches.keys()
      await Promise.all(
        nombres
          .filter((nombre) => nombre.startsWith('rosco-') && nombre !== CACHE)
          .map((nombre) => caches.delete(nombre))
      )
      await self.clients.claim()
    })()
  )
})

// La página manda la lista de archivos que ya cargó (JS, CSS, fuentes) para
// que queden guardados aunque se hayan pedido antes de que este worker
// estuviera activo.
self.addEventListener('message', (event) => {
  const datos = event.data
  if (!datos || datos.tipo !== 'guardar' || !Array.isArray(datos.urls)) return

  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE)
      await Promise.all(
        datos.urls.map(async (url) => {
          try {
            const destino = new URL(url, self.location.origin)
            if (destino.origin !== self.location.origin) return
            if (!destino.pathname.startsWith('/_next/static/')) return
            if (await cache.match(destino.pathname)) return
            const respuesta = await fetch(destino.pathname)
            if (respuesta.ok) await cache.put(destino.pathname, respuesta)
          } catch {
            // Se intentará de nuevo la próxima vez que se abra la app.
          }
        })
      )
    })()
  )
})

function conTiempoLimite(promesa, ms) {
  return new Promise((resolve, reject) => {
    const temporizador = setTimeout(() => reject(new Error('tiempo')), ms)
    promesa.then(
      (valor) => {
        clearTimeout(temporizador)
        resolve(valor)
      },
      (error) => {
        clearTimeout(temporizador)
        reject(error)
      }
    )
  })
}

async function primeroRed(request) {
  const cache = await caches.open(CACHE)
  try {
    const respuesta = await conTiempoLimite(fetch(request), TIEMPO_LIMITE_RED_MS)
    if (respuesta.ok) await cache.put('/', respuesta.clone())
    return respuesta
  } catch {
    const guardada = await cache.match('/')
    if (guardada) return guardada
    return new Response('Sin conexión', {
      status: 503,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    })
  }
}

async function primeroCache(request, actualizar) {
  const cache = await caches.open(CACHE)
  const ruta = new URL(request.url).pathname
  const guardada = await cache.match(ruta)

  const desdeRed = fetch(request)
    .then(async (respuesta) => {
      if (respuesta.ok) await cache.put(ruta, respuesta.clone())
      return respuesta
    })
    .catch(() => null)

  if (guardada) {
    if (actualizar) desdeRed.catch(() => undefined)
    return guardada
  }

  const respuesta = await desdeRed
  return respuesta ?? new Response('', { status: 504 })
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return

  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return
  // Pedidos con rango (audio/video parcial): que los maneje el navegador.
  if (request.headers.has('range')) return

  // La app es una sola página: cualquier navegación usa la copia de '/'.
  if (request.mode === 'navigate') {
    if (url.pathname === '/') event.respondWith(primeroRed(request))
    return
  }

  if (url.pathname.startsWith('/_next/static/')) {
    event.respondWith(primeroCache(request, false))
    return
  }

  if (
    url.pathname.startsWith('/sonidos/') ||
    url.pathname.startsWith('/icon-') ||
    url.pathname === '/apple-icon.png' ||
    url.pathname === '/manifest.webmanifest'
  ) {
    event.respondWith(primeroCache(request, true))
  }
})
