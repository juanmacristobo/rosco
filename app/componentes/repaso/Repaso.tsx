import { COLOR } from '@/app/componentes/ui/estilos'
import { Panel } from '@/app/componentes/ui/Panel'
import { Tarjeta } from '@/app/componentes/ui/Tarjeta'
import { Texto } from '@/app/componentes/ui/Texto'
import { letrasParaRepasar, type Jugador, type LetraRosco } from '@/app/lib/juego/juego'

function FilaLetra({ consigna }: { consigna: LetraRosco }) {
  const { letra, tipo, pista, respuesta, estado } = consigna
  const fallada = estado === 'error'
  return (
    <li style={{ display: 'flex', gap: 12 }}>
      <span
        aria-hidden
        style={{
          flexShrink: 0,
          display: 'grid',
          placeItems: 'center',
          width: 36,
          height: 36,
          borderRadius: '50%',
          background: fallada ? '#d62839' : COLOR.relleno,
          fontWeight: 800,
        }}
      >
        {letra}
      </span>
      <div style={{ display: 'grid', gap: 2, minWidth: 0 }}>
        <Texto tono="normal" tamano={18} style={{ fontWeight: 700, overflowWrap: 'anywhere' }}>
          {respuesta}
        </Texto>
        <Texto tamano={15}>
          {tipo === 'empieza' ? 'Empieza con' : 'Contiene la'} {letra}: {pista}
        </Texto>
        <Texto tono={fallada ? 'error' : 'tenue'}>{fallada ? 'Fallada' : 'Sin responder'}</Texto>
      </div>
    </li>
  )
}

// Las letras que no salieron, con su respuesta. Es HTML del teléfono: no sale en
// el video ni en la tele.
export function Repaso({ jugadores, onVolver }: { jugadores: Jugador[]; onVolver: () => void }) {
  return (
    <Panel titulo="Repaso" capa={25} onVolver={onVolver}>
      {jugadores.map((jugador, indice) => {
        const letras = letrasParaRepasar(jugador)
        return (
          <Tarjeta key={indice} titulo={jugador.nombre}>
            {letras.length === 0 ? (
              <Texto tono="exito">Acertó todas las letras.</Texto>
            ) : (
              <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'grid', gap: 14 }}>
                {letras.map((consigna) => (
                  <FilaLetra key={consigna.letra} consigna={consigna} />
                ))}
              </ul>
            )}
          </Tarjeta>
        )
      })}
    </Panel>
  )
}
