#!/bin/sh
# Arranque en internet (Railway). La base, las fotos y la clave de sesiones viven en el disco /data
set -e
if ! grep -q ' /data ' /proc/mounts; then
  echo "Falta el disco: agrega un Volume con ruta /data (sin él se perderían los datos)"
  exit 1
fi
mkdir -p /data/uploads
# La clave de las sesiones del panel se crea una sola vez y nunca sale del servidor
if [ -z "$JWT_SECRET" ]; then
  [ -s /data/.jwt ] || (umask 077; openssl rand -hex 48 > /data/.jwt)
  JWT_SECRET=$(cat /data/.jwt)
  export JWT_SECRET
fi
# Si la base va a cambiar de forma, antes se guarda una copia al lado. Si la copia falla, no se sigue
if [ -s /data/tienda.db ] && ! npx prisma migrate status >/dev/null 2>&1; then
  node copia.mjs /data/tienda.db "/data/antes-de-actualizar-$(date +%Y%m%d-%H%M%S).db"
fi
npx prisma migrate deploy
exec node dist/index.js
