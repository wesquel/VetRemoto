# syntax=docker/dockerfile:1

# ============================================================================
# Build stage — `environment.ts` (usado no build "production") ja aponta pra
# `/api/v1` relativo, pensado pra rodar atras do mesmo nginx que serve os
# estaticos (ver nginx.conf) — sem isso o container precisaria de CORS liberado
# entre origens diferentes, o que essa imagem evita de proposito.
# ============================================================================
FROM node:24-alpine AS build
WORKDIR /workspace

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npx ng build

# ============================================================================
# Runtime stage — nginx servindo os estaticos + fazendo proxy de /api pro
# backend (nome de servico `backend` resolvido via docker-compose/DNS interno).
# ============================================================================
FROM nginx:1.27-alpine
COPY --from=build /workspace/dist/vetremoto-web/browser /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80
