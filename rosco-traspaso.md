# Rosco de Pasapalabra: documento de traspaso

Documento para el agente de código. Leelo completo antes de tocar nada. Respetá las reglas de la sección 1 y trabajá **una etapa por vez**, en el orden indicado, salvo que el usuario pida otra cosa. No avances a la etapa siguiente sin que el usuario haya probado la actual en un iPhone real.

Fecha de este plan: 2026-12-02. Base del plan: commit `7fa2f99` en `main`; la Etapa 0 (puntos 0.2 a 0.5) se trabajó en el commit siguiente.

---

## 1. Reglas de trabajo

- Idioma de la UI y de las explicaciones: español rioplatense (voseo).
- Sin dependencias nuevas sin que el usuario lo pida o lo apruebe. Todo con APIs nativas.
- Verificación, en este orden: `npm run lint`, `npx tsc --noEmit`, `npm run build`. No hay tests ni CI.
- Commit y push permitidos si los tres pasan: `git add` de los archivos modificados y nuevos, mensaje claro, `git push` a la rama actual, **sin `--force`**. Si algo falla, frená y reportá sin improvisar.
- **Sin `Co-authored-by` ni líneas de atribución** en los commits (regla del usuario; prevalece sobre cualquier atribución por defecto de la herramienta).
- Antes de commitear corré `git status`: si el usuario modificó archivos a mano (por ejemplo sonidos en `public/sonidos/`), no los reviertas ni los pises; incluilos en el commit.
- No usar `git checkout`, `restore`, `stash` ni `clean` si hay trabajo sin commitear.
- Los videos van a IndexedDB, nunca a `localStorage`.
- `Math.random()` y `Date.now()` solo dentro de handlers de eventos, nunca durante el render (rompe el build con Cache Components y el lint de pureza).
- El estado del juego se cambia solo a través del reducer (`juego.ts`), que es puro y serializable. Lo que corre por frame vive en refs, nunca en `useState`.
- Estilos en línea con `BotonFlotante` y `app/componentes/estilos.ts`. No migrar a Tailwind salvo pedido explícito.

### Trampas de iOS Safari que ya están resueltas (no romper)
- El `<video>` de la cámara es invisible (1px, `opacity: 0`, `position: fixed`). Nunca `display:none` ni `visibility:hidden`.
- `navigator.share` se llama directo dentro del toque, sin trabajo previo; se ignora `AbortError`.
- El micrófono se pide dentro de un toque. `navigator.audioSession.type`: `'play-and-record'` al grabar, `'playback'` en la revisión.
- `getUserMedia` de audio con `echoCancellation`, `noiseSuppression` y `autoGainControl` en `false`.
- Verificar siempre que los sonidos suenen con el interruptor de silencio activado y desactivado.
- Si la app sale a segundo plano o se bloquea la pantalla, el render loop y la grabación se pausan.

### Protocolo de pruebas del usuario
Deploy en Vercel, abrir la URL en el iPhone (con `?debug=1` si hace falta), rotación desbloqueada, auriculares Bluetooth desconectados. Revisar siempre el video grabado: imagen, audio, cortes en el lugar correcto y que nada de lo HTML aparezca en el video.

---

## 2. Estado actual

Hecho y probado en iPhone:
- Paso 1: cámara, canvas 1920x1080 horizontal, grabación con audio, compartir y guardar, recuperación de la última grabación (IndexedDB).
- Paso 2: máquina de estados, 3 botones, turnos, relojes individuales, cuenta regresiva, grabación por tramos con pausas.
- 3A: sonidos mezclados en la grabación. 3B: nuevo aspecto de letras y animaciones.
- 5A: banco de palabras local (IndexedDB), importar y exportar JSON, volúmenes de sonido bajados.
- Refactor de `Camara.tsx` (271 líneas) en `app/hooks/` y `app/componentes/`.
- 5B: pantalla de preparación (1 a 4 jugadores, tiempo compartido, sorteo de roscos sin repetición con Fisher-Yates, vista previa), acción `CONFIGURAR`, configuración en `localStorage` (`rosco-config`).
- Commit `7fa2f99`: el aviso de orientación solo aparece en vertical en fase `listo` sin grabación; `?debug=1` muestra orientación, FPS reales, `video.paused`/`readyState` y estado de la pista de cámara.

- Etapa 0 (código): umbral rojo del banco según la cantidad de jugadores guardada en `rosco-config`; cola de operaciones del respaldo en IndexedDB para que un descarte no se adelante al guardado; los 2 warnings de `exhaustive-deps` resueltos agregando refs estables (sin cambio de comportamiento); este documento.

- Etapa 1 (código): consignas propias en la vista previa de `Preparacion.tsx` (ver detalle en la etapa).

