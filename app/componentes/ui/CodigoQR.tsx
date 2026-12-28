import QRCode from 'qrcode'
import { useEffect, useState } from 'react'

// Si el QR no se puede generar no se muestra nada: siempre va con el link al lado.
export function CodigoQR({ url, descripcion, lado }: { url: string; descripcion: string; lado: number }) {
  const [qr, setQr] = useState<{ url: string; imagen: string } | null>(null)

  useEffect(() => {
    let cancelado = false
    QRCode.toDataURL(url, { margin: 2, width: 480 })
      .then((imagen) => {
        if (!cancelado) setQr({ url, imagen })
      })
      .catch(() => {})
    return () => {
      cancelado = true
    }
  }, [url])

  if (qr?.url !== url) return null
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={qr.imagen}
      alt={descripcion}
      width={lado}
      height={lado}
      style={{ width: lado, height: lado, borderRadius: 10, background: '#fff' }}
    />
  )
}
