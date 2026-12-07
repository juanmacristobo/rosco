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

## Desarrollo

- `npm run dev`: servidor de desarrollo.
- Verificación: `npm run lint`, `npx tsc --noEmit` y `npm run build`.
- El service worker (`public/sw.js`) solo se registra en producción.
- Más detalle del proyecto y del plan en `rosco-traspaso.md`.
