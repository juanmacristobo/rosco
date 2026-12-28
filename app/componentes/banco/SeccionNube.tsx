import { useState } from 'react'

import { Boton } from '@/app/componentes/ui/Boton'
import { ESTILO_CAMPO_EN_TARJETA, ESTILO_FILA } from '@/app/componentes/ui/estilos'
import { Tarjeta } from '@/app/componentes/ui/Tarjeta'
import { Texto } from '@/app/componentes/ui/Texto'
import { entrar, leerSesion, salir } from '@/app/lib/nube/sesion'
import {
  sincronizar,
  ultimaSincronizacion,
  type ResultadoSincronizacion,
} from '@/app/lib/nube/sincronizacion'
import { nubeConfigurada } from '@/app/lib/nube/supabase'

const emailDeLaSesion = () => leerSesion()?.email ?? null

function formatearFecha(ms: number | null): string {
  if (ms === null) return 'nunca'
  return new Date(ms).toLocaleString('es-AR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function textoResultado(resultado: ResultadoSincronizacion): string {
  if (!resultado.ok) return resultado.error
  const { total, bajadas, subidas, borradas } = resultado
  return [
    `Banco sincronizado: ${total} entradas.`,
    bajadas > 0 && `${bajadas} nuevas desde la nube.`,
    subidas > 0 && `${subidas} subidas.`,
    borradas > 0 && `${borradas} borradas en la nube.`,
  ]
    .filter(Boolean)
    .join(' ')
}

// Para sincronizar el banco y entrar como dueño. Sin la nube configurada no se ve.
export function SeccionNube({ onSincronizado }: { onSincronizado: () => void }) {
  const [email, setEmail] = useState(emailDeLaSesion)
  const [entrando, setEntrando] = useState(false)
  const [ocupado, setOcupado] = useState(false)
  const [mensaje, setMensaje] = useState<{ ok: boolean; texto: string } | null>(null)

  if (!nubeConfigurada()) return null

  async function sincronizarAhora() {
    setOcupado(true)
    setMensaje(null)
    const resultado = await sincronizar()
    setOcupado(false)
    setMensaje({ ok: resultado.ok, texto: textoResultado(resultado) })
    // Si la sesión venció, sincronizar la borra.
    setEmail(emailDeLaSesion())
    if (resultado.ok) onSincronizado()
  }

  async function entrarComoDueno(mail: string, contrasena: string) {
    setOcupado(true)
    setMensaje(null)
    const error = await entrar(mail, contrasena)
    setOcupado(false)
    if (error) {
      setMensaje({ ok: false, texto: `No se pudo entrar: ${error}` })
      return
    }
    setEmail(emailDeLaSesion())
    setEntrando(false)
    // Al entrar se sube lo local y se baja lo de la nube.
    await sincronizarAhora()
  }

  async function salirDeLaSesion() {
    setOcupado(true)
    await salir()
    setOcupado(false)
    setEmail(null)
    setMensaje({ ok: true, texto: 'Saliste. El banco se sigue bajando de la nube.' })
  }

  return (
    <Tarjeta titulo="Banco en la nube">
      <Texto>
        {email
          ? `Entraste como ${email}: tus cambios se suben a la nube.`
          : 'Se baja el banco compartido. Para editarlo en la nube, entrá como dueño.'}{' '}
        Última sincronización: {formatearFecha(ultimaSincronizacion())}.
      </Texto>

      {mensaje && (
        <Texto role="status" tono={mensaje.ok ? 'exito' : 'error'}>
          {mensaje.texto}
        </Texto>
      )}

      {entrando ? (
        <FormularioEntrar
          ocupado={ocupado}
          onEntrar={entrarComoDueno}
          onCancelar={() => setEntrando(false)}
        />
      ) : (
        <div style={ESTILO_FILA}>
          <Boton
            onClick={() => void sincronizarAhora()}
            disabled={ocupado}
            style={{ flex: '1 1 150px' }}
          >
            {ocupado ? 'Sincronizando…' : 'Sincronizar ahora'}
          </Boton>
          <Boton
            onClick={() => (email ? void salirDeLaSesion() : setEntrando(true))}
            disabled={ocupado}
            style={{ flex: '1 1 150px' }}
          >
            {email ? 'Salir' : 'Entrar como dueño'}
          </Boton>
        </div>
      )}
    </Tarjeta>
  )
}

function FormularioEntrar({
  ocupado,
  onEntrar,
  onCancelar,
}: {
  ocupado: boolean
  onEntrar: (email: string, contrasena: string) => Promise<void>
  onCancelar: () => void
}) {
  const [email, setEmail] = useState('')
  const [contrasena, setContrasena] = useState('')

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        if (email.trim() && contrasena) void onEntrar(email, contrasena)
      }}
      style={{ display: 'grid', gap: 8 }}
    >
      <input
        type="email"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        placeholder="Tu mail"
        autoComplete="email"
        inputMode="email"
        style={ESTILO_CAMPO_EN_TARJETA}
      />
      <input
        type="password"
        value={contrasena}
        onChange={(event) => setContrasena(event.target.value)}
        placeholder="Contraseña"
        autoComplete="current-password"
        style={ESTILO_CAMPO_EN_TARJETA}
      />
      <div style={{ display: 'flex', gap: 8 }}>
        <Boton type="submit" variante="claro" disabled={ocupado} style={{ flex: 1 }}>
          {ocupado ? 'Entrando…' : 'Entrar'}
        </Boton>
        <Boton onClick={onCancelar} style={{ flex: 1 }}>
          Cancelar
        </Boton>
      </div>
    </form>
  )
}