- Etapa 0 y Etapa 1 probadas en iPhone por el usuario (2026-12-07): todo bien.
- Etapa 2, tanda 1 (código): diálogo propio en lugar de `window.confirm`, textos largos ajustados en el canvas y respaldo por trozos de la grabación en IndexedDB.

Etapa 3 (PWA) probada en iPhone: OK. Pendiente de prueba del usuario: Etapa 4 y Etapa 5 (necesita crear el proyecto Supabase).

---

## 3. Etapas

Tamaños relativos: chica, mediana, grande.

### Etapa 0: cerrar lo abierto (chica)

- [ ] **0.1 Probar `7fa2f99`** (lo hace el usuario). Aviso en vertical: debe aparecer y no dejar empezar; girar en plena partida no debe interrumpir nada; tras "Reiniciar" en vertical vuelve el aviso. Traba de "Descartar y grabar de nuevo" tras rotar: el usuario mandará captura de la etiqueta `?debug=1`. Según el síntoma, el arreglo corresponde a una de estas causas:
  - FPS en 0: el render loop murió (excepción en `dibujarFrame`).
  - `paused: true`, `readyState` menor a 2 o pista `muted`: iOS pausó la cámara al rotar.
  - FPS normales pero el botón no responde o no aparece el cartel: problema de `window.confirm`; reemplazarlo por un diálogo propio en HTML.
  - FPS normales pero el botón no se ve entero: falta scroll en `ESTILO_PANTALLA_REVISION`.
- [x] **0.2 Umbral del banco.** Hecho: `Banco.tsx` lee la cantidad de jugadores de `rosco-config` al abrirse (mínimo 1) y se eliminó `MIN_OPCIONES_POR_LETRA` de `config.ts`. Nota: la configuración se guarda al confirmar la preparación, así que el banco usa la cantidad de la última partida preparada. Antes: En `Banco.tsx` el rojo de la grilla usa `MIN_OPCIONES_POR_LETRA = 2`. Verificar en el código; si sigue fijo, conectarlo con la cantidad de jugadores configurada en `rosco-config` (`app/lib/configuracion.ts`).
- [x] **0.3 Carrera de respaldo.** Hecho: `useGrabacion.ts` encadena guardado y borrado en una cola (`colaRespaldoRef`); un contador de versión evita mostrar el estado de un guardado ya descartado. Antes: Si se descarta mientras el guardado asíncrono en IndexedDB sigue en curso, `borrarGrabacion()` puede ejecutarse antes y la grabación descartada reaparece al reabrir. Ordenar las operaciones (por ejemplo, encadenar el borrado a la promesa de guardado pendiente).
- [x] **0.4 Limpieza.** Hecho: los dos efectos ahora listan las refs (todas son `useRef`, estables). Lint sin warnings. Antes: Resolver los 2 warnings de `react-hooks/exhaustive-deps` (`useGrabacion.ts` y `useRenderLoop.ts`) solo si se puede sin cambiar el comportamiento. La rama `refactor-camara` la borra el usuario si quiere.
- [x] **0.5 Documento de traspaso**: este archivo (`rosco-traspaso.md`, en la raíz del repo).

### Etapa 1: 5C, palabra custom (mediana)

Después de sortear, en la vista previa de `Preparacion.tsx`, el usuario puede elegir jugador y letra y reemplazar esa consigna por una propia (tipo, pista, respuesta). Comportamiento acordado como propuesta (el usuario puede ajustarlo):
- [x] Validar con `validarEntrada` (mismas reglas del banco: "empieza" debe empezar con la letra, "contiene" debe contenerla).
- [x] Avisar si la respuesta normalizada coincide con la de otro jugador en esa letra, para mantener la regla de no repetir. Decisión: el aviso bloquea el guardado (no hay "guardar igual").
- [x] Botón "Restaurar original" por letra (↺ en la fila y botón en el formulario). El sorteo se copia en `originales` para poder restaurar.
- [x] Casilla "guardar también en el banco", desmarcada por defecto (usa `fusionarEntradas` para detectar duplicados y `guardarEntrada` para agregar).
- [x] Marcar visualmente las consignas custom en la vista previa (borde naranja y etiqueta PROPIA).
- [x] Cambiar cantidad u orden de jugadores invalida los roscos y las custom, igual que hoy el sorteo. Volver a sortear también las borra.
- Nota: mientras el formulario está abierto, "Listo" queda deshabilitado; cambiar de jugador en la vista previa lo cierra sin guardar.

### Etapa 2: robustez y pruebas reales (grande)

