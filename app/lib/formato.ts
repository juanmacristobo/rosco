// Minúsculas, sin tildes (incluida la ñ) y sin espacios en los extremos.
export function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

const dosCifras = (numero: number) => String(numero).padStart(2, '0')

// 75 → 01:15
export function formatearTiempo(segundos: number): string {
  const total = Math.max(0, Math.floor(segundos))
  return `${dosCifras(Math.floor(total / 60))}:${dosCifras(total % 60)}`
}

// 20261228
export function fechaCompacta(fecha: Date): string {
  return `${fecha.getFullYear()}${dosCifras(fecha.getMonth() + 1)}${dosCifras(fecha.getDate())}`
}

// 0930
export function horaCompacta(fecha: Date): string {
  return `${dosCifras(fecha.getHours())}${dosCifras(fecha.getMinutes())}`
}

// contar(1, 'opción', 'opciones') → "1 opción"
export function contar(cantidad: number, singular: string, plural: string): string {
  return `${cantidad} ${cantidad === 1 ? singular : plural}`
}
