# Sistema de Evaluación Institucional · Frontend (SEV Veracruz)

Aplicación web en **React 19 + Vite** para el Sistema de Evaluación Diagnóstica de Instituciones
de Educación Superior de la Secretaría de Educación de Veracruz. Incluye registro institucional,
consulta de folios, cuestionario de autoevaluación, tableros por rol, reportes XLSX y
administración de usuarios, periodos, instrumento y bitácora.

> Despliegue en producción: **[../sistema-sep-produccion/README-DESPLIEGUE.md](../sistema-sep-produccion/README-DESPLIEGUE.md)**.

---

## Desarrollo

Requisitos: Node.js 20+, backend en <http://localhost:4000>.

```powershell
npm.cmd install
copy .env.example .env      # opcional: VITE_API_URL=/api
npm.cmd run dev
```

Vite sirve en <http://localhost:5173> y redirige `/api` al backend (`vite.config.js`).

## Compilación

```powershell
npm.cmd run build
npm.cmd run preview
```

El resultado queda en `dist/`.

## Variables

| Variable | Descripción |
|---|---|
| `VITE_API_URL` | URL base de la API, con prefijo `/api`. Por defecto `/api` (mismo dominio vía Caddy o proxy de Vite) |
| `VITE_SITE_URL` | URL HTTPS pública del frontend, sin `/` final; se usa para generar `sitemap.xml` |

En Vercel/Netlify se configura en el panel del proyecto **antes** de compilar, porque Vite la
inserta en tiempo de build:

```
VITE_API_URL=https://api.midominio.gob.mx/api
VITE_SITE_URL=https://sistema-sep.vercel.app
```

## Vercel (recomendado para el frontend)

El frontend es estático: Vercel lo compila y sirve por HTTPS con certificado válido, por lo que
**desaparece la advertencia de “sitio no seguro”** que aparece en local con el certificado interno
de Caddy.

1. Importe el repositorio `sistema-sep-evaluacion-frontend` en Vercel.
2. Framework: **Vite**. Build: `npm run build`. Output: `dist`.
3. En **Settings → Environment Variables → Production**, defina:

   ```text
   VITE_API_URL=https://SU-API.up.railway.app/api
   ```

   Debe incluir `https://` y terminar en `/api`. Vite la inserta en tiempo de compilación.
4. Deploy. Copie el dominio final, por ejemplo `https://sistema-sep.vercel.app`.
5. En el backend (Railway) actualice `APP_URL` y `CORS_ORIGIN` con ese dominio exacto y
   reinicie el servicio. Sin ese paso el navegador bloqueará las peticiones por CORS.
6. Abra el dominio de Vercel y pruebe el login.

`vercel.json` ya resuelve las rutas de React Router sin capturar `/api`; si falta `VITE_API_URL`, las solicitudes a la API fallarán claramente en lugar de devolverse como HTML con error 405.

### Sobre cookies y sesión

El sistema **no usa cookies**: la sesión viaja en la cabecera `Authorization: Bearer`. Esto es
intencional y es lo correcto cuando el frontend (`vercel.app`) y la API (`railway.app`) están en
dominios distintos, porque los navegadores bloquean cada vez más las cookies de terceros. No hay
que activar `withCredentials` ni cookies `SameSite=None`. La seguridad la da HTTPS + JWT firmado
+ CORS restringido al dominio de Vercel.

Si en el futuro el frontend y la API comparten el mismo dominio (servidor de la SEV con Caddy),
se podría migrar a cookies httpOnly; en Vercel + API separada no se recomienda.

## Rutas de SPA

- Docker/Nginx: `nginx.conf` redirige cualquier ruta a `index.html`.
- Vercel: `vercel.json`.
- Netlify: `netlify.toml` y `public/_redirects`.

Sin estos archivos, recargar `/login` o `/dashboard` devuelve 404.
