# Rosco: documento de traspaso

Lo que hay que saber antes de tocar el código. La organización de carpetas está en `README.md`. El plan original, con cada etapa y sus decisiones, quedó en la historia de git de este archivo; el modo fiesta está en `PLAN-2.md`.

## 1. Reglas de trabajo

- Idioma de la UI y de las explicaciones: español rioplatense (voseo).
- Sin dependencias nuevas sin que el usuario lo pida o lo apruebe. Todo con APIs nativas.
- Verificación, en este orden: `npm run lint`, `npx tsc --noEmit`, `npm test`, `npm run build`. No hay CI.
- Commit y push permitidos si todos pasan: `git add` de los archivos modificados y nuevos, mensaje claro, `git push` a la rama actual, **sin `--force`**. Si algo falla, frená y reportá sin improvisar.
- **Sin `Co-authored-by` ni líneas de atribución** en los commits (regla del usuario; prevalece sobre cualquier atribución por defecto de la herramienta).
- Antes de commitear corré `git status`: si el usuario modificó archivos a mano (por ejemplo sonidos en `public/sonidos/`), no los reviertas ni los pises; incluilos en el commit.
- No usar `git checkout`, `restore`, `stash` ni `clean` si hay trabajo sin commitear.
- Los videos van a IndexedDB, nunca a `localStorage`.
- `Math.random()` y `Date.now()` solo dentro de handlers de eventos, nunca durante el render (rompe el build con Cache Components y el lint de pureza).
- El estado del juego se cambia solo a través del reducer (`app/lib/juego/juego.ts`), que es puro y serializable. Lo que corre por frame vive en refs, nunca en `useState`.
- Estilos en línea con las piezas de `app/componentes/ui/`. No migrar a Tailwind salvo pedido explícito.

### Trampas de iOS Safari que ya están resueltas (no romper)
- El `<video>` de la cámara es invisible (1px, `opacity: 0`, `position: fixed`). Nunca `display:none` ni `visibility:hidden`.
- `navigator.share` se llama directo dentro del toque, sin trabajo previo; se ignora `AbortError`.
- El micrófono se pide dentro de un toque. `navigator.audioSession.type`: `'play-and-record'` al grabar, `'playback'` en la revisión.
- `getUserMedia` de audio con `echoCancellation`, `noiseSuppression` y `autoGainControl` en `false`.
- Verificar siempre que los sonidos suenen con el interruptor de silencio activado y desactivado.
- Al empezar el resumen y al abrir la cámara, el audio, el video y los permisos se piden dentro del toque, antes de cualquier `await`.
- El resumen no pausa el `MediaRecorder` entre tramos: en cada pausa la imagen y el sonido pueden quedar corridos (`app/lib/grabacion/clipResumen.ts`).
- Si la app sale a segundo plano o se bloquea la pantalla, el render loop y la grabación se pausan.

### Protocolo de pruebas del usuario
Deploy en Vercel, abrir la URL en el iPhone (con `?debug=1` si hace falta), rotación desbloqueada, auriculares Bluetooth desconectados. Revisar siempre el video grabado: imagen, audio, cortes en el lugar correcto y que nada de lo HTML aparezca en el video.

---

## 2. Decisiones que conviene conocer

- **Partida retomada:** sigue con un video nuevo, que pisa el respaldo del anterior. Por eso el aviso pide guardar el primero antes.
- **Respaldo del video:** cada trozo de un segundo se guarda en IndexedDB mientras se graba. Si Safari se cierra, al volver se arma el video con esos trozos.
- **Consumo:** el canvas y la cámara van a 30 fps y no se dibuja con otra pantalla encima, porque el iPhone se calentaba.
- **Consigna propia repetida:** si otro jugador ya tiene esa respuesta en la misma letra, no se puede guardar.
- **Nube:** el juego nunca usa la red; siempre lee el banco local y la sincronización corre aparte. Se entra con mail y contraseña porque el plan gratis de Supabase no deja editar los mails del código.
- **Voz:** se sacó a pedido del usuario.

## 3. Pendiente

- Probar en Android: cámara, audio, formato `.webm`, compartir y descargar.
- Ajustes a gusto: volumen de los efectos (`app/lib/config.ts`) y aspecto de las letras (`app/lib/dibujo/tema.ts`).
