// Pruebas de assets/emoji.js y de los datos de assets/emojis-datos.js, sin dependencias: node scripts/probar-emojis.mjs
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
const { ANIOS, normalizar, aplanar, buscar, conTono, formatos, versiones } = require('../assets/emoji.js');
const datos = require('../assets/emojis-datos.js');

let fallos = 0;
const caso = (nombre, fn) => {
  try { fn(); console.log('ok   ', nombre); } catch (e) { fallos++; console.log('FALLO', nombre, '\n     ', e.message); }
};
const lista = aplanar(datos);
const primero = (q) => buscar(lista, q)[0]?.emoji;
const valor = (emoji, id) => formatos(emoji).find((f) => f.id === id).valor;

caso('hay nueve categorías', () => assert.equal(datos.grupos.length, 9));
caso('más de 1900 emojis', () => assert.ok(lista.length > 1900, String(lista.length)));
caso('sin emojis repetidos', () => assert.equal(new Set(lista.map((e) => e.emoji)).size, lista.length));
caso('todas las versiones tienen año', () => versiones(lista).forEach((v) => assert.ok(ANIOS[v], 'sin año: ' + v)));
caso('todos tienen nombre', () => lista.forEach((e) => assert.ok(e.nombre && e.ingles, e.emoji)));
caso('los tonos son 5 y distintos del base', () => lista.filter((e) => e.tonos).forEach((e) => {
  assert.equal(e.tonos.length, 5, e.emoji);
  assert.ok(!e.tonos.includes(e.emoji), e.emoji);
}));
caso('los tonos de piel no salen como emojis sueltos', () => assert.ok(!lista.some((e) => /\u{1F3FB}|\u{1F3FF}/u.test(e.emoji))));

caso('normaliza tildes y mayúsculas', () => assert.equal(normalizar('Corazón ROJO'), 'corazon rojo'));
caso('conserva la ñ', () => assert.equal(normalizar('España'), 'españa'));
caso('busca en español', () => assert.equal(primero('pulgar hacia arriba'), '👍'));
caso('busca sin tildes', () => assert.ok(buscar(lista, 'corazon rojo').some((e) => e.emoji === '❤️')));
caso('busca en inglés', () => assert.ok(buscar(lista, 'thumbs up').some((e) => e.emoji === '👍')));
caso('busca por palabra clave', () => assert.ok(buscar(lista, 'fiesta').length > 0));
caso('busca por principio de palabra', () => assert.ok(buscar(lista, 'gat').some((e) => e.emoji === '🐱')));
caso('no busca en mitad de palabra', () => assert.ok(!buscar(lista, 'ato').some((e) => e.emoji === '🐱')));
caso('nombre exacto primero', () => assert.equal(primero('gato'), '🐈'));
caso('bandera de España', () => assert.equal(primero('bandera españa'), '🇪🇸'));
caso('pegar un emoji lo encuentra', () => assert.equal(primero('😀'), '😀'));
caso('pegar una variante de tono encuentra el base', () => assert.equal(primero('👍🏽'), '👍'));
caso('consulta vacía no devuelve nada', () => assert.equal(buscar(lista, '  ').length, 0));

const pulgar = lista.find((e) => e.emoji === '👍');
caso('sin tono devuelve el base', () => assert.equal(conTono(pulgar, 0), '👍'));
caso('tono medio', () => assert.equal(conTono(pulgar, 3), '👍🏽'));
caso('emoji sin tonos ignora el tono', () => assert.equal(conTono(lista.find((e) => e.emoji === '🐈'), 4), '🐈'));

caso('formato Unicode', () => assert.equal(valor('😀', 'unicode'), 'U+1F600'));
caso('formato HTML', () => assert.equal(valor('😀', 'html'), '&#x1F600;'));
caso('formato JavaScript', () => assert.equal(valor('😀', 'js'), '\\u{1F600}'));
caso('formato Java (UTF-16)', () => assert.equal(valor('😀', 'java'), '\\uD83D\\uDE00'));
caso('formato Python', () => assert.equal(valor('😀', 'python'), '\\U0001F600'));
caso('formato CSS', () => assert.equal(valor('😀', 'css'), '"\\1F600"'));
caso('formato UTF-8', () => assert.equal(valor('😀', 'utf8'), 'F0 9F 98 80'));
caso('formato con varios puntos de código', () => assert.equal(valor('❤️', 'unicode'), 'U+2764 U+FE0F'));
caso('Python con BMP', () => assert.equal(valor('❤️', 'python'), '\\u2764\\uFE0F'));

console.log(fallos ? `\n${fallos} fallo(s)` : '\nTodo bien');
process.exit(fallos ? 1 : 0);
