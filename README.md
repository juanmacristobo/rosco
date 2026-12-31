# Rosco

Web para iPhone (y Android) que graba partidas de rosco con la cámara del teléfono y el rosco dibujado encima.

## Instalarla en el iPhone

Instalada funciona sin conexión y Safari no le borra los datos (banco de palabras, última grabación) aunque pasen días sin abrirla.

1. Abrí la URL de la app en **Safari** (en otros navegadores de iPhone puede no aparecer la opción).
2. Tocá el botón **Compartir** (el cuadrado con la flecha hacia arriba).
3. Bajá y tocá **Agregar a pantalla de inicio**. Si no aparece, tocá **Editar acciones** y agregala.
4. Dejá el nombre "Rosco" y tocá **Agregar**.
5. Abrila desde el ícono nuevo. La primera vez pide permiso de cámara y micrófono, igual que en Safari.

Notas:
- La primera vez abrila con conexión: ahí se guarda todo lo necesario para que después abra en modo avión.
- Los datos de la app instalada están separados de los de Safari: el banco de palabras no se pasa solo. Exportalo desde Safari (Banco de palabras → Exportar JSON) e importá ese archivo en la app instalada.
- Las actualizaciones se bajan solas cuando la abrís con conexión.

## Jugar sin cámara

En la pantalla de inicio, "Jugar sin cámara" abre el mismo juego sin pedir cámara ni micrófono y sin grabar video. El rosco ocupa casi toda la pantalla y la pista va adentro. La elección queda guardada, y antes de iniciar la partida se puede cambiar.

## Desarrollo

- `npm run dev`: servidor de desarrollo.
- Verificación: `npm run lint`, `npx tsc --noEmit`, `npm test` y `npm run build`.
- El service worker (`public/sw.js`) solo se registra en producción.
- Abrir la app con `?debug=1` muestra el estado de la cámara, la grabación y el dibujo.
- Reglas de trabajo y cuidados con Safari de iPhone: `rosco-traspaso.md`.

### Cómo está organizado

| Carpeta | Qué tiene |
| --- | --- |
| `app/Rosco.tsx` | La app: conecta el juego con la cámara, la grabación y las pantallas |
| `app/componentes/` | Lo que se ve, una carpeta por pantalla (`inicio`, `preparacion`, `partida`, `revision`, `banco`) y `ui` con las piezas compartidas |
| `app/hooks/` | El estado de React que usan las pantallas |
| `app/lib/juego/` | Las reglas del rosco, el sorteo y la partida guardada |
| `app/lib/banco/` | El banco de palabras: validar, guardar, importar y exportar |
| `app/lib/nube/` | Supabase: sesión, sincronización, preguntas de amigos y transmisión a la tele |
| `app/lib/grabacion/` | Cámara, sonidos, grabación del video, respaldo y resumen |
| `app/lib/dibujo/` | Todo lo que se dibuja en el canvas (es lo que sale en el video) |
| `app/tv/`, `app/sumar/`, `app/palabras/` | Las páginas para la tele, para que los amigos manden preguntas y para crear y acomodar palabras |
| `tests/` | Pruebas de las reglas, el sorteo, el banco, la sincronización y el resumen |

Las reglas del juego (`app/lib/juego/juego.ts`) no conocen la pantalla ni la cámara: reciben una acción y devuelven el juego nuevo. `efectos.ts` compara el antes y el después para saber qué sonidos y momentos corresponden.

## Crear y acomodar palabras

En `/palabras` (o Banco de palabras → Crear y acomodar palabras) se elige una letra y se crean, editan o borran sus palabras. Al editarlas se les ponen las categorías que cada uno crea; también se pueden arrastrar, o elegir varias juntas con "Seleccionar varias". Las categorías son opcionales: sin elegir ninguna se juega con todo el banco. Para que los cambios lleguen a los otros dispositivos hay que entrar como dueño en esa misma página.

## Banco compartido en Supabase (opcional)

Sin configurar nada, la app funciona igual con el banco guardado en el teléfono. Para compartir el banco entre teléfonos:

1. Crear un proyecto en [supabase.com](https://supabase.com).
2. En **SQL Editor**, pegar y correr `supabase/esquema.sql`, `supabase/categorias.sql` y `supabase/propuestas.sql` (en ese orden).
3. En **Authentication → Users**, crear tu usuario (Add user → Create new user, con tu mail, una contraseña y "Auto Confirm User" marcado). Después, en **Authentication → Sign In / Providers**, desactivar "Allow new users to sign up".
4. En **Project Settings → API Keys**, copiar la URL del proyecto y la clave publicable (`sb_publishable_...`).
5. En Vercel, **Settings → Environment Variables**, agregar `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` y volver a desplegar.
6. En la app: Banco de palabras → Banco en la nube → Entrar como dueño, con mail y contraseña. Al entrar se sube tu banco local.

## Modo fiesta (requiere la nube)

- **Preguntas de amigos:** cualquiera abre `/sumar` (o escanea el QR de Banco → Preguntas de amigos → Invitar) y manda una pregunta. El dueño la aprueba o la rechaza desde el Banco.
- **Modo TV:** en la cámara, botón de la tele → Empezar a transmitir. En otra pantalla abrir `/tv` y poner el código de 4 letras. Usa Supabase Realtime (broadcast, sin tablas). Se ven el rosco y el tiempo de quien juega (un círculo que se vacía, con su nombre), nunca la pista ni la respuesta.
- **Jugar y grabar desde la computadora:** en el teléfono, "Jugar sin cámara" y botón de la tele → Empezar a transmitir. En la compu (Chrome o Edge), abrir `/tv` con el código y tocar "Grabar con auriculares" o "Grabar con parlantes", según cómo se escuche (con parlantes, algunos efectos entran al video por el micrófono). El teléfono muestra las pistas y maneja la partida; la compu graba sola, con su cámara de fondo, y los efectos suenan solo ahí. El video queda en la compu.
- **Resumen:** en la pantalla del video terminado, "Hacer resumen corto" arma un clip de hasta 40 segundos con el final, los errores y los pasapalabras. Se arma en el teléfono y tarda lo mismo que dura.
- Sin la nube también hay AirPlay: Centro de control → Duplicar pantalla (se ven los botones).
