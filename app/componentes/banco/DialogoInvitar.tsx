import { useState } from 'react'

import { Boton } from '@/app/componentes/ui/Boton'
import { CodigoQR } from '@/app/componentes/ui/CodigoQR'
import { Dialogo } from '@/app/componentes/ui/Dialogo'
import { Texto } from '@/app/componentes/ui/Texto'

// Link a /sumar para que los amigos propongan preguntas.
export function DialogoInvitar({ onCerrar }: { onCerrar: () => void }) {
  const [aviso, setAviso] = useState<string | null>(null)
  const url = `${window.location.origin}/sumar`
  const puedeCompartir = typeof navigator.share === 'function'

  function compartir() {
    // Que la persona cancele no es un error.
    navigator.share({ title: 'Sumá una pregunta al Rosco', url }).catch(() => {})
  }

  function copiar() {
    navigator.clipboard
      ?.writeText(url)
      .then(() => setAviso('Link copiado.'))
      .catch(() => setAviso('No se pudo copiar.'))
  }

  return (
    <Dialogo etiqueta="Invitar a sumar preguntas" titulo="Sumá preguntas al Rosco">
      <Texto tamano={15}>
        Que escaneen el QR con la cámara o mandales el link. Las preguntas te llegan acá para que
        las apruebes.
      </Texto>
      <div style={{ display: 'grid', justifyItems: 'center' }}>
        <CodigoQR url={url} descripcion="Código QR del link para sumar preguntas" lado={240} />
      </div>
      <Texto tono="normal" tamano={17} style={{ fontWeight: 700, wordBreak: 'break-all' }}>
        {url}
      </Texto>

      {aviso && <Texto tono="exito">{aviso}</Texto>}

      <div style={{ display: 'flex', gap: 8 }}>
        <Boton
          variante="claro"
          onClick={puedeCompartir ? compartir : copiar}
          style={{ flex: 1 }}
        >
          {puedeCompartir ? 'Compartir link' : 'Copiar link'}
        </Boton>
        <Boton onClick={onCerrar} style={{ flex: 1 }}>
          Cerrar
        </Boton>
      </div>
    </Dialogo>
  )
}