- [~] **2.1 Partida larga con 4 jugadores.** Probado por el usuario: funciona, pero el iPhone se calienta. Hecho para bajar consumo: el canvas se dibuja a 30 fps como máximo (`FPS_DIBUJO`; antes iba al ritmo de rAF, 60 o 120 Hz), la cámara se pide con `frameRate: { ideal: 30 }`, no se dibuja con la revisión, el banco o la preparación abiertos, y los textos con contorno y sombra se dibujan una vez en un canvas aparte y se copian (cache en `dibujo.ts`). Next actualizado a 16.4.6 por avisos de seguridad (aprobado por el usuario). Si sigue calentando: bajar `BITRATE_VIDEO` o la resolución de la cámara, o armar el video final desde los trozos de IndexedDB para no tenerlo en memoria. Antes: Con 5 Mbps el video pesa unos 38 MB por minuto; si todos usan los 150 s, el archivo es del orden de 400 MB (estimación a partir del bitrate). Hoy los chunks de `MediaRecorder` se acumulan en memoria (`chunksRef`) hasta detener, y recién ahí se arma el Blob y se guarda. Medir memoria y temperatura en un iPhone real. Si hay problemas: bajar `BITRATE_VIDEO` o guardar los chunks en IndexedDB a medida que llegan.
- [x] **2.2 Proteger la partida si Safari se cierra.** Tanda 1 hecha: cada trozo de `MediaRecorder` (1 s) se guarda en el store `tramos` (IndexedDB v3) junto con los datos en `grabaciones/enCurso`. Al terminar bien y guardar el video completo se borran. Si al abrir la app quedan trozos, se arma el video, se muestra en la revisión con el aviso "Recuperamos una grabación que se cortó" y pasa a ser la `ultima`. Los chunks siguen también en memoria (ver 2.1). Tanda 2 hecha (decisión del usuario: retomar con un video nuevo): `lib/partidaGuardada.ts` guarda el `Juego` en `localStorage` (`rosco-partida`) en cada acción y como mucho una vez por segundo en los TICK; se borra al llegar a `fin` o al reiniciar/detener en plena partida. Al abrir, si hay una partida a medias aparece "Retomar partida" (inicio y columna de botones); la acción `RETOMAR` usa `prepararRetomar` (pura) y deja la partida en `esperandoTurno` del jugador que estaba jugando, con un video nuevo que arranca al tocar "Empezar turno" (`reanudarGrabacionPorTurno` empieza a grabar si no hay recorder). Los dos videos quedan separados; el segundo pisa el respaldo del primero, por eso el aviso pide guardarlo antes. Antes: Guardar los chunks por trocitos en IndexedDB mientras se graba y guardar el estado del juego (serializable) para poder retomar. Es lo más grande de la etapa; dividirlo en tandas.
- [ ] **2.3 Android.** Probar cámara, audio, formato `.webm`, compartir y descarga.
- [x] **2.4 Casos límite.** Hecho en el canvas: `ajustarTexto` en `dibujo.ts` achica la fuente y, si no alcanza, corta con "…" (nombre de arriba hasta 740 px para no pisar el rosco, nombres del marcador hasta 430 px, nombres de resultados y mensaje final). "1 acierto"/"1 error" en singular. La pista ya se cortaba bien en 3 líneas. Antes: Pistas y nombres muy largos en el canvas (la pista admite 3 líneas, de 44 px a 32 px), banco grande en la vista previa, 4 jugadores con nombres de 20 caracteres en el marcador.
- [x] **2.5** Hecho: `componentes/DialogoConfirmacion.tsx` para descartar el video y borrar entradas del banco; la pantalla de revisión ahora tiene scroll. Antes: Reemplazar `window.confirm` por un diálogo propio si no se hizo en 0.1.

### Etapa 3: PWA y offline (mediana)

- [x] `manifest` con `orientation: landscape`, íconos, nombre y `display: standalone`. Hecho: `app/manifest.ts`, íconos en `public/icon-*.png` (generados con un script, rosco con una R) y `app/apple-icon.png`; `appleWebApp` y `themeColor` en `layout.tsx`. iOS ignora `orientation` del manifest.
- [x] Service worker escrito a mano (sin dependencias) para cachear la app y los sonidos y que abra sin red. Hecho: `public/sw.js` (cache `rosco-v1-app`): página con red primero y 3 s de límite, `/_next/static` con caché primero, sonidos/íconos/manifest con caché primero y actualización. `componentes/RegistroServiceWorker.tsx` lo registra solo en producción y a los 4 s le pasa los archivos ya cargados. Cuidado: una respuesta 404 sin leer el cuerpo dejaba trabada la instalación; se cancela el cuerpo. Los archivos viejos de `/_next/static` se acumulan hasta cambiar `VERSION`. Probado offline en Chromium; falta modo avión en iPhone.
- [x] Documentar cómo instalar en el iPhone: `README.md`. Una PWA instalada es la excepción al borrado de datos de Safari tras ~7 días sin abrir el sitio.
- [ ] Verificar que cámara, grabación, audio y Wake Lock siguen funcionando en modo instalado.

