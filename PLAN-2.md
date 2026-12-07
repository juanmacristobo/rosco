# Rosco: plan 2, modo fiesta

Continúa a `PLAN.md` (etapas 0 a 5 terminadas y probadas el 2026-12-07). Mismas reglas de trabajo: una etapa por vez, sin dependencias nuevas sin aprobación, commits como Juanma sin firma, todo a `main`, y al final de cada etapa una lista corta de qué probar en el iPhone.

Funciones elegidas por el usuario: 1 partida rápida, 3 modo TV, 4 modo equipos, 5 categorías, 8 resumen compartible, 10 preguntas de amigos por QR.

---

## Etapa 1: partida rápida (chica)

Objetivo: de abrir la app a jugar en unos 5 segundos.

- [x] Botón **Partida rápida** en la pantalla de inicio (si ya hay una configuración guardada).
- [x] Usa los jugadores y el tiempo de la última vez (`rosco-config`), sortea solo con el banco local y abre la cámara con la partida lista para el botón de iniciar. Sin pasar por la vista previa.
- [x] Si el banco no alcanza para sortear, muestra en la pantalla de inicio las letras que faltan.
- [x] Mezclar orden de jugadores: ya existía en Preparar partida.
- [ ] Las etapas 2 y 3 suman a lo recordado las categorías y el modo equipos.

## Etapa 2: categorías (mediana)

Objetivo: elegir "solo farándula", "solo pop", "mezcla", según el grupo.

- [x] `EntradaBanco` suma `categorias: string[]` (una entrada puede tener varias). Exportar e importar JSON las incluye; los JSON viejos sin categorías siguen entrando.
- [x] Lista inicial de categorías: Farándula, Pop y música, Orgullo LGBTIQ+, Argentina, Cultura general (editable: se pueden crear nuevas escribiendo el nombre).
- [x] Etiquetar las 189 entradas de `data/banco-personalizado.json` con esas categorías (propuesta mía, revisable en el Banco).
- [x] Banco: chips de categoría al crear o editar, y filtro por categoría en la lista.
- [x] Preparar partida: elegir una o varias categorías (o "Todas"). El sorteo usa solo esas; si una letra no alcanza, completa con otras categorías y lo avisa en la vista previa.
- [x] Supabase: columna `categorias text[]` en `palabras` (`supabase/categorias.sql`, se corre una vez en el SQL Editor) y sincronización.

Notas: "Cargar banco de ejemplo" ahora suma también `data/banco-personalizado.json`; si una entrada ya estaba, le agrega las categorías (lo mismo al importar un JSON). La bajada de la nube usa `select=*` para no romperse si falta la columna; la subida sí la necesita.

## Etapa 3: modo equipos (mediana)

Objetivo: jugar de a muchos en 2 equipos.

- [x] En Preparar partida, selector **Individual / Equipos**.
- [x] En equipos: 2 equipos con nombre editable y lista de integrantes (hasta 8 por equipo). Botón **Armar equipos al azar** a partir de una lista de nombres.
- [x] Cada equipo juega un rosco con un reloj, como hoy un jugador.
- [x] Dentro del equipo responde un integrante por letra, rotando: el canvas muestra "Responde: Nombre" y el botón de empezar turno también. Así todos participan.
- [x] Resultados por equipo, con los integrantes abajo del nombre.
- [x] Partida rápida recuerda el modo y los equipos.

Notas: el integrante que responde se muestra debajo del marcador, en el cartel del turno y en el botón de empezar turno. La rotación sigue entre turnos (no vuelve al primero). La voz (speechSynthesis) se sacó entera a pedido del usuario: en el iPhone no se escuchaba y no la quiere.

## Etapa 4: preguntas de amigos por QR (mediana)

Objetivo: que los amigos sumen preguntas desde su celular y vos las apruebes.

- [x] Página pública `/sumar`: el amigo pone su nombre, letra, tipo (empieza/contiene), pista, respuesta y categoría. Misma validación que el Banco.
- [x] Supabase: tabla `propuestas` (`supabase/propuestas.sql`) (cualquiera puede insertar, solo el dueño puede leer, aprobar o borrar), con límites de largo en la base para frenar spam.
- [x] En el Banco, con sesión de dueño: sección **Propuestas** con contador; aprobar (pasa a `palabras` y al banco local), editar antes de aprobar, o rechazar.
- [x] Botón **Invitar a sumar preguntas** en el Banco con el link a `/sumar` (compartir o copiar).
- [x] QR en ese mismo cartel (dependencia `qrcode`, aprobada por el usuario).
- [ ] Decisión pendiente: generar el QR con una dependencia chica (`qrcode`) o escribirlo a mano. Lo pregunto al llegar a esta etapa.

## Etapa 5: modo TV (grande)

Objetivo: que todos vean el rosco en la tele.

- [x] Opción inmediata, sin código: duplicar pantalla del iPhone con AirPlay (Centro de control → Duplicar pantalla). Queda documentado en el README.
- [x] Opción buena: página `/tv` para abrir en una tele, una compu o una tablet. Muestra el rosco grande, el reloj, la pista y el turno, sin la cámara.
- [x] El iPhone abre una **sala** (código de 4 letras con QR) y manda el estado del juego en vivo por Supabase Realtime (canal de broadcast, sin tabla y sin dependencias: WebSocket a mano). La tele se une con el código.
- [x] La respuesta correcta nunca se manda a la tele hasta que se revela.
- [x] Si se corta la conexión, el juego en el iPhone sigue igual; la tele se reconecta sola.

Notas: botón redondo de tele en los controles de la cámara (solo con la nube configurada). Se manda el mismo `DatosDibujo` que dibuja el canvas (sin respuestas), como mucho ~6 veces por segundo y un reenvío cada 3 s; la tele pide el estado al conectarse. Probado contra un servidor simulado; falta probar con Supabase real.

## Etapa 6: resumen compartible (grande)

Objetivo: un clip corto para mandar al grupo.

- [x] Durante la grabación se marcan momentos: errores, el último pasapalabra, cada fin de turno y el final con resultados.
- [x] En la pantalla de revisión, botón **Hacer resumen**: arma un clip de 30 a 45 segundos con esos momentos (unos segundos antes y después de cada uno) con un cartel inicial y el cartel de resultados que ya queda grabado al final.
- [x] Se arma en el teléfono reproduciendo el video y regrabando los tramos (tarda lo mismo que dura el clip; sin dependencias).
- [x] Compartir o descargar el clip igual que el video completo.

Notas: los momentos se guardan en `localStorage` (`rosco-momentos`) con el tiempo del video sin pausas, así sirve también para un video recuperado. Máximo 40 s; prioridad: final, errores, tiempo agotado, pasapalabras, aciertos. El clip sale a 1280 px de ancho. Probado en Chromium; falta el iPhone.

---

## Orden propuesto

1 → 2 → 3 → 4 → 5 → 6.

Partida rápida primero porque es chica y se nota en cada juntada. Categorías antes que QR para que los amigos ya puedan elegir categoría. TV y resumen al final porque son las más grandes y no cambian cómo se juega.
