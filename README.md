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

## Banco compartido en Supabase (opcional)

Sin configurar nada, la app funciona igual con el banco guardado en el teléfono. Para compartir el banco entre teléfonos:

1. Crear un proyecto en [supabase.com](https://supabase.com).
2. En **SQL Editor**, pegar y correr `supabase/esquema.sql`.
3. En **Authentication → Users**, crear tu usuario (Add user → con tu mail). Después, en **Authentication → Sign In / Providers**, desactivar "Allow new users to sign up".
4. En **Authentication → Emails**, en las plantillas "Magic link" y "Confirm sign up", poner el código en lugar del link, por ejemplo: `Tu código para Rosco: {{ .Token }}`.
5. En **Project Settings → API Keys**, copiar la URL del proyecto y la clave publicable (`sb_publishable_...`).
6. En Vercel, **Settings → Environment Variables**, agregar `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` y volver a desplegar.
7. En la app: Banco de palabras → Banco en la nube → Entrar como dueño. Al entrar se sube tu banco local.
