<div align="center">

# Rosco

**El rosco de la tele, para jugar en casa.**<br>
Una persona lee las pistas desde el teléfono y el resto juega. Si querés, la partida queda grabada en video.

### [Abrir el juego](https://rosco-tan.vercel.app)

<img src="docs/fotos/apuntando.webp" width="49%" alt="Un chico apunta con el teléfono a una chica sentada en el sillón">
<img src="docs/fotos/pantalla.webp" width="49%" alt="Lo que ve él en la pantalla: la chica con el rosco alrededor, la respuesta y los botones Error, Pasapalabra y Correcta">

</div>

## Cómo se juega

Cada jugador tiene su rosco, con una palabra por letra de la A a la Z, y su propio tiempo.

- 🟢 **Correcta:** seguís con la próxima letra.
- 🟡 **Pasapalabra:** le toca al siguiente, y esa letra te vuelve en la próxima vuelta.
- 🔴 **Error:** la letra se pierde y le toca al siguiente.

Gana quien tiene más aciertos. Si empatan, gana quien terminó con más tiempo.

## Elegí cómo jugar

### 🎥 Grabando con el teléfono

El teléfono filma a quien juega y le dibuja el rosco encima. Al final te queda el video así, sin los botones ni la respuesta, y podés sacar un resumen de hasta 40 segundos con los mejores momentos.

<p align="center"><img src="docs/fotos/con-camara.webp" width="640" alt="Un cuadro del video terminado: la chica con el rosco alrededor, el tiempo y la pista, sin los botones"></p>

### 📱 Sin cámara

Solo el juego, sin grabar nada. El rosco ocupa casi toda la pantalla y la pista va adentro.

<p align="center"><img src="docs/fotos/sin-camara.webp" width="640" alt="El teléfono sin cámara, con el rosco grande y la pista en el centro"></p>

### 📺 En la tele

Todos ven el rosco y el tiempo en pantalla grande. Las pistas y las respuestas quedan solo en el teléfono.

<p align="center"><img src="docs/fotos/tele.webp" width="720" alt="La tele con el rosco y el tiempo, y el teléfono con la pista y la respuesta"></p>

1. En el teléfono, tocá el botón de la tele y **Empezar a transmitir**.
2. En la tele, abrí `/tv` y poné el código de 4 letras, o escaneá el QR desde una tablet.

### 💻 Grabando con la computadora

La compu filma con su cámara y el teléfono maneja la partida.

<p align="center"><img src="docs/fotos/computadora.webp" width="720" alt="La computadora grabando a quienes juegan con el rosco encima, y el teléfono con la pista"></p>

1. En el teléfono, elegí **Jugar sin cámara** y empezá a transmitir, igual que para la tele.
2. En la compu, con Chrome o Edge, abrí `/tv` y poné el código.
3. Tocá **Grabar con auriculares** o **Grabar con parlantes**, según cómo escuches. El video queda en la compu.

### 👥 Individual o en equipos

Todo lo anterior se puede jugar de a uno (hasta 4 jugadores) o en dos equipos de hasta 8. En equipos, cada letra la responde un integrante distinto. Se elige en **Preparar partida**, junto con el tiempo.

<p align="center"><img src="docs/fotos/equipos.webp" width="640" alt="Una partida en equipos: juegan Los Primos y arriba dice que responde Caro"></p>

## Tus propias palabras

- **Crealas** en `/palabras` y, si querés, ordenalas en categorías para jugar solo con un tema.
- **Elegí preguntas nuevas** en `/elegir`: aparecen de a una y decís sí o no. Solo para el dueño.
- **Pedíselas a tus amigos:** las mandan desde `/sumar` y vos elegís cuáles entran.

## Para instalar y configurar

<details>
<summary><b>Instalarla en el iPhone</b></summary>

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

</details>

<details>
<summary><b>Conectar la nube con Supabase (opcional)</b></summary>

Sin configurar nada, la app funciona igual con el banco guardado en el teléfono. Para compartir el banco entre teléfonos:

1. Crear un proyecto en [supabase.com](https://supabase.com).
2. En **SQL Editor**, pegar y correr `supabase/esquema.sql`, `supabase/categorias.sql` y `supabase/propuestas.sql` (en ese orden).
3. En **Authentication → Users**, crear tu usuario (Add user → Create new user, con tu mail, una contraseña y "Auto Confirm User" marcado). Después, en **Authentication → Sign In / Providers**, desactivar "Allow new users to sign up".
4. En **Project Settings → API Keys**, copiar la URL del proyecto y la clave publicable (`sb_publishable_...`).
5. En Vercel, **Settings → Environment Variables**, agregar `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` y volver a desplegar.
6. En la app: Banco de palabras → Banco en la nube → Entrar como dueño, con mail y contraseña. Al entrar se sube tu banco local.

La tele, grabar con la computadora y las preguntas de amigos necesitan la nube. Detalles:

- La tele usa Supabase Realtime (broadcast, sin tablas).
- Al grabar con la computadora, los efectos suenan solo ahí. Con parlantes, algunos entran al video por el micrófono.
- El QR para invitar amigos está en Banco → Preguntas de amigos → Invitar.
- Para que los cambios de `/palabras` lleguen a los otros dispositivos hay que entrar como dueño en esa misma página.
- Sin la nube también hay AirPlay: Centro de control → Duplicar pantalla. Ahí se ve todo lo del teléfono: los botones, la pista y la respuesta.

</details>

<details>
<summary><b>Desarrollo y organización del código</b></summary>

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
| `app/tv/`, `app/sumar/`, `app/palabras/`, `app/elegir/` | Las páginas para la tele, para que los amigos manden preguntas, para crear y acomodar palabras y para elegir preguntas nuevas |
| `tests/` | Pruebas de las reglas, el sorteo, el banco, la sincronización y el resumen |

Las reglas del juego (`app/lib/juego/juego.ts`) no conocen la pantalla ni la cámara: reciben una acción y devuelven el juego nuevo. `efectos.ts` compara el antes y el después para saber qué sonidos y momentos corresponden.

</details>
