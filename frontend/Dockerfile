FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
# Vite incrusta las variables VITE_* en el bundle en tiempo de build (no de
# runtime), por eso se reciben como build args en vez de "environment:".
ARG VITE_USUARIOS_API_URL
ARG VITE_PELICULAS_API_URL
ARG VITE_RESERVAS_API_URL
ENV VITE_USUARIOS_API_URL=$VITE_USUARIOS_API_URL
ENV VITE_PELICULAS_API_URL=$VITE_PELICULAS_API_URL
ENV VITE_RESERVAS_API_URL=$VITE_RESERVAS_API_URL
RUN npm run build

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package*.json ./
RUN npm ci --omit=dev
COPY --from=build /app/dist ./dist
EXPOSE 5173
CMD ["npx", "vite", "preview", "--host", "0.0.0.0", "--port", "5173"]
