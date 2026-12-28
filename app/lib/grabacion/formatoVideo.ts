// Formatos de video, del preferido al último recurso. Safari graba en mp4.
const MIME_TYPES = [
  'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
  'video/mp4',
  'video/webm;codecs=vp9,opus',
  'video/webm;codecs=vp8,opus',
  'video/webm',
]

// '' si el navegador no puede grabar.
export function elegirMimeType(): string {
  if (typeof MediaRecorder === 'undefined') return ''
  return MIME_TYPES.find((tipo) => MediaRecorder.isTypeSupported(tipo)) ?? ''
}

export function extensionDe(mimeType: string): string {
  return mimeType.includes('mp4') ? 'mp4' : 'webm'
}
