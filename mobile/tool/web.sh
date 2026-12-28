#!/bin/sh
# Compila la versión web (iPhone, iPad, Mac) y la deja donde la tienda la publica: /cotizador/
set -e
cd "$(dirname "$0")/.."
flutter build web ${MODO:---release} --no-web-resources-cdn --no-source-maps "$@"
D=../app/public/cotizador
rm -rf "$D" && cp -r build/web "$D"
# Motores de dibujo que esta app no usa
rm -rf "$D"/canvaskit/skwasm* "$D"/canvaskit/wimp* "$D"/canvaskit/webparagraph "$D"/canvaskit/experimental_webparagraph "$D"/.last_build_id
find "$D" -name '*.symbols' -delete
du -sh "$D"
