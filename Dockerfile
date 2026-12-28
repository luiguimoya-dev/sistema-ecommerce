# La tienda completa (API + páginas) en un solo servidor. Railway usa este archivo solo.
FROM node:26-slim AS tienda
WORKDIR /repo/app
COPY app/package*.json ./
RUN npm ci
COPY app/ ./
RUN npm run build

FROM node:26-slim
# openssl: lo necesita Prisma. fonts-liberation: reemplaza a Arial en las imágenes para WhatsApp y el catálogo
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates fontconfig fonts-liberation && rm -rf /var/lib/apt/lists/*
WORKDIR /repo/server
COPY server/package*.json ./
COPY server/prisma ./prisma
RUN npm ci && npx prisma generate
COPY server/tsconfig.json ./
COPY server/src ./src
RUN npm run build
COPY --from=tienda /repo/app/dist /repo/app/dist

# La base y las fotos viven en el disco permanente montado en /data
ENV NODE_ENV=production TZ=America/La_Paz DATABASE_URL=file:/data/tienda.db UPLOAD_DIR=/data/uploads

COPY server/iniciar.sh server/copia.mjs ./
CMD ["sh", "iniciar.sh"]
