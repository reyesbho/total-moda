FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .

# Variables VITE_* se incrustan en el bundle en tiempo de build (ver .env.example)
ARG VITE_API_URL=
ARG VITE_STORE_WHATSAPP=
ARG VITE_STORE_ADDRESS=
ARG VITE_STORE_HOURS=
ARG VITE_STORE_MAPS_URL=
RUN npm run build

FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
