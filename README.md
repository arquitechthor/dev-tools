# JSON Formatter

Formatea, minifica y valida JSON en el navegador. Usa un analizador propio en lugar de `JSON.parse`, así que da
errores en español con línea y columna, conserva los números tal cual (sin redondear IDs de 64 bits) y avisa de las
claves repetidas. Sí, ya existen por allí cosas parecidas, pero no confío en ellas :P

**Web:** https://arquitechthor.github.io/json-formatter/

Todo se ejecuta en el navegador: sin servidor, sin cookies, sin analítica y sin librerías de terceros. Es HTML, CSS y
JavaScript sin compilar, así que lo que hay en este repositorio es exactamente lo que se ejecuta. No necesita cuenta:
es una de las herramientas públicas de [Kopi Tools](https://kopitools.link/#herramientas-publicas), junto con
[Emojis](https://github.com/arquitechthor/emojis).

Antes este repositorio se llamaba `dev-tools` e incluía también el buscador de emojis, que ahora vive en
[arquitechthor/emojis](https://github.com/arquitechthor/emojis). Las direcciones antiguas
(`arquitechthor.github.io/dev-tools/...`) redirigen a las nuevas.

## Desarrollo

No hay paso de compilación ni dependencias. Para probar en local, sirve la carpeta con cualquier servidor estático
(por ejemplo `python -m http.server`) y abre `http://localhost:8000`.

Pruebas del analizador de JSON (Node 18+):

```bash
node scripts/probar-json.mjs
```

## Licencia

[GPL-3.0](LICENSE).
