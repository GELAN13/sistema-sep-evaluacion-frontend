# Imagen de producción del frontend: compila con Vite y sirve con Nginx.
FROM node:22-alpine AS build

WORKDIR /app

# La URL de la API se fija en tiempo de compilación. Si el frontend y la API
# comparten dominio (Caddy), basta con /api.
ARG VITE_API_URL=/api
ARG VITE_SITE_URL=https://example.invalid
ENV VITE_API_URL=$VITE_API_URL
ENV VITE_SITE_URL=$VITE_SITE_URL

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

FROM nginx:1.27-alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1/ >/dev/null 2>&1 || exit 1

CMD ["nginx", "-g", "daemon off;"]
