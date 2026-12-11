/**
 * Genera assets/emojis-datos.js (los datos de emojis.html) a partir de las fuentes oficiales de Unicode:
 *
 *   - emoji-test.txt   https://unicode.org/Public/emoji/latest/emoji-test.txt
 *   - es.json          https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-annotations-full/annotations/es/annotations.json
 *   - es-derivados.json https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-annotations-derived-full/annotationsDerived/es/annotations.json
 *
 * Uso (Node 18+), con los tres archivos ya descargados:
 *   node scripts/generar-emojis.mjs emoji-test.txt es.json es-derivados.json
 *
 * La web nunca descarga nada: los datos quedan incrustados en assets/emojis-datos.js.
 * Solo se incluyen los emojis "fully-qualified" (la forma que deben mostrar teclados y selectores).
 * Las variantes de tono de piel no se listan aparte: cuelgan del emoji base y se eligen con el selector de tono.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const [, , rutaTest, rutaEs, rutaEsDer] = process.argv;
if (!rutaTest || !rutaEs || !rutaEsDer) {
  console.error('Uso: node scripts/generar-emojis.mjs emoji-test.txt es.json es-derivados.json');
  process.exit(1);
}

const GRUPOS = {
  'Smileys & Emotion': 'Caras y emociones',
  'People & Body': 'Personas y cuerpo',
  'Animals & Nature': 'Animales y naturaleza',
  'Food & Drink': 'Comida y bebida',
  'Travel & Places': 'Viajes y lugares',
  Activities: 'Actividades',
  Objects: 'Objetos',
  Symbols: 'Símbolos',
  Flags: 'Banderas',
};
const SUBGRUPOS = {
  'face-smiling': 'Caras sonrientes', 'face-affection': 'Caras con cariño', 'face-tongue': 'Caras con lengua',
  'face-hand': 'Caras con manos', 'face-neutral-skeptical': 'Caras neutras y escépticas', 'face-sleepy': 'Caras de sueño',
  'face-unwell': 'Caras de malestar', 'face-hat': 'Caras con sombrero', 'face-glasses': 'Caras con gafas',
  'face-concerned': 'Caras de preocupación', 'face-negative': 'Caras negativas', 'face-costume': 'Disfraces',
  'cat-face': 'Caras de gato', 'monkey-face': 'Caras de mono', heart: 'Corazones', emotion: 'Emociones',
  'hand-fingers-open': 'Manos abiertas', 'hand-fingers-partial': 'Manos con dedos', 'hand-single-finger': 'Un dedo',
  'hand-fingers-closed': 'Manos cerradas', hands: 'Manos', 'hand-prop': 'Manos con objetos', 'body-parts': 'Partes del cuerpo',
  person: 'Personas', 'person-gesture': 'Gestos', 'person-role': 'Profesiones y roles', 'person-fantasy': 'Fantasía',
  'person-activity': 'Actividades', 'person-sport': 'Deportes', 'person-resting': 'Descanso', family: 'Familia',
  'person-symbol': 'Símbolos de personas',
  'animal-mammal': 'Mamíferos', 'animal-bird': 'Aves', 'animal-amphibian': 'Anfibios', 'animal-reptile': 'Reptiles',
  'animal-marine': 'Animales marinos', 'animal-bug': 'Insectos y bichos', 'plant-flower': 'Flores', 'plant-other': 'Otras plantas',
  'food-fruit': 'Frutas', 'food-vegetable': 'Verduras', 'food-prepared': 'Comida preparada', 'food-asian': 'Comida asiática',
  'food-sweet': 'Dulces', drink: 'Bebidas', dishware: 'Vajilla',
  'place-map': 'Mapas', 'place-geographic': 'Lugares geográficos', 'place-building': 'Edificios', 'place-religious': 'Lugares religiosos',
  'place-other': 'Otros lugares', 'transport-ground': 'Transporte terrestre', 'transport-water': 'Transporte acuático',
  'transport-air': 'Transporte aéreo', hotel: 'Hotel', time: 'Tiempo y relojes', 'sky & weather': 'Cielo y clima',
  event: 'Eventos', 'award-medal': 'Premios y medallas', sport: 'Deportes', game: 'Juegos', 'arts & crafts': 'Arte y manualidades',
  clothing: 'Ropa', sound: 'Sonido', music: 'Música', 'musical-instrument': 'Instrumentos musicales', phone: 'Teléfonos',
  computer: 'Informática', 'light & video': 'Luz y vídeo', 'book-paper': 'Libros y papel', money: 'Dinero', mail: 'Correo',
  writing: 'Escritura', office: 'Oficina', lock: 'Candados', tool: 'Herramientas', science: 'Ciencia', medical: 'Medicina',
  household: 'Hogar', 'other-object': 'Otros objetos',
  'transport-sign': 'Señales de transporte', warning: 'Advertencias', arrow: 'Flechas', religion: 'Religión', zodiac: 'Zodiaco',
  'av-symbol': 'Audio y vídeo', gender: 'Género', math: 'Matemáticas', punctuation: 'Puntuación', currency: 'Monedas',
  'other-symbol': 'Otros símbolos', keycap: 'Teclas', alphanum: 'Letras y números', geometric: 'Formas geométricas',
  flag: 'Banderas varias', 'country-flag': 'Países y regiones', 'subdivision-flag': 'Subdivisiones',
};
const TONOS = ['light', 'medium-light', 'medium', 'medium-dark', 'dark'];
const RE_TONO = /(light|medium-light|medium|medium-dark|dark) skin tone/g;

const anot = {
  ...JSON.parse(readFileSync(rutaEsDer, 'utf8')).annotationsDerived.annotations,
  ...JSON.parse(readFileSync(rutaEs, 'utf8')).annotations.annotations,
};
const buscarAnot = (e) => anot[e] || anot[e.replace(/️/g, '')];
const minus = (s) => s.toLocaleLowerCase('es');

let version = '';
let grupo = null;
let subgrupo = null;
const grupos = [];
const porNombre = new Map(); // nombre inglés → entrada, para colgar los tonos
const sinTraducir = new Set();
let total = 0;
let variantes = 0;

for (const linea of readFileSync(rutaTest, 'utf8').split(/\r?\n/)) {
  let m;
  if ((m = linea.match(/^# Version: (\S+)/))) { version = m[1]; continue; }
  if ((m = linea.match(/^# group: (.+)$/))) {
    const nombre = GRUPOS[m[1]];
    grupo = nombre ? { nombre, sub: [] } : null;
    if (grupo) grupos.push(grupo);
    continue;
  }
  if ((m = linea.match(/^# subgroup: (.+)$/))) {
    if (!grupo) continue;
    if (!SUBGRUPOS[m[1]]) sinTraducir.add(m[1]);
    subgrupo = { nombre: SUBGRUPOS[m[1]] || m[1], e: [] };
    grupo.sub.push(subgrupo);
    continue;
  }
  if (!grupo || !(m = linea.match(/^([0-9A-F ]+?)\s*; fully-qualified\s*# (\S+) E(\d+\.\d+) (.+)$/))) continue;
  const emoji = String.fromCodePoint(...m[1].split(' ').map((h) => parseInt(h, 16)));
  const ver = Number(m[3]);
  const ingles = m[4];

  const tonos = ingles.match(RE_TONO);
  if (tonos) {
    // Variante de tono: solo las de un tono (o el mismo en todas las personas) se cuelgan del emoji base.
    if (new Set(tonos).size !== 1) continue;
    const base = ingles.replace(/(: )?(light|medium-light|medium|medium-dark|dark) skin tone(, )?/g, (_, dosp, _t, coma) => (coma && dosp ? ': ' : ''));
    const ent = porNombre.get(base);
    const i = TONOS.indexOf(tonos[0].replace(' skin tone', ''));
    if (ent && !ent.tonos[i]) { ent.tonos[i] = emoji; variantes++; }
    continue;
  }

  const a = buscarAnot(emoji);
  const nombre = a?.tts?.[0] || ingles;
  const palabras = new Set();
  for (const p of a?.default || []) for (const w of minus(p).split(/\s+/)) palabras.add(w);
  for (const w of minus(nombre).split(/[\s:,]+/)) palabras.delete(w);
  const ent = { emoji, nombre, ingles, ver, claves: [...palabras].filter(Boolean).join(' '), tonos: [] };
  porNombre.set(ingles, ent);
  subgrupo.e.push(ent);
  total++;
}

if (sinTraducir.size) console.warn('Subgrupos sin traducir:', [...sinTraducir].join(', '));

// Formato compacto: [emoji, nombre, nombre en inglés, versión, palabras clave, tonos ('' o 5 variantes separadas por espacio)]
const datos = grupos.map((g) => ({
  nombre: g.nombre,
  sub: g.sub.filter((s) => s.e.length).map((s) => ({
    nombre: s.nombre,
    e: s.e.map((x) => [x.emoji, x.nombre, x.ingles, x.ver, x.claves, x.tonos.filter(Boolean).length === 5 ? x.tonos.join(' ') : '']),
  })),
}));

const salida = `/**
 * Datos de emojis.html, generados por scripts/generar-emojis.mjs. No editar a mano.
 * Fuente: Unicode emoji-test.txt (Emoji ${version}) y nombres en español de Unicode CLDR.
 * © Unicode, Inc. — https://www.unicode.org/terms_of_use.html
 * ${total} emojis + ${variantes} variantes de tono de piel.
 * Cada emoji: [emoji, nombre, nombre en inglés, versión de Emoji, palabras clave, tonos (5 variantes separadas por espacio o '')]
 */
(function (raiz, datos) {
  if (typeof module === 'object' && module.exports) module.exports = datos;
  else raiz.DevEmojis = datos;
})(typeof self !== 'undefined' ? self : this, {
version: ${JSON.stringify(version)},
grupos: ${JSON.stringify(datos)}
});
`;
const destino = fileURLToPath(new URL('../assets/emojis-datos.js', import.meta.url));
writeFileSync(destino, salida.replace(/\],\["/g, '],\n["'));
console.log(`Emoji ${version}: ${total} emojis, ${variantes} variantes de tono → assets/emojis-datos.js (${Math.round(salida.length / 1024)} KB)`);
