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

En Vercel/Netlify se configura en el panel del proyecto **antes** de compilar, porque Vite la
inserta en tiempo de build:

```
VITE_API_URL=https://api.midominio.gob.mx/api
```

## Rutas de SPA

- Docker/Nginx: `nginx.conf` redirige cualquier ruta a `index.html`.
- Vercel: `vercel.json`.
- Netlify: `netlify.toml` y `public/_redirects`.

Sin estos archivos, recargar `/login` o `/dashboard` devuelve 404.
