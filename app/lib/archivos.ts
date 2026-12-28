export function descargarUrl(url: string, nombre: string): void {
  const enlace = document.createElement('a')
  enlace.href = url
  enlace.download = nombre
  document.body.appendChild(enlace)
  enlace.click()
  enlace.remove()
}

export function descargarArchivo(archivo: File): void {
  const url = URL.createObjectURL(archivo)
  descargarUrl(url, archivo.name)
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function sePuedeCompartir(archivo: File): boolean {
  return navigator.canShare?.({ files: [archivo] }) === true
}

// Hay que llamarla directo desde el toque, sin awaits antes: si no, iOS no deja
// compartir. Que la persona cancele no es un error.
export function compartirArchivo(
  archivo: File,
  titulo: string,
  alFallar: (error: unknown) => void = () => {}
): void {
  navigator.share({ files: [archivo], title: titulo }).catch((error: unknown) => {
    if (error instanceof Error && error.name === 'AbortError') return
    alFallar(error)
  })
}
