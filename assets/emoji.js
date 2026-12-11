/**
 * Lógica pura del buscador de emojis (emojis.html), sin DOM: búsqueda, tonos de piel y formatos de código.
 * Los datos están en assets/emojis-datos.js (window.DevEmojis). UMD-ish: window.DevEmoji / module.exports.
 */
(function (raiz, fabrica) {
  if (typeof module === 'object' && module.exports) module.exports = fabrica();
  else raiz.DevEmoji = fabrica();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /** Año de publicación de cada versión de Emoji, para el filtro de compatibilidad. */
  const ANIOS = {
    0.6: 2010, 0.7: 2014, 1: 2015, 2: 2015, 3: 2016, 4: 2016, 5: 2017, 11: 2018, 12: 2019, 12.1: 2019,
    13: 2020, 13.1: 2020, 14: 2021, 15: 2022, 15.1: 2023, 16: 2024, 17: 2025, 18: 2026,
  };

  /** Minúsculas y sin tildes: "Corazón" y "corazon" buscan lo mismo. La ñ se conserva. */
  function normalizar(s) {
    return String(s).toLowerCase().replace(/ñ/g, '\u0000').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\u0000/g, 'ñ');
  }

  /** Convierte una fila de los datos en un objeto. */
  function entrada(fila, grupo, subgrupo) {
    const [emoji, nombre, ingles, version, claves, tonos] = fila;
    return {
      emoji, nombre, ingles, version, claves, grupo, subgrupo,
      tonos: tonos ? tonos.split(' ') : null,
      texto: normalizar(`${nombre} ${ingles} ${claves} ${subgrupo}`),
      nombreNorm: normalizar(nombre),
    };
  }

  /** Aplana los grupos de emojis-datos.js a una lista de entradas. */
  function aplanar(datos) {
    const lista = [];
    for (const g of datos.grupos) for (const s of g.sub) for (const f of s.e) lista.push(entrada(f, g.nombre, s.nombre));
    return lista;
  }

  /**
   * Busca en la lista. Cada palabra de la consulta debe aparecer (al principio de alguna palabra) en el
   * nombre, el nombre en inglés, las palabras clave o la subcategoría. Si la consulta contiene emojis,
   * devuelve esos emojis. Ordena: nombre exacto, nombre que empieza igual, palabra del nombre, resto.
   */
  function buscar(lista, consulta) {
    const q = normalizar(consulta).trim();
    if (!q) return [];
    const exactos = lista.filter((e) => consulta.includes(e.emoji) || (e.tonos && e.tonos.some((t) => consulta.includes(t))));
    if (exactos.length) return exactos;
    const palabras = q.split(/\s+/);
    const res = [];
    for (const e of lista) {
      if (!palabras.every((p) => e.texto.startsWith(p) || e.texto.includes(' ' + p) || e.texto.includes(':' + p))) continue;
      let puntos = 3;
      if (e.nombreNorm === q) puntos = 0;
      else if (e.nombreNorm.startsWith(q)) puntos = 1;
      else if (palabras.every((p) => e.nombreNorm.startsWith(p) || e.nombreNorm.includes(' ' + p))) puntos = 2;
      res.push([puntos, e]);
    }
    return res.sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  }

  /** Variante con el tono de piel elegido (0 = ninguno, 1 a 5 = claro a oscuro), o el emoji base. */
  function conTono(e, tono) {
    return tono && e.tonos ? e.tonos[tono - 1] : e.emoji;
  }

  const hex = (n, ancho) => n.toString(16).toUpperCase().padStart(ancho, '0');

  /** El emoji escrito de varias formas, para pegarlo en código. */
  function formatos(emoji) {
    const cps = [...emoji].map((c) => c.codePointAt(0));
    const utf16 = [];
    for (let i = 0; i < emoji.length; i++) utf16.push(emoji.charCodeAt(i));
    const utf8 = [...new TextEncoder().encode(emoji)];
    return [
      { id: 'emoji', nombre: 'Emoji', valor: emoji },
      { id: 'unicode', nombre: 'Unicode', valor: cps.map((c) => 'U+' + hex(c, 4)).join(' ') },
      { id: 'html', nombre: 'HTML', valor: cps.map((c) => `&#x${hex(c, 0)};`).join('') },
      { id: 'css', nombre: 'CSS (content)', valor: '"' + cps.map((c) => '\\' + hex(c, 0)).join(' ') + '"' },
      { id: 'js', nombre: 'JavaScript', valor: cps.map((c) => `\\u{${hex(c, 0)}}`).join('') },
      { id: 'java', nombre: 'Java / JSON / C#', valor: utf16.map((c) => '\\u' + hex(c, 4)).join('') },
      { id: 'python', nombre: 'Python', valor: cps.map((c) => (c > 0xffff ? '\\U' + hex(c, 8) : '\\u' + hex(c, 4))).join('') },
      { id: 'utf8', nombre: 'Bytes UTF-8', valor: utf8.map((b) => hex(b, 2)).join(' ') },
      { id: 'url', nombre: 'URL', valor: encodeURIComponent(emoji) },
    ];
  }

  /** Versiones presentes en la lista, de menor a mayor. */
  function versiones(lista) {
    return [...new Set(lista.map((e) => e.version))].sort((a, b) => a - b);
  }

  return { ANIOS, normalizar, aplanar, buscar, conTono, formatos, versiones };
});
