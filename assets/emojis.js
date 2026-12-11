/**
 * Interfaz de emojis.html. Datos en assets/emojis-datos.js (window.DevEmojis) y lógica pura en assets/emoji.js
 * (window.DevEmoji). No hay llamadas de red. En localStorage solo se guardan las preferencias (tono, compatibilidad,
 * modo de añadir) y los últimos emojis copiados, para la categoría «Recientes»; nunca el texto que escribes.
 */
(function () {
  'use strict';
  const { ANIOS, aplanar, buscar, conTono, formatos, versiones } = window.DevEmoji;
  const datos = window.DevEmojis;
  const $ = (id) => document.getElementById(id);
  const lista = aplanar(datos);
  const porEmoji = new Map(lista.map((e, i) => [e.emoji, i]));
  const VERSIONES = versiones(lista);
  const ULTIMA = VERSIONES[VERSIONES.length - 1];
  const PREFS = 'devtools.emojis';
  const MAX_RECIENTES = 40;
  const FUENTE = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", "Twemoji Mozilla", sans-serif';
  const ICONOS = ['😀', '👋', '🐶', '🍔', '✈️', '⚽', '💡', '🔣', '🏁'];
  const TONOS = ['Sin tono', 'Tono claro', 'Tono claro medio', 'Tono medio', 'Tono oscuro medio', 'Tono oscuro'];

  const ui = {
    buscar: $('buscar'), tonos: $('tonos'), compat: $('compat'), nota: $('compat-nota'), cats: $('cats'), lista: $('lista'),
    detEmoji: $('det-emoji'), detNombre: $('det-nombre'), detInfo: $('det-info'), detFormatos: $('det-formatos'),
    texto: $('texto'), acumular: $('acumular'), toast: $('toast'),
  };
  const num = (n) => n.toLocaleString('es-ES');

  // ── Preferencias ─────────────────────────────────────────
  const estado = { tono: 0, compat: 'auto', recientes: [], consulta: '', detectada: ULTIMA, banderas: true };
  try {
    const p = JSON.parse(localStorage.getItem(PREFS) || '{}');
    if (Number.isInteger(p.tono) && p.tono >= 0 && p.tono <= 5) estado.tono = p.tono;
    if (p.compat === 'auto' || p.compat === 'todos' || VERSIONES.includes(p.compat)) estado.compat = p.compat;
    if (Array.isArray(p.recientes)) estado.recientes = p.recientes.filter((e) => porEmoji.has(e)).slice(0, MAX_RECIENTES);
    ui.acumular.checked = !!p.acumular;
  } catch { /* sin almacenamiento: valores por defecto */ }
  const guardar = () => {
    try {
      localStorage.setItem(PREFS, JSON.stringify({ tono: estado.tono, compat: estado.compat, recientes: estado.recientes, acumular: ui.acumular.checked }));
    } catch { /* nada */ }
  };

  // ── Detección de lo que el sistema sabe dibujar ──────────
  // Un emoji se ve si se dibuja en color y con la anchura de uno solo. Si no, sale como cuadro (sin color) o
  // partido en varios (más ancho).
  function detectar() {
    let ctx;
    try {
      const c = document.createElement('canvas');
      c.width = c.height = 48;
      ctx = c.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;
    } catch { return; }
    ctx.font = `32px ${FUENTE}`;
    ctx.textBaseline = 'top';
    const ancho = ctx.measureText('😀').width;
    const seVe = (e) => {
      if (ctx.measureText(e).width > ancho * 1.5) return false;
      ctx.clearRect(0, 0, 48, 48);
      ctx.fillStyle = '#000';
      ctx.fillText(e, 4, 4);
      const d = ctx.getImageData(0, 0, 48, 48).data;
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] > 50 && Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2]) > 40) return true;
      }
      return false;
    };
    if (!seVe('😀') || !seVe('🐶')) return; // el navegador no deja leer el canvas: no se puede saber
    let max = 5;
    for (const v of VERSIONES.filter((x) => x > 5)) {
      const deVersion = lista.filter((e) => e.version === v && !/[‍️]/.test(e.emoji) && e.grupo !== 'Banderas');
      const muestra = (deVersion.length ? deVersion : lista.filter((e) => e.version === v)).slice(0, 3);
      if (muestra.filter((e) => seVe(e.emoji)).length * 2 < muestra.length + 1) break;
      max = v;
    }
    estado.detectada = max;
    estado.banderas = seVe('🇪🇸');
  }

  const versionMax = () => (estado.compat === 'auto' ? estado.detectada : estado.compat === 'todos' ? Infinity : estado.compat);
  const etiqueta = (v) => `Emoji ${Number.isInteger(v) ? v + '.0' : v} (${ANIOS[v]})`;

  // ── Controles ────────────────────────────────────────────
  function pintarTonos() {
    const mano = lista[porEmoji.get('✋')];
    ui.tonos.innerHTML = '';
    TONOS.forEach((nombre, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'emo-tono';
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', String(i === estado.tono));
      b.tabIndex = i === estado.tono ? 0 : -1;
      b.title = nombre;
      b.setAttribute('aria-label', nombre);
      b.textContent = conTono(mano, i);
      b.addEventListener('click', () => elegirTono(i));
      ui.tonos.appendChild(b);
    });
  }
  function elegirTono(i) {
    estado.tono = i;
    guardar();
    pintarTonos();
    ui.tonos.children[i].focus();
    pintar();
  }
  ui.tonos.addEventListener('keydown', (ev) => {
    const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[ev.key];
    if (!d) return;
    ev.preventDefault();
    elegirTono((estado.tono + d + 6) % 6);
  });

  function pintarCompat() {
    const ops = [['auto', `Automática: tu sistema muestra hasta ${etiqueta(estado.detectada)}`], ['todos', `Todos, hasta ${etiqueta(ULTIMA)}`]];
    for (const v of [...VERSIONES].reverse()) if (v >= 5 && v < ULTIMA) ops.push([String(v), `Hasta ${etiqueta(v)}`]);
    ui.compat.innerHTML = ops.map(([v, t]) => `<option value="${v}">${t}</option>`).join('');
    ui.compat.value = String(estado.compat);
  }
  ui.compat.addEventListener('change', () => {
    const v = ui.compat.value;
    estado.compat = v === 'auto' || v === 'todos' ? v : Number(v);
    guardar();
    pintar();
  });

  // ── Lista ────────────────────────────────────────────────
  function botonEmoji(e) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'emo';
    b.tabIndex = -1;
    b.dataset.i = porEmoji.get(e.emoji);
    b.textContent = conTono(e, estado.tono);
    b.title = e.nombre;
    b.setAttribute('aria-label', e.nombre);
    return b;
  }
  function rejilla(entradas) {
    const div = document.createElement('div');
    div.className = 'emo-rejilla';
    for (const e of entradas) div.appendChild(botonEmoji(e));
    return div;
  }
  function seccion(id, titulo, cuenta) {
    const s = document.createElement('section');
    s.className = 'emo-grupo';
    if (id) s.id = id;
    const h = document.createElement('h2');
    h.textContent = titulo;
    if (cuenta != null) {
      const c = document.createElement('span');
      c.className = 'emo-cuenta';
      c.textContent = num(cuenta);
      h.append(' ', c);
    }
    s.appendChild(h);
    return s;
  }
  function seccionRecientes() {
    const ents = estado.recientes.map((e) => lista[porEmoji.get(e)]);
    const s = seccion('g-recientes', '🕘 Recientes');
    s.appendChild(rejilla(ents));
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'enlace emo-borrar';
    b.textContent = 'Borrar recientes';
    b.addEventListener('click', () => { estado.recientes = []; guardar(); pintar(); });
    s.querySelector('h2').appendChild(b);
    return s;
  }

  function pintar() {
    const max = versionMax();
    const visible = (e) => e.version <= max;
    const frag = document.createDocumentFragment();
    let mostrados = 0;
    const ocultos = lista.filter((e) => !visible(e)).length;

    if (estado.consulta.trim()) {
      const res = buscar(lista, estado.consulta);
      const vis = res.filter(visible);
      mostrados = vis.length;
      const s = seccion(null, `Resultados de «${estado.consulta.trim()}»`, vis.length);
      if (vis.length) s.appendChild(rejilla(vis));
      else {
        const p = document.createElement('p');
        p.className = 'emo-vacio';
        p.textContent = res.length
          ? `Hay ${num(res.length)} que tu sistema no muestra. Elige «Todos» en Compatibilidad para verlos.`
          : 'Ningún emoji coincide. Prueba con otra palabra, en español o en inglés.';
        s.appendChild(p);
      }
      frag.appendChild(s);
    } else {
      if (estado.recientes.length) frag.appendChild(seccionRecientes());
      datos.grupos.forEach((g, gi) => {
        const ents = lista.filter((e) => e.grupo === g.nombre && visible(e));
        mostrados += ents.length;
        const s = seccion(`g-${gi}`, `${ICONOS[gi] || ''} ${g.nombre}`, ents.length);
        if (g.nombre === 'Banderas' && !estado.banderas) {
          const p = document.createElement('p');
          p.className = 'emo-nota';
          p.textContent = 'Tu sistema no dibuja las banderas de países (Windows las muestra como dos letras). Se copian bien y se verán como bandera donde las pegues, por ejemplo en el móvil.';
          s.appendChild(p);
        }
        for (const sub of g.sub) {
          const es = ents.filter((e) => e.subgrupo === sub.nombre);
          if (!es.length) continue;
          const h = document.createElement('h3');
          h.textContent = sub.nombre;
          s.append(h, rejilla(es));
        }
        frag.appendChild(s);
      });
    }
    ui.lista.replaceChildren(frag);
    const primero = ui.lista.querySelector('.emo');
    if (primero) primero.tabIndex = 0;
    ui.nota.textContent = ocultos && !estado.consulta.trim()
      ? `Mostrando ${num(mostrados)} emojis. Hay ${num(ocultos)} de versiones más nuevas escondidos por la compatibilidad elegida.`
      : estado.consulta.trim() ? '' : `Mostrando los ${num(mostrados)} emojis de ${etiqueta(ULTIMA)}.`;
    pintarCats();
  }

  function pintarCats() {
    const chips = [];
    if (estado.recientes.length) chips.push(['g-recientes', '🕘', 'Recientes']);
    datos.grupos.forEach((g, gi) => chips.push([`g-${gi}`, ICONOS[gi] || '', g.nombre]));
    ui.cats.innerHTML = chips.map(([id, ic, n]) => `<a href="#${id}" title="${n}"><span aria-hidden="true">${ic}</span> <span class="emo-cat-nombre">${n}</span></a>`).join('');
  }
  ui.cats.addEventListener('click', (ev) => {
    const a = ev.target.closest('a');
    if (!a) return;
    ev.preventDefault();
    const id = a.getAttribute('href').slice(1);
    if (estado.consulta) { ui.buscar.value = ''; estado.consulta = ''; pintar(); }
    const s = document.getElementById(id);
    if (s) {
      s.scrollIntoView({ block: 'start' });
      const b = s.querySelector('.emo');
      if (b) moverFoco(b, false);
    }
  });

  // ── Copiar ───────────────────────────────────────────────
  async function copiar(texto) {
    try {
      await navigator.clipboard.writeText(texto);
      return true;
    } catch {
      const t = Object.assign(document.createElement('textarea'), { value: texto });
      t.style.cssText = 'position:fixed;opacity:0';
      document.body.appendChild(t);
      t.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch { /* nada */ }
      t.remove();
      return ok;
    }
  }
  let temporizadorToast;
  function avisar(msg) {
    ui.toast.textContent = msg;
    ui.toast.classList.add('visible');
    clearTimeout(temporizadorToast);
    temporizadorToast = setTimeout(() => ui.toast.classList.remove('visible'), 1800);
  }

  function mostrarDetalle(e, emoji) {
    ui.detEmoji.textContent = emoji;
    ui.detNombre.textContent = e.nombre.charAt(0).toUpperCase() + e.nombre.slice(1);
    ui.detInfo.textContent = `${e.ingles} · ${e.grupo} › ${e.subgrupo} · ${etiqueta(e.version)}`;
    ui.detFormatos.innerHTML = '';
    for (const f of formatos(emoji)) {
      const dt = document.createElement('dt');
      dt.textContent = f.nombre;
      const dd = document.createElement('dd');
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'emo-fmt';
      b.title = `Copiar como ${f.nombre}`;
      const code = document.createElement('code');
      code.textContent = f.valor;
      b.appendChild(code);
      b.addEventListener('click', async () => avisar((await copiar(f.valor)) ? `Copiado (${f.nombre}): ${f.valor}` : 'No se pudo copiar'));
      dd.appendChild(b);
      ui.detFormatos.append(dt, dd);
    }
  }

  async function elegir(boton) {
    const e = lista[Number(boton.dataset.i)];
    const emoji = conTono(e, estado.tono);
    mostrarDetalle(e, emoji);
    if (ui.acumular.checked) {
      const t = ui.texto;
      const ini = t.selectionStart ?? t.value.length;
      const fin = t.selectionEnd ?? t.value.length;
      t.value = t.value.slice(0, ini) + emoji + t.value.slice(fin);
      t.selectionStart = t.selectionEnd = ini + emoji.length;
      avisar(`Añadido al texto: ${emoji}`);
    } else {
      avisar((await copiar(emoji)) ? `Copiado: ${emoji} ${e.nombre}` : 'No se pudo copiar: selecciónalo en el panel');
    }
    const enRecientes = boton.closest('#g-recientes');
    estado.recientes = [e.emoji, ...estado.recientes.filter((x) => x !== e.emoji)].slice(0, MAX_RECIENTES);
    guardar();
    // Recientes se repinta solo si el clic vino de otra sección, para no mover lo que se está pulsando.
    if (!enRecientes && !estado.consulta.trim()) {
      const viejo = $('g-recientes');
      const nuevo = seccionRecientes();
      if (viejo) viejo.replaceWith(nuevo);
      else { ui.lista.prepend(nuevo); pintarCats(); }
    }
  }
  ui.lista.addEventListener('click', (ev) => {
    const b = ev.target.closest('.emo');
    if (b) { moverFoco(b, false); elegir(b); }
  });

  // ── Teclado en la lista: un solo punto de tabulación, flechas para moverse ──
  function moverFoco(b, enfocar = true) {
    ui.lista.querySelectorAll('.emo[tabindex="0"]').forEach((x) => { x.tabIndex = -1; });
    b.tabIndex = 0;
    if (enfocar) b.focus();
  }
  ui.lista.addEventListener('keydown', (ev) => {
    const actual = ev.target.closest('.emo');
    if (!actual) return;
    const todos = [...ui.lista.querySelectorAll('.emo')];
    const i = todos.indexOf(actual);
    let dest;
    if (ev.key === 'ArrowRight') dest = todos[i + 1];
    else if (ev.key === 'ArrowLeft') dest = todos[i - 1];
    else if (ev.key === 'Home') dest = todos[0];
    else if (ev.key === 'End') dest = todos[todos.length - 1];
    else if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
      const r = actual.getBoundingClientRect();
      const paso = ev.key === 'ArrowDown' ? 1 : -1;
      let fila = null;
      let mejor = Infinity;
      for (let j = i + paso; j >= 0 && j < todos.length; j += paso) {
        const q = todos[j].getBoundingClientRect();
        if (Math.abs(q.top - r.top) < 4) continue;
        if (fila === null) fila = q.top;
        else if (Math.abs(q.top - fila) >= 4) break;
        const dist = Math.abs(q.left - r.left);
        if (dist < mejor) { mejor = dist; dest = todos[j]; }
      }
    } else return;
    ev.preventDefault();
    if (dest) { moverFoco(dest); dest.scrollIntoView({ block: 'nearest' }); }
  });

  // ── Búsqueda, texto y atajos ─────────────────────────────
  let temporizador;
  ui.buscar.addEventListener('input', () => {
    clearTimeout(temporizador);
    temporizador = setTimeout(() => { estado.consulta = ui.buscar.value; pintar(); }, 120);
  });
  ui.buscar.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && ui.buscar.value) { ev.preventDefault(); ui.buscar.value = ''; estado.consulta = ''; pintar(); }
    if (ev.key === 'ArrowDown' || ev.key === 'Enter') {
      const b = ui.lista.querySelector('.emo');
      if (!b) return;
      ev.preventDefault();
      if (ev.key === 'Enter') { moverFoco(b, false); elegir(b); } else moverFoco(b);
    }
  });
  document.addEventListener('keydown', (ev) => {
    if (ev.key !== '/' || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) return;
    ev.preventDefault();
    ui.buscar.focus();
    ui.buscar.select();
  });
  ui.acumular.addEventListener('change', guardar);
  $('texto-copiar').addEventListener('click', async () => {
    if (!ui.texto.value) { avisar('El texto está vacío'); return; }
    avisar((await copiar(ui.texto.value)) ? 'Texto copiado' : 'No se pudo copiar');
  });
  $('texto-limpiar').addEventListener('click', () => { ui.texto.value = ''; ui.texto.focus(); });

  // ── Arranque ─────────────────────────────────────────────
  $('ver-unicode').textContent = etiqueta(ULTIMA);
  detectar();
  pintarTonos();
  pintarCompat();
  pintar();
})();