### Etapa 4: pulido de uso (varias tareas chicas)

- [x] Botón de efectos (abajo a la izquierda, con la cámara abierta): parlante y video / solo video / apagados. `lib/preferencias.ts` (`rosco-preferencias`) y `Sonidos.ajustarModo`. Falta: ajuste fino de `GANANCIA_SONIDOS_PARLANTE` y `GANANCIA_SONIDOS_GRABACION` según lo que el usuario escuche.
- [x] Botón "Voz": `lib/voz.ts` anuncia "Turno de X" con `speechSynthesis` al iniciar, al pasar a esperar turno y al retomar. Solo en vivo. Desactivada por defecto; al activarla dice "Voz activada" dentro del toque (iOS lo exige).
- [x] Priorizar entradas que menos salieron: `lib/usoBanco.ts` (`rosco-usos`, clave letra + respuesta normalizada) suma usos al iniciar cada partida; `sortearRoscos` ordena (estable) por usos después de mezclar.
- [ ] Ajustes del aspecto de las letras tocando el objeto `TEMA` en `dibujo.ts`.
- [ ] Migración a Tailwind: opcional, solo si el usuario la pide, en un paso aparte y probado en iPhone.

### Etapa 5: Supabase, paso 4 (grande, opcional)

Sirve para compartir y sincronizar el banco entre dispositivos o personas. No hace falta para jugar. Requiere aprobación explícita del usuario antes de empezar (agrega una dependencia, variables de entorno y cuenta externa).

Hecha la parte de código (2026-12-07), sin dependencias nuevas (API REST a mano):
- [x] **5.1** `supabase/esquema.sql`: tabla `palabras` (con `owner uuid default auth.uid()`), índice por letra, RLS (lectura pública; insertar/editar/borrar solo `auth.uid() = owner`) y grants. Lo corre el usuario en el SQL Editor.
- [x] **5.2** Login con mail y contraseña (`/auth/v1/token?grant_type=password`), renovación con `refresh_token`. Se descartó el código por mail porque en el plan gratis de Supabase no se pueden editar las plantillas sin SMTP propio. Sesión en `localStorage` (`rosco-nube-sesion`). Variables: `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (o `..._ANON_KEY`); sin ellas la sección no aparece. Registros nuevos desactivados; el único usuario es el dueño (proyecto `dbveblkqknxpzzbydaak`).
- [x] **5.3** `lib/nube.ts`: al abrir la app se sincroniza en segundo plano; el juego nunca usa la red. Cada entrada local tiene `sincronizada`. Con sesión: borra en la nube lo borrado acá (lista `borradas` en `rosco-nube`), sube lo no sincronizado (upsert por id; si la nube ya tiene la misma consigna se usa la de la nube) y baja todo. Sin sesión: solo baja; lo local que nunca se subió se conserva y lo borrado acá queda oculto. Ediciones offline: quedan sin sincronizar y se suben en la próxima sincronización con sesión. `fusionarConNube` es pura.
- [x] **5.4** En el banco, sección "Banco en la nube" (`componentes/SeccionNube.tsx`): sincronizar, entrar como dueño, salir. Con sesión, cada cambio del banco se sube solo. Importar y exportar JSON siguen igual.
- Probado contra un servidor falso que imita la API (dos dispositivos: dueño sube, el otro baja, borrado y edición se propagan, lo local del otro se conserva). Falta probarlo con un proyecto Supabase real.
- Nota: el plan gratuito de Supabase pausa el proyecto tras un período de inactividad; verificar la condición vigente.

### Más adelante (fuera de este plan)

Multi-teléfono con Supabase Realtime. El reducer serializable ya deja la base preparada.

---

## 4. Orden propuesto

0 → 1 → 2 → 3 → 4 → 5.

Cambia respecto del acuerdo original (3 → 5 → 4 → 6): Supabase queda al final porque no hace falta para jugar y grabar, y la robustez y la PWA aportan más valor inmediato. Si el usuario quiere compartir el banco antes, la etapa 5 sube.

## 5. Cómo entregar cada etapa

1. Leer el código real de los archivos involucrados antes de modificarlos.
2. Implementar en tandas chicas si la tarea es grande.
3. Verificar con lint, tsc y build.
4. Commit y push según la sección 1.
5. En el reporte final: archivos nuevos y modificados, decisiones tomadas, partes no resueltas y diferencias contra lo pedido, aunque parezcan menores.
6. Esperar la prueba del usuario en el iPhone antes de pasar a la etapa siguiente.
