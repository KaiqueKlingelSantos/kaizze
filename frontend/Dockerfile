# syntax=docker/dockerfile:1
# Build a partir da raiz:  docker build -f frontend/Dockerfile --build-arg VITE_SERVER_URL=https://api.exemplo.com .
FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY shared/package.json shared/
COPY backend/package.json backend/
COPY frontend/package.json frontend/
RUN npm ci --workspace @kaizze/frontend --workspace @kaizze/shared --include-workspace-root
COPY tsconfig.base.json ./
COPY shared shared
COPY frontend frontend
ARG VITE_SERVER_URL=""
ENV VITE_SERVER_URL=$VITE_SERVER_URL
RUN npm run build --workspace @kaizze/frontend

FROM nginx:1.27-alpine
COPY frontend/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/frontend/dist /usr/share/nginx/html
EXPOSE 80
