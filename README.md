# dev-tools

Herramientas para el día a día en desarrollo de software. Sí, ya existen por allí cosas parecidas, pero no confío en ellas :P

**Web:** https://arquitechthor.github.io/dev-tools/

Todo se ejecuta en el navegador: sin servidor, sin cookies, sin analítica y sin librerías de terceros. Es HTML, CSS y
JavaScript sin compilar, así que lo que hay en este repositorio es exactamente lo que se ejecuta.

## Herramientas

- **[JSON formatter](https://arquitechthor.github.io/dev-tools/json-formatter.html):** formatea, minifica y valida JSON.
  Usa un analizador propio en lugar de `JSON.parse`, así que da errores en español con línea y columna, conserva los
  números tal cual (sin redondear IDs de 64 bits) y avisa de las claves repetidas.
- **[Emojis](https://arquitechthor.github.io/dev-tools/emojis.html):** todos los emojis de Unicode por categorías para
  copiar y pegar, con nombres en español, tonos de piel, filtro de compatibilidad (detecta qué versión de Emoji muestra
  tu sistema) y su código en HTML, CSS, JavaScript, Java, Python, UTF-8 y URL.

## Desarrollo

No hay paso de compilación ni dependencias. Para probar en local, sirve la carpeta con cualquier servidor estático
(por ejemplo `python -m http.server`) y abre `http://localhost:8000`.

Pruebas del analizador de JSON (Node 18+):

```bash
node scripts/probar-json.mjs
node scripts/probar-emojis.mjs
```

La lista de emojis (`assets/emojis-datos.js`) se genera con `scripts/generar-emojis.mjs` a partir de los archivos
oficiales de Unicode y CLDR; el propio script explica de dónde descargarlos. La web no descarga nada.

## Licencia

[GPL-3.0](LICENSE).
