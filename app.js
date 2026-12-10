'use strict';
/* ===== Datos ===== */
const TYPES = {
  abdominales: { label: 'Abdominales', ex: ['Crunch con giro', 'Toques de talón alternos', 'Elevación de piernas en silla romana', 'Abdominales en banco declinado', 'Plancha', 'Crunch en máquina'] },
  brazos: { label: 'Brazos', ex: ['Curl martillo', 'Curl en polea', 'Extensión de tríceps en polea', 'Curl predicador', 'Tríceps a una mano en polea', 'Tríceps lateral a una mano en polea', 'Fondos en máquina'] },
  cardio: { label: 'Cardio', cardio: true, ex: ['Caminar en cinta inclinada', 'Correr en cinta', 'Elíptica', 'Bicicleta estática', 'Escaladora'] },
  espalda: { label: 'Espalda', ex: ['Jalón al pecho', 'Remo en polea baja', 'Remo sentado', 'Pullover en polea', 'Dominadas asistidas', 'Remo en máquina'] },
  pecho: { label: 'Pecho', ex: ['Press en máquina', 'Aperturas', 'Press en máquina tumbado', 'Pec deck', 'Aperturas en polea', 'Fondos en máquina'] },
  piernas: { label: 'Piernas', ex: ['Extensión de cadera a 45°', 'Patada de glúteo en máquina', 'Extensión de cuádriceps', 'Extensión de cuádriceps reclinada', 'Curl femoral tumbado', 'Abductores', 'Aductores', 'Prensa', 'Prensa 45° pies anchos', 'Sentadilla hack', 'Curl femoral con fitball'] },
};
const ICON_TRASH = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 7h14M10 4h4M7 7l1 13h8l1-13"/></svg>';
// Iconos de línea para cada tipo de entreno
const TYPE_ICONS = {
  piernas: '<circle cx="9" cy="24" r="7"/><circle cx="39" cy="24" r="7"/><path d="M16 24h16M9 20v8M39 20v8"/>',
  brazos: '<path d="M14 15v18M34 15v18M8 19v10M40 19v10M14 24h20"/>',
  espalda: '<path d="M6 9h36M12 9l12 30L36 9"/><path d="M24 14v25"/>',
  pecho: '<path d="M6 13h36M10 8v10M38 8v10M12 28h24M16 28v10M32 28v10"/>',
  abdominales: '<rect x="12" y="6" width="10" height="10" rx="3"/><rect x="26" y="6" width="10" height="10" rx="3"/><rect x="12" y="19" width="10" height="10" rx="3"/><rect x="26" y="19" width="10" height="10" rx="3"/><rect x="12" y="32" width="10" height="10" rx="3"/><rect x="26" y="32" width="10" height="10" rx="3"/>',
  cardio: '<path d="M3 26h10l5-12 7 22 5-14 3 4h12"/>',
};
const IMG_ICONS = ['abdominales', 'brazos', 'espalda', 'pecho', 'piernas']; // el resto usa los SVG de arriba
const typeIcon = (k, small) => IMG_ICONS.includes(k) ? `<span class="ti mi${small ? ' sm' : ''}" style="--m:url(img/ti-${k}.png)" aria-hidden="true"></span>` : `<svg class="ti${small ? ' sm' : ''}" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${TYPE_ICONS[k]}</svg>`;
const TONES = [{ n: 'Naranja', c: '#ff6b35' }, { n: 'Azul', c: '#3b9dff' }, { n: 'Verde', c: '#34c98e' }, { n: 'Rosa', c: '#ff4f8b' }, { n: 'Morado', c: '#a374ff' }];
let tone = localStorage.getItem('gymlog.tone');
if (!TONES.some(t => t.c === tone)) tone = TONES[0].c;
const applyTone = () => {
  const st = document.documentElement.style, n = parseInt(tone.slice(1), 16);
  st.setProperty('--tone', tone); st.setProperty('--accent', tone);
  const bar = [n >> 16, (n >> 8) & 255, n & 255].map((v, i) => Math.round([15, 17, 21][i] * .6535 + v * .3465));
  st.setProperty('--bar-solid', `rgb(${bar.join(',')})`);
  st.setProperty('--accent-soft', `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},.2)`);
};
applyTone();
const KEY = 'gymlog.v1';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || { sessions: [], custom: {} }; } catch { return { sessions: [], custom: {} }; } };
let db = load();
db.deleted = db.deleted || {};
db.logs = db.logs || [];
db.trophies = db.trophies || [];
const saveRaw = () => localStorage.setItem(KEY, JSON.stringify(db));

/* ===== Sincronización con GitHub ===== */
// Cada sesión lleva una marca `u` (última modificación); los borrados quedan en db.deleted.
const SKEY = 'gymlog.sync', FILE = 'data.json';
let sync = null; try { sync = JSON.parse(localStorage.getItem(SKEY)); } catch {}
let syncMsg = '', syncTimer = null, syncing = false, snap = {};
const snapStr = s => JSON.stringify({ ...s, u: undefined });
const allItems = () => [...db.sessions, ...db.logs, ...db.trophies];
const takeSnap = () => { snap = {}; allItems().forEach(s => snap[s.id] = snapStr(s)); };
takeSnap();
function stamp() {
  const now = Date.now(), ids = new Set();
  allItems().forEach(s => { ids.add(s.id); if (snap[s.id] !== snapStr(s)) { s.u = now; snap[s.id] = snapStr(s); } });
  Object.keys(snap).forEach(id => { if (!ids.has(id)) { db.deleted[id] = now; delete snap[id]; } });
}
const save = () => { stamp(); saveRaw(); scheduleSync(); };

function merge(a, b) {
  const del = { ...(a.deleted || {}) };
  for (const [k, v] of Object.entries(b.deleted || {})) del[k] = Math.max(del[k] || 0, v);
  const pick = (x, y) => { const m = {};
    [...(x || []), ...(y || [])].forEach(s => { const o = m[s.id]; if (!o || (s.u || 0) > (o.u || 0)) m[s.id] = s; });
    return Object.values(m).filter(s => del[s.id] === undefined || del[s.id] < (s.u || 0))
      .sort((p, q) => p.date.localeCompare(q.date) || p.id.localeCompare(q.id)); };
  const sessions = pick(a.sessions, b.sessions), logs = pick(a.logs, b.logs), trophies = pick(a.trophies, b.trophies);
  const custom = {};
  for (const t of new Set([...Object.keys(a.custom || {}), ...Object.keys(b.custom || {})]).values())
    custom[t] = [...new Set([...(a.custom[t] || []), ...((b.custom || {})[t] || [])])].sort();
  const deleted = {}; Object.keys(del).sort().forEach(k => deleted[k] = del[k]);
  return { sessions, custom, deleted, logs, trophies };
}

const b64 = s => btoa(unescape(encodeURIComponent(s)));
const unb64 = s => decodeURIComponent(escape(atob(s.replace(/\s/g, ''))));
const ghFetch = (method, body) => fetch(`https://api.github.com/repos/${sync.repo}/contents/${FILE}` + (method === 'GET' ? '?t=' + Date.now() : ''), {
  method, cache: 'no-store', body: body && JSON.stringify(body),
  headers: { Authorization: 'Bearer ' + sync.token, Accept: 'application/vnd.github+json' },
});
function setMsg(m) { syncMsg = m; const el = document.querySelector('#syncmsg'); if (el) el.textContent = m; }
function scheduleSync() { if (!sync) return; clearTimeout(syncTimer); syncTimer = setTimeout(runSync, 3000); }

async function runSync() {
  if (!sync || syncing) return;
  syncing = true; setMsg('Sincronizando…');
  try {
    for (let attempt = 0; attempt < 3; attempt++) {
      const r = await ghFetch('GET');
      let remote = { sessions: [], custom: {}, deleted: {}, logs: [], trophies: [] }, sha, remoteTxt = '';
      if (r.status === 200) { const j = await r.json(); sha = j.sha; remoteTxt = unb64(j.content); remote = JSON.parse(remoteTxt); }
      else if (r.status !== 404) throw new Error(r.status === 401 ? 'Token no válido o caducado' : r.status === 403 || r.status === 404 ? 'Sin permiso en el repositorio' : 'Error ' + r.status);
      stamp();
      db = merge(db, remote); saveRaw(); takeSnap();
      const txt = JSON.stringify(db, null, 1);
      if (txt === remoteTxt) { setMsg('Sincronizado ✓ ' + new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })); break; }
      const body = { message: 'Gym Log ' + new Date().toISOString().slice(0, 16), content: b64(txt) };
      if (sha) body.sha = sha;
      const p = await ghFetch('PUT', body);
      if (p.ok) { setMsg('Sincronizado ✓ ' + new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })); break; }
      if (p.status !== 409 && p.status !== 422) throw new Error(p.status === 401 ? 'Token no válido' : p.status === 403 ? 'El token no tiene permiso de escritura' : p.status === 404 ? 'Repositorio no encontrado' : 'Error ' + p.status);
      if (attempt === 2) throw new Error('Conflicto, reintenta');
    }
  } catch (e) { setMsg('⚠ ' + (e.message === 'Failed to fetch' ? 'Sin conexión, se sincronizará luego' : e.message)); }
  finally {
    syncing = false;
    const a = document.activeElement;
    if (!(a && a.tagName === 'INPUT')) render();
  }
}

/* ===== Utilidades ===== */
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const fmtDate = (iso, long) => new Date(iso + 'T12:00:00').toLocaleDateString('es-ES', long ? { weekday: 'long', day: 'numeric', month: 'long' } : { day: 'numeric', month: 'short' });
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const num = v => { const n = parseFloat(String(v).replace(',', '.')); return isNaN(n) ? 0 : n; };
const isCardio = t => !!TYPES[t].cardio;
// Ejercicios sin peso: solo repeticiones ('reps') o solo tiempo ('time', en segundos)
const NOWEIGHT = { 'Crunch con giro': 'reps', 'Toques de talón alternos': 'reps', 'Elevación de piernas en silla romana': 'reps',
  'Abdominales en banco declinado': 'reps', 'Plancha': 'time', 'Curl femoral con fitball': 'reps' };
const mode = (n, t) => isCardio(t) ? 'cardio' : NOWEIGHT[n] || 'kg';
const units = (n, t) => ({ cardio: ['min', 'km'], reps: [null, 'reps'], time: [null, 'seg'], kg: ['kg', 'reps'] })[mode(n, t)];
const setTxt = (s, t, n) => { const m = mode(n, t);
  return m === 'cardio' ? `${fmtDur(Math.round(s.w * 60)) || '0 s'}${s.r ? ' · ' + s.r + 'km' : ''}${INCL.has(n) ? (s.v ? ' · ' + s.v + 'km/h' : '') + (s.i ? ' · ' + s.i + '% incl.' : '') : ''}` : m === 'reps' ? `${s.r} reps` : m === 'time' ? (fmtDur(Math.round(s.r)) || '0 s') : `${s.p ? s.p + ' · ' : ''}${s.w}kg×${s.r}`; };
const exercisesFor = t => [...new Set([...TYPES[t].ex, ...(db.custom[t] || [])])];
const sessionById = id => db.sessions.find(s => s.id === id);
const INCL = new Set(['Caminar en cinta inclinada']); // cardio que también registra inclinación y velocidad
const KINDS = { musculacion: 'Musculación', cardio: 'Cardio' };
const logSec = l => l.sec != null ? l.sec : Math.round((l.min || 0) * 60);
const fmtDur = t => [Math.floor(t / 3600) && Math.floor(t / 3600) + ' h', Math.floor(t % 3600 / 60) && Math.floor(t % 3600 / 60) + ' min', t % 60 && t % 60 + ' s'].filter(Boolean).join(' ');
const logCard = l => `<div class="card row between" data-act="editlog" data-id="${l.id}" style="cursor:pointer"><div><b>Registro · ${KINDS[l.kind] || 'Entreno'}</b><div class="muted">${[fmtDur(logSec(l)), l.bpm ? l.bpm + ' ppm' : '', l.kcal ? l.kcal + ' kcal activas' : ''].filter(Boolean).join(' · ') || '—'}</div></div><button class="icon del" data-act="dellog" data-id="${l.id}" aria-label="Borrar registro">${ICON_TRASH}</button></div>`;

/* última vez que se hizo un ejercicio (antes de la sesión dada) */
function lastTime(name, beforeId) {
  const cur = sessionById(beforeId);
  const list = db.sessions
    .filter(s => s.id !== beforeId && (!cur || s.date <= cur.date))
    .sort((a, b) => b.date.localeCompare(a.date));
  for (const s of list) {
    const e = s.exercises.find(x => x.name === name && x.sets.length);
    if (e) return { date: s.date, sets: e.sets, type: s.type };
  }
  return null;
}
const best = (sets, t, n) => { const m = mode(n, t);
  return m === 'cardio' ? sets.reduce((a, s) => a + s.w, 0) : m === 'kg' ? Math.max(0, ...sets.map(s => s.w)) : Math.max(0, ...sets.map(s => s.r)); };
const e1rm = s => s.r > 0 ? s.w * (1 + s.r / 30) : 0;

/* ===== Estado de la UI ===== */
let tab = 'train', currentId = null, progEx = null;
const _now = new Date();
let cal = { y: _now.getFullYear(), m: _now.getMonth(), sel: today() };

function viewCalendar() {
  const pad = n => String(n).padStart(2, '0'), ym = `${cal.y}-${pad(cal.m + 1)}`;
  const lead = (new Date(cal.y, cal.m, 1).getDay() + 6) % 7, days = new Date(cal.y, cal.m + 1, 0).getDate();
  const byDay = {};
  db.sessions.filter(s => s.exercises.length).forEach(s => (byDay[s.date] = byDay[s.date] || []).push(s));
  const logDay = {}; db.logs.forEach(l => (logDay[l.date] = logDay[l.date] || []).push(l));
  const t = today();
  let cells = '<span></span>'.repeat(lead);
  for (let d = 1; d <= days; d++) {
    const iso = `${ym}-${pad(d)}`, l = byDay[iso];
    cells += `<button class="day${l || logDay[iso] ? ' has' : ''}${iso === t ? ' today' : ''}${iso === cal.sel ? ' sel' : ''}" data-act="calday" data-date="${iso}"><span class="dn">${d}</span>${l ? `<span class="dicons n${Math.min(l.length, 6)}">${[...l].sort((p, q) => Object.keys(TYPES).indexOf(p.type) - Object.keys(TYPES).indexOf(q.type)).map(x => typeIcon(x.type, true)).join('')}</span>` : ''}</button>`;
  }
  const month = [...new Set([...Object.keys(byDay), ...Object.keys(logDay)])].filter(k => k.startsWith(ym)).length;
  return `<div class="card cal">
    <div class="cal-head"><button class="icon" data-act="calprev" aria-label="Mes anterior">‹</button>
      <div class="cal-title"><b>${esc(new Date(cal.y, cal.m, 1).toLocaleDateString('es-ES', { month: 'long', year: 'numeric' }).replace(/^./, c => c.toUpperCase()))}</b><span class="muted">${month} día${month === 1 ? '' : 's'} entrenado${month === 1 ? '' : 's'}</span></div>
      <button class="icon" data-act="calnext" aria-label="Mes siguiente">›</button></div>
    <div class="cal-grid wk">${['L', 'M', 'X', 'J', 'V', 'S', 'D'].map(x => `<span>${x}</span>`).join('')}</div>
    <div class="cal-grid">${cells}</div></div>`;
}

function render() {
  document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
  $('#tabs').style.setProperty('--i', ['train', 'progress', 'settings'].indexOf(tab));
  const app = $('#app');
  if (tab === 'train') app.innerHTML = currentId && sessionById(currentId) ? viewSession() : viewHome();
  else if (tab === 'progress') app.innerHTML = viewProgress();
  else app.innerHTML = viewSettings();
  // Al cambiar de pestaña (o de ejercicio en Progreso) los datos entran con animación
  const changed = tab !== lastTab; lastTab = tab;
  const dataAnim = tab === 'progress' && (changed || animData); animData = false;
  if (changed || dataAnim) {
    app.classList.remove('enter', 'draw'); void app.offsetWidth;
    if (changed) app.classList.add('enter');
    if (dataAnim) { app.classList.add('draw'); countUp(app); }
    clearTimeout(animT); animT = setTimeout(() => app.classList.remove('enter', 'draw'), 1800);
  }
}
let lastTab = null, animData = false, animT = null;
const reduceMotion = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
// Las cifras de Progreso suben desde 0 hasta su valor
function countUp(root) {
  if (reduceMotion()) return;
  root.querySelectorAll('.stat b').forEach(el => {
    const txt = el.textContent, re = /\d+(?:\.\d+)?/g, nums = txt.match(re);
    if (!nums) return;
    const t0 = performance.now(), dur = 850;
    const step = now => {
      const p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      let k = 0;
      el.textContent = p < 1 ? txt.replace(re, m => (parseFloat(nums[k++]) * e).toFixed((m.split('.')[1] || '').length)) : txt;
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
}

/* ===== Vistas ===== */
function viewHome() {
  const t = today();
  const todays = db.sessions.filter(s => s.date === t), tl = db.logs.filter(l => l.date === t);
  return `<h1>¿Qué entrenas hoy?</h1><p class="sub">${esc(fmtDate(t, true))}</p>
  <div class="grid">${Object.entries(TYPES).map(([k, v]) => `<button class="type" data-act="start" data-type="${k}">${typeIcon(k)}${v.label}</button>`).join('')}</div>
  <button class="btn block logbtn" data-act="newlog">Registrar entreno</button>
  ${todays.length || tl.length ? `<h2>Hoy</h2>${todays.map(s => `<div class="card row between" data-act="open" data-id="${s.id}" style="cursor:pointer"><div><b>${typeIcon(s.type, true)} ${TYPES[s.type].label}</b><div class="muted">${s.exercises.length} ejercicio(s)</div></div><span class="muted">Continuar ›</span></div>`).join('')}${tl.map(logCard).join('')}` : ''}`;
}

function viewSession() {
  const s = sessionById(currentId);
  const cards = s.exercises.map((e, ei) => {
    const last = lastTime(e.name, s.id), [u1, u2] = units(e.name, s.type);
    return `<div class="card">
      <div class="ex-head"><img class="ex-img" src="${exImg(e.name)}" alt="" draggable="false">
        <div class="ex-info"><div class="ex-name">${esc(e.name)}</div>
        ${last ? `<div class="hint">Última vez (${esc(fmtDate(last.date))}): ${last.sets.map(x => setTxt(x, s.type, e.name)).join(', ')}</div>` : ''}</div>
        <button class="icon del" data-act="delex" data-ei="${ei}" aria-label="Quitar ejercicio">${ICON_TRASH}</button></div>
      ${e.sets.map((st, si) => {
        const m = mode(e.name, s.type), tot = Math.round(m === 'cardio' ? (st.w || 0) * 60 : (st.r || 0)), mm = Math.floor(tot / 60) || '', ss = tot % 60 || '';
        const inp = (f, v, ph, em) => `<label><input type="text" inputmode="decimal" value="${v}" placeholder="${ph}" data-f="${f}" data-ei="${ei}" data-si="${si}"><em>${em}</em></label>`;
        const del = `<button class="icon" data-act="delset" data-ei="${ei}" data-si="${si}">✕</button>`, n = `<span class="n">${si + 1}</span>`;
        if (m === 'cardio') return `<div class="set">${n}${inp('wm', mm, '0', 'min')}${inp('ws', ss, '0', 'seg')}${del}</div>
          <div class="set sub${INCL.has(e.name) ? '' : ' end'}"><span></span>${inp('r', st.r || '', '0', 'km')}${INCL.has(e.name) ? inp('v', st.v || '', 'veloc.', 'km/h') : '<span></span>'}<span></span></div>`
          + (INCL.has(e.name) ? `<div class="set sub end"><span></span>${inp('i', st.i || '', 'inclin.', '%')}<span></span><span></span></div>` : '');
        if (m === 'time') return `<div class="set">${n}${inp('rm', mm, '0', 'min')}${inp('rs', ss, '0', 'seg')}${del}</div>`;
        return `<div class="set${u1 ? '' : ' one'}">${n}${u1 ? inp('w', st.w || '', '0', u1) : ''}${inp('r', st.r || '', '0', u2)}${del}</div>`;
      }).join('')}
      <button class="btn ghost block" data-act="addset" data-ei="${ei}">+ Serie</button>
      ${PYR.ex.has(e.name) ? `<button class="btn ghost block" data-act="pyropen" data-ei="${ei}" style="margin-top:8px">⏱ Serie especial ${PYR.reps[0]}-${PYR.reps[PYR.reps.length - 1]}</button>` : ''}</div>`;
  }).join('');
  return `<button class="back" data-act="home">‹ Volver</button>
  <h1>${typeIcon(s.type, true)} ${TYPES[s.type].label}</h1><p class="sub">${esc(fmtDate(s.date, true))}</p>
  ${cards || '<div class="empty">Añade tu primer ejercicio</div>'}
  <button class="btn block" data-act="pick">+ Añadir ejercicio</button>
  <p class="muted" style="text-align:center;margin-top:14px">Se guarda automáticamente ✓</p>
  <button class="btn danger block" data-act="delsession" data-id="${s.id}">Borrar este entreno</button>`;
}

function viewProgress() {
  const names = {};
  db.sessions.forEach(s => s.exercises.forEach(e => { if (e.sets.some(x => x.w || (NOWEIGHT[e.name] && x.r))) names[e.name] = s.type; }));
  const list = Object.keys(names).sort((a, b) => a.localeCompare(b, 'es'));
  if (!list.length) return `<h1>Progreso</h1>${trophyRow()}${viewCalendar()}${viewDays()}<div class="empty">Aún no hay datos.<br>Registra algún entreno primero.</div>`;
  if (!progEx || !names[progEx]) progEx = list[0];
  const t = names[progEx], cardio = isCardio(t), m = mode(progEx, t), bw = m === 'reps' || m === 'time';
  const pts = db.sessions.filter(s => s.exercises.some(e => e.name === progEx && e.sets.length))
    .sort((a, b) => a.date.localeCompare(b.date))
    .map(s => { const e = s.exercises.find(x => x.name === progEx); return { date: s.date, v: best(e.sets, t, progEx), sets: e.sets }; });
  const unit = { cardio: 'min', reps: ' reps', time: 's', kg: 'kg' }[m];
  const tm = cardio || m === 'time';
  const fv = v => cardio ? (fmtDur(Math.round(v * 60)) || '0 s') : m === 'time' ? (fmtDur(Math.round(v)) || '0 s') : v + unit;
  const maxV = Math.max(...pts.map(p => p.v));
  const first = pts[0].v, lastV = pts[pts.length - 1].v, diff = lastV - first;
  const allSets = pts.flatMap(p => p.sets);
  const rm = m !== 'kg' ? 0 : Math.max(0, ...allSets.map(e1rm));
  return `<h1>Progreso</h1>${trophyRow()}${viewCalendar()}${viewDays()}
  <h2>Evolución por ejercicio</h2>
  <select data-act="progsel">${list.map(n => `<option ${n === progEx ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>
  <div class="stats">
    <div class="stat"><b>${fv(maxV)}</b><span>${cardio ? 'Mejor sesión' : 'Récord'}</span></div>
    <div class="stat"><b class="${diff > 0 ? 'pr' : ''}">${tm ? (diff > 0 ? '+' : diff < 0 ? '−' : '') + fv(Math.abs(diff)) : (diff > 0 ? '+' : '') + Math.round(diff * 10) / 10 + unit}</b><span>Desde el inicio</span></div>
    <div class="stat"><b>${cardio || bw ? pts.length : Math.round(rm) + 'kg'}</b><span>${cardio || bw ? 'Sesiones' : '1RM estimado'}</span></div>
  </div>
  ${chart(pts, unit)}`;
}

/* Entrenos por días: cada día se despliega con sus bloques y ejercicios */
// Series en "chips": las repetidas seguidas se agrupan (3 × 100kg×10)
const setChips = (sets, t, n) => { const out = [];
  sets.forEach(z => { const tx = setTxt(z, t, n), last = out[out.length - 1]; if (last && last.tx === tx) last.c++; else out.push({ tx, c: 1 }); });
  return out.map(o => `<span class="chip-set">${o.c > 1 ? o.c + ' × ' : ''}${esc(o.tx)}</span>`).join('') || '<span class="muted">—</span>'; };
const openDays = new Set();
let showAllDays = false;
const DAYS_SHOWN = 5;
const daysMap = () => { const by = {}, day = d => (by[d] = by[d] || { s: [], l: [] });
  db.sessions.filter(s => s.exercises.length).forEach(s => day(s.date).s.push(s));
  db.logs.forEach(l => day(l.date).l.push(l));
  return by; };
function viewDays() {
  const by = daysMap(), order = Object.keys(TYPES), all = Object.keys(by).sort().reverse();
  if (!all.length) return '';
  const days = showAllDays ? all : all.slice(0, DAYS_SHOWN);
  return `<h2>Entrenos</h2>${days.map(d => { const { s, l } = by[d]; s.sort((a, b) => order.indexOf(a.type) - order.indexOf(b.type));
    return `<details class="day-acc" data-date="${d}"${openDays.has(d) ? ' open' : ''}><summary><span class="da-date">${esc(fmtDate(d, true).replace(/^./, c => c.toUpperCase()))}</span><span class="da-ic">${s.map(x => typeIcon(x.type, true)).join('')}${l.length ? '<span class="muted" style="font-size:12px;margin-left:4px">+ registro</span>' : ''}</span><span class="da-chev">›</span></summary>
      <div class="da-body">${s.map(x => `<div class="da-sec" data-act="open" data-id="${x.id}"><div class="da-head"><span class="da-type">${typeIcon(x.type, true)} ${TYPES[x.type].label}</span><span class="da-edit">Editar ›</span></div>
        ${x.exercises.map(e => `<div class="da-ex"><img src="${exImg(e.name)}" alt="" loading="lazy" draggable="false"><div class="da-exi"><div class="da-exn">${esc(e.name)}</div><div class="chips">${setChips(e.sets, x.type, e.name)}</div></div></div>`).join('')}</div>`).join('')}${l.map(logCard).join('')}</div></details>`; }).join('')}
    ${all.length > DAYS_SHOWN ? `<button class="btn ghost block" data-act="moredays">${showAllDays ? 'Ver menos' : `Ver más (${all.length - DAYS_SHOWN})`}</button>` : ''}`;
}
document.addEventListener('toggle', ev => {
  const d = ev.target;
  if (d.classList && d.classList.contains('day-acc')) d.open ? openDays.add(d.dataset.date) : openDays.delete(d.dataset.date);
}, true);

function chart(pts, unit) {
  const W = 340, H = 180, P = { l: 38, r: 14, t: 18, b: 26 };
  if (pts.length < 2) return `<div class="card muted" style="text-align:center">Con 2 o más sesiones verás la gráfica 📈</div>`;
  const vals = pts.map(p => p.v), lo = Math.min(...vals), hi = Math.max(...vals);
  const span = hi - lo || 1, y0 = lo - span * .15, y1 = hi + span * .15;
  const x = i => P.l + i * (W - P.l - P.r) / (pts.length - 1);
  const y = v => P.t + (1 - (v - y0) / (y1 - y0)) * (H - P.t - P.b);
  const line = pts.map((p, i) => `${x(i)},${y(p.v)}`).join(' ');
  const ticks = [lo, (lo + hi) / 2, hi].map(v => `<line x1="${P.l}" x2="${W - P.r}" y1="${y(v)}" y2="${y(v)}" stroke="#2c313b"/><text x="${P.l - 6}" y="${y(v) + 4}" text-anchor="end" fill="#8b93a1" font-size="11">${Math.round(v * 10) / 10}</text>`).join('');
  return `<svg class="chart" viewBox="0 0 ${W} ${H}">${ticks}
    <polyline points="${line}" pathLength="1" fill="none" style="stroke:var(--accent)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>
    ${pts.map((p, i) => `<circle cx="${x(i)}" cy="${y(p.v)}" r="4" style="fill:var(--accent);--k:${i}"/>`).join('')}
    <text x="${P.l}" y="${H - 6}" fill="#8b93a1" font-size="11">${esc(fmtDate(pts[0].date))}</text>
    <text x="${W - P.r}" y="${H - 6}" text-anchor="end" fill="#8b93a1" font-size="11">${esc(fmtDate(pts[pts.length - 1].date))}</text></svg>`;
}

function viewSettings() {
  const list = [...db.sessions].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  return `<h1>Ajustes</h1>
  <h2 style="margin-top:8px">Apariencia</h2>
  <div class="card"><div class="muted" style="margin-bottom:12px">Color de los iconos, botones y la barra</div>
    <div class="swatches">${TONES.map(t => `<button class="sw${t.c === tone ? ' on' : ''}" data-act="tone" data-c="${t.c}" style="--c:${t.c}" aria-label="${t.n}"></button>`).join('')}</div></div>
  <h2>Sincronizar con GitHub</h2>
  ${sync ? `<div class="card"><div><b>${esc(sync.repo)}</b> <span class="muted">/ ${FILE}</span></div>
    <div class="muted" id="syncmsg" style="margin:6px 0 12px">${esc(syncMsg)}</div>
    <div class="row"><button class="btn block" data-act="syncnow">Sincronizar ahora</button>
    <button class="btn ghost block" data-act="syncoff">Desconectar</button></div></div>`
  : `<div class="card"><p class="muted" style="margin-top:0">Guarda tus entrenos en un archivo de un repositorio tuyo (mejor privado). Necesitas un token fino de GitHub con permiso <i>Contents: Read and write</i> solo sobre ese repo.</p>
    <input class="txt" id="syncrepo" placeholder="usuario/gym-data" autocapitalize="off" autocorrect="off" style="margin-bottom:8px">
    <input class="txt" id="synctoken" type="password" placeholder="Token (github_pat_…)" autocapitalize="off" autocorrect="off" style="margin-bottom:10px">
    <button class="btn block" data-act="synccfg">Conectar y sincronizar</button>
    <div class="muted" id="syncmsg" style="margin-top:8px">${esc(syncMsg)}</div></div>`}
  <h2>Copia de seguridad</h2>
  <p class="muted">Exporta un archivo de vez en cuando como respaldo extra.</p>
  <div class="row"><button class="btn ghost block" data-act="export">⬇︎ Exportar</button>
  <button class="btn ghost block" data-act="import">⬆︎ Importar</button></div>
  <input type="file" id="file" accept="application/json" hidden>
  <h2>Historial</h2>
  ${list.length ? list.map(s => `<div class="card" data-act="open" data-id="${s.id}" style="cursor:pointer">
    <div class="row between"><b>${typeIcon(s.type, true)} ${TYPES[s.type].label}</b><span class="muted">${esc(fmtDate(s.date, true))}</span></div>
    ${s.exercises.map(e => `<div class="muted">${esc(e.name)}: ${e.sets.map(x => esc(setTxt(x, s.type, e.name))).join(', ') || '—'}</div>`).join('')}</div>`).join('')
    : '<div class="empty">Sin entrenos todavía.</div>'}`;
}

/* ===== Hoja para registrar pulsaciones, kcal y tiempo ===== */
let logKind = 'musculacion', editLogId = null;
function openLog(l) {
  editLogId = l ? l.id : null;
  if (l) logKind = l.kind;
  const sec = l ? logSec(l) : 0, v = x => x || '';
  const sh = $('#sheet');
  sh.hidden = false;
  sh.innerHTML = `<div class="panel"><div class="sheet-head"><h2 style="margin:0">${l ? 'Editar registro' : 'Registrar entreno'}</h2><button class="icon close" data-act="closesheet" aria-label="Cerrar">✕</button></div>
    <div class="sheet-body logform">
      <div class="seg">${Object.entries(KINDS).map(([k, v]) => `<button class="btn ghost${k === logKind ? ' on' : ''}" data-act="logkind" data-k="${k}">${v}</button>`).join('')}</div>
      <span class="cap">Fecha</span><label><input type="date" id="logdate" value="${l ? l.date : today()}" style="padding-right:12px"></label>
      <span class="cap">Tiempo</span><div class="trow">
        <label><input type="text" inputmode="numeric" id="logh" placeholder="0" value="${v(Math.floor(sec / 3600))}"><em>h</em></label>
        <label><input type="text" inputmode="numeric" id="logm" placeholder="0" value="${v(Math.floor(sec % 3600 / 60))}"><em>min</em></label>
        <label><input type="text" inputmode="numeric" id="logs" placeholder="0" value="${v(sec % 60)}"><em>s</em></label></div>
      <span class="cap">Calorías activas</span><label><input type="text" inputmode="decimal" id="logkcal" placeholder="0" value="${l ? v(l.kcal) : ''}"><em>kcal</em></label>
      <span class="cap">Frecuencia cardiaca media</span><label><input type="text" inputmode="decimal" id="logbpm" placeholder="0" value="${l ? v(l.bpm) : ''}"><em>ppm</em></label>
      <button class="btn block" data-act="savelog" style="margin-top:6px">${l ? 'Guardar cambios' : 'Guardar'}</button></div></div>`;
}

/* ===== Hoja para elegir ejercicio ===== */
function openPicker() {
  const s = sessionById(currentId), used = new Set(s.exercises.map(e => e.name));
  const sh = $('#sheet');
  sh.hidden = false;
  sh.innerHTML = `<div class="panel"><div class="sheet-head"><h2 style="margin:0">Añadir ejercicio</h2><button class="icon close" data-act="closesheet" aria-label="Cerrar">✕</button></div>
    <div class="sheet-body">${pickerCarousel(exercisesFor(s.type).filter(n => !used.has(n)))}
    <h2>Otro ejercicio</h2>
    <div class="row"><input class="txt" id="newex" placeholder="Nombre del ejercicio" maxlength="40"><button class="btn" data-act="addcustom">Añadir</button></div></div></div>`;
}
// Imagen de cada ejercicio: img/ejercicios/<nombre-sin-tildes-con-guiones>.jpg; si no hay foto, una de prueba.
const EX_PHOTOS = new Set(['remo-sentado', 'triceps-lateral-a-una-mano-en-polea', 'abdominales-en-banco-declinado', 'abductores', 'aductores', 'aperturas', 'aperturas-en-polea', 'bicicleta-estatica', 'caminar-en-cinta-inclinada', 'correr-en-cinta', 'crunch-con-giro', 'crunch-en-maquina', 'curl-en-polea', 'curl-femoral-con-fitball', 'curl-femoral-tumbado', 'curl-martillo', 'curl-predicador', 'dominadas-asistidas', 'elevacion-de-piernas-en-silla-romana', 'eliptica', 'escaladora', 'extension-de-cadera-a-45', 'extension-de-cuadriceps', 'extension-de-cuadriceps-reclinada', 'extension-de-triceps-en-polea', 'fondos-en-maquina', 'jalon-al-pecho', 'patada-de-gluteo-en-maquina', 'pec-deck', 'plancha', 'prensa', 'prensa-45-pies-anchos', 'press-en-maquina', 'press-en-maquina-tumbado', 'pullover-en-polea', 'remo-en-maquina', 'remo-en-polea-baja', 'sentadilla-hack', 'toques-de-talon-alternos', 'triceps-a-una-mano-en-polea']);
const slug = n => n.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const exImg = name => EX_PHOTOS.has(slug(name)) ? `img/ejercicios/${slug(name)}.jpg` : 'img/prueba.svg';

function pickerCarousel(names) {
  if (!names.length) return '<p class="muted">No quedan ejercicios en la lista. Añade uno abajo en «Otro ejercicio».</p>';
  const pages = [];
  for (let i = 0; i < names.length; i += 4) pages.push(names.slice(i, i + 4));
  return `<div class="carousel" data-total="${pages.length}">${pages.map(p => `<div class="slide"><div class="pgrid">${p.map(n => `<div class="pitem">
      <img src="${exImg(n)}" alt="${esc(n)}" loading="lazy" draggable="false" data-act="addex" data-name="${esc(n)}">
      <div class="slide-name">${esc(n)}</div>
      <button class="btn block" data-act="addex" data-name="${esc(n)}">Añadir</button></div>`).join('')}</div></div>`).join('')}</div>
    ${pages.length > 1 ? `<div class="counter" id="counter">1 / ${pages.length}</div>` : ''}`;
}
document.addEventListener('scroll', ev => {
  const c = ev.target.classList && ev.target.classList.contains('carousel') ? ev.target : null;
  if (!c) return;
  const i = Math.round(c.scrollLeft / c.clientWidth) + 1;
  const el = $('#counter'); if (el) el.textContent = `${i} / ${c.dataset.total}`;
}, true);

const closeSheet = () => { $('#sheet').hidden = true; $('#sheet').innerHTML = ''; };

function addExercise(name) {
  name = name.trim();
  if (!name) return;
  const s = sessionById(currentId);
  if (s.exercises.some(e => e.name === name)) return closeSheet();
  const last = lastTime(name, s.id);
  const first = last ? { w: last.sets[0].w, r: last.sets[0].r, i: last.sets[0].i, v: last.sets[0].v } : { w: 0, r: 0 };
  s.exercises.push({ name, sets: [{ ...first }] });
  save(); closeSheet(); render();
}

/* ===== Trofeos: se gana uno al superar tu mejor marca anterior en un ejercicio ===== */
const fmtVal = (m, v) => m === 'cardio' ? (fmtDur(Math.round(v * 60)) || '0 s') : m === 'time' ? (fmtDur(Math.round(v)) || '0 s') : m === 'reps' ? v + ' reps' : v + 'kg';
const fmtGain = t => { const d = Math.round((t.v - t.p) * 100) / 100; return '+' + fmtVal(t.m, d); };
const dropTrophies = pred => { db.trophies = db.trophies.filter(t => !pred(t)); };
const TROPHY_SVG = '<svg viewBox="0 0 100 120" aria-hidden="true"><path d="M27 24H13c0 19 8 29 21 32M73 24h14c0 19-8 29-21 32" fill="none" stroke="url(#gold)" stroke-width="6" stroke-linecap="round"/><path d="M25 12h50v30c0 21-11 33-25 33S25 63 25 42z" fill="url(#gold)"/><path d="M33 16h7v26c0 12 3 20 8 26-10-3-15-13-15-27z" fill="#fff" opacity=".4"/><rect x="22" y="9" width="56" height="7" rx="3.5" fill="#ffeaa0"/><path d="M50 26l4.2 8.6 9.5 1.3-6.9 6.7 1.7 9.4-8.5-4.5-8.5 4.5 1.7-9.4-6.9-6.7 9.5-1.3z" fill="#fff6cf" opacity=".92"/><path d="M44 75h12v13H44z" fill="url(#goldDark)"/><ellipse cx="50" cy="80" rx="9" ry="3.5" fill="#ffe08a"/><rect x="31" y="88" width="38" height="9" rx="2.5" fill="url(#gold)"/><rect x="24" y="97" width="52" height="12" rx="3" fill="url(#goldDark)"/><rect x="28" y="100" width="44" height="2" rx="1" fill="#fff" opacity=".35"/></svg>';
const TROPHY_BASE = TROPHY_SVG.replace(/<path d="M50 26l[^>]*\/>/, '');
const trophyArt = type => `<span class="tart">${TROPHY_BASE}<span class="emb">${typeIcon(type)}</span></span>`;
function checkTrophy(ei) {
  const s = sessionById(currentId), e = s && s.exercises[ei];
  if (!e) return;
  // Récord = el ejercicio tiene 3 o más series y TODAS superan la mejor marca anterior (cuenta la serie más floja).
  // El cardio, que se hace en una sola serie, se mide por su tiempo total.
  const m = mode(e.name, s.type), metric = x => m === 'kg' ? x.w : x.r;
  const v = m === 'cardio' ? best(e.sets, s.type, e.name) : e.sets.length >= 3 ? Math.min(...e.sets.map(metric)) : 0;
  let p = 0, had = false;
  db.sessions.forEach(o => {
    if (o.id === s.id || o.date > s.date) return;
    const oe = o.exercises.find(x => x.name === e.name && x.sets.length);
    if (oe) { had = true; p = Math.max(p, best(oe.sets, o.type, e.name)); }
  });
  const id = 't-' + s.id + '-' + slug(e.name), cur = db.trophies.find(x => x.id === id);
  if (had && v > p) {
    if (!cur) { const t = { id, sessionId: s.id, date: s.date, ex: e.name, type: s.type, m, v, p }; db.trophies.push(t); save(); showTrophy(t, true); }
    else if (cur.v !== v) { const up = v > cur.v; Object.assign(cur, { v, p, m }); save(); if (up) showTrophy(cur, true); }
  } else if (cur) { dropTrophies(t => t.id === id); save(); }
}
function showTrophy(t, fresh) {
  closePop();
  const el = document.createElement('div');
  el.id = 'pop';
  const conf = Array.from({ length: 14 }, (_, i) => `<i style="left:${Math.round(Math.random() * 100)}%;animation-delay:${(Math.random() * .6).toFixed(2)}s;background:${['#ffd978', 'var(--accent)', '#fff'][i % 3]}"></i>`).join('');
  el.innerHTML = `<div class="confetti">${fresh ? conf : ''}</div><div class="pop-card">
    <div class="pop-trophy">${trophyArt(t.type)}</div>
    <img class="pop-photo" src="${exImg(t.ex)}" alt="" draggable="false">
    <div class="pop-title">${fresh ? '¡Nuevo récord!' : 'Récord'}</div>
    <div class="pop-ex">${esc(t.ex)}</div>
    <div class="pop-gain">${esc(fmtGain(t))}</div>
    <div class="muted">${esc(fmtVal(t.m, t.p))} → ${esc(fmtVal(t.m, t.v))}</div>
    <div class="muted" style="margin-top:2px">${esc(fmtDate(t.date, true))}</div>
    <button class="btn block" data-act="closepop" style="margin-top:16px">${fresh ? 'Genial' : 'Cerrar'}</button></div>`;
  document.body.appendChild(el);
}
const closePop = () => { clearInterval(pyr.t); const el = document.getElementById('pop'); if (el) el.remove(); };

/* ===== Serie especial: 3-4-5-6-7 reps con 15 s entre levantamientos y 1:30 entre rondas (3 rondas) ===== */
const PYR = { ex: new Set(['Curl martillo']), reps: [3, 4, 5, 6, 7], rest: 15, roundRest: 90, rounds: 3 };
let pyr = { t: null };
const beep = () => { try { navigator.vibrate && navigator.vibrate([180, 80, 180]);
  const a = new (window.AudioContext || window.webkitAudioContext)(), o = a.createOscillator(), g = a.createGain();
  o.frequency.value = 880; g.gain.value = .15; o.connect(g); g.connect(a.destination); o.start(); o.stop(a.currentTime + .25); } catch (e) {} };
function openPyr(ei) {
  closePop();
  const s = sessionById(currentId), e = s.exercises[ei], prev = e.sets[e.sets.length - 1];
  pyr = { t: null, ei, round: 1, step: 0, phase: 'setup', end: 0, kg: prev ? prev.w : '', added: 0 };
  const el = document.createElement('div'); el.id = 'pop'; document.body.appendChild(el);
  drawPyr();
}
function pyrNext() {
  pyr.step++;
  if (pyr.step >= PYR.reps.length) {
    const e = sessionById(currentId).exercises[pyr.ei];
    e.sets.push({ w: parseFloat(pyr.kg) || 0, r: PYR.reps.reduce((a, b) => a + b, 0), p: PYR.reps[0] + '-' + PYR.reps[PYR.reps.length - 1] });
    pyr.added++; save(); render();
    if (pyr.round >= PYR.rounds) { pyr.phase = 'done'; return drawPyr(); }
    pyr.round++; pyr.step = 0; pyr.phase = 'rest'; pyr.long = true; pyr.end = Date.now() + PYR.roundRest * 1000;
  } else { pyr.phase = 'rest'; pyr.long = false; pyr.end = Date.now() + PYR.rest * 1000; }
  drawPyr();
}
function drawPyr() {
  const el = document.getElementById('pop'); if (!el) return;
  clearInterval(pyr.t);
  const head = `<div class="pyr-round">Ronda ${Math.min(pyr.round, PYR.rounds)} de ${PYR.rounds}</div>`;
  const dots = `<div class="pyr-dots">${PYR.reps.map((r, i) => `<i class="${i < pyr.step || pyr.phase === 'done' ? 'ok' : i === pyr.step && pyr.phase === 'lift' ? 'now' : ''}">${r}</i>`).join('')}</div>`;
  let body;
  if (pyr.phase === 'setup') body = `<div class="pop-title">Serie especial</div><div class="muted" style="margin-bottom:14px">${PYR.reps.join('-')} reps con ${PYR.rest} s de descanso y 1:30 entre rondas</div>
    <label class="pyr-kg"><input type="text" inputmode="decimal" id="pyrkg" value="${pyr.kg}" placeholder="0"><em>kg</em></label>
    <button class="btn block" data-act="pyrgo" style="margin-top:16px">Empezar</button>`;
  else if (pyr.phase === 'lift') body = `${head}${dots}<div class="pyr-big">${PYR.reps[pyr.step]}</div><div class="muted">levantamientos</div>
    <button class="btn block" data-act="pyrdone" style="margin-top:16px">Hecho</button>`;
  else if (pyr.phase === 'rest') body = `${head}${dots}<div class="pyr-big" id="pyrt"></div><div class="muted">${pyr.long ? 'descanso entre rondas' : 'descanso'} · siguiente: ${PYR.reps[pyr.step]}</div>
    <button class="btn ghost block" data-act="pyrskip" style="margin-top:16px">Saltar descanso</button>`;
  else body = `<div class="pop-title">¡Serie completada!</div><div class="muted">${PYR.rounds} rondas guardadas</div>${dots}`;
  el.innerHTML = `<div class="pop-card">${body}<button class="btn ghost block" data-act="pyrclose" style="margin-top:10px">${pyr.phase === 'done' ? 'Cerrar' : 'Terminar'}</button></div>`;
  if (pyr.phase === 'rest') {
    const tick = () => { const left = Math.ceil((pyr.end - Date.now()) / 1000), t = document.getElementById('pyrt');
      if (left <= 0) { clearInterval(pyr.t); beep(); pyr.phase = 'lift'; drawPyr(); return; }
      if (t) t.textContent = Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0'); };
    tick(); pyr.t = setInterval(tick, 250);
  }
}
const trophyRow = () => `<button class="card row between trophyrow" data-act="trophies"><span class="row" style="gap:12px"><span class="tr-ic">${TROPHY_SVG}</span><b>Trofeos</b></span><span class="muted">${db.trophies.length} ›</span></button>`;
const trophyGroups = () => { const g = {};
  db.trophies.forEach(t => (g[t.ex] = g[t.ex] || []).push(t));
  Object.values(g).forEach(l => l.sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id)));
  return Object.entries(g).sort((a, b) => b[1][0].date.localeCompare(a[1][0].date)); };
const openSheet = html => { const sh = $('#sheet'); sh.hidden = false; sh.innerHTML = html; };
// Vitrina: un trofeo por ejercicio sobre baldas; al tocarlo salen todos los récords de ese ejercicio
// Vitrina dinámica: todos los bloques a la vista, con tantas baldas como hagan falta
function openTrophies() {
  const groups = trophyGroups(), keys = Object.keys(TYPES);
  const byType = {};
  groups.forEach(g => (byType[g[1][0].type] = byType[g[1][0].type] || []).push(g));
  const types = keys.filter(k => byType[k]);
  const shelvesOf = list => { const r = []; for (let i = 0; i < Math.max(list.length, 1); i += 3) r.push([0, 1, 2].map(k => list[i + k])); return r; };
  const item = (g, k) => g
    ? `<button class="trophy-item" style="--d:${(k * .9).toFixed(1)}s" data-act="extrophies" data-ex="${esc(g[0])}"><span class="tfig">${trophyArt(g[1][0].type)}${g[1].length > 1 ? `<b class="tcount">${g[1].length}</b>` : ''}</span><span class="plaque">${esc(g[0])}</span></button>`
    : `<span class="trophy-item ghost"><span class="tfig">${TROPHY_SVG}</span></span>`;
  const block = (label, list) => `<div class="cab-block">${label ? `<div class="cab-sec"><span>${label}</span></div>` : ''}${shelvesOf(list).map(sh => `<div class="shelf">${sh.map(item).join('')}</div>`).join('')}</div>`;
  const body = groups.length
    ? types.map(k => block(`${typeIcon(k, true)} ${TYPES[k].label} · ${byType[k].length}`, byType[k])).join('')
    : block('', []) + block('', []);
  openSheet(`<div class="panel"><div class="sheet-head"><h2 style="margin:0">Trofeos</h2><button class="icon close" data-act="closesheet" aria-label="Cerrar">✕</button></div>
    <div class="sheet-body"><div class="cab"><div class="cab-in"><div class="cab-plate"><span>Sala de trofeos</span></div>${body}<div class="glass"></div></div></div>
    <p class="muted" style="text-align:center;margin:14px 0 0">${groups.length ? 'Toca un trofeo para ver todos sus récords' : 'Aún no tienes trofeos. Supera tu mejor marca en un ejercicio y ganarás el primero.'}</p></div></div>`);
}
// Ventana con todos los récords de un ejercicio
function showTrophyEx(name) {
  const list = (trophyGroups().find(g => g[0] === name) || [name, []])[1];
  if (!list.length) return;
  closePop();
  const el = document.createElement('div');
  el.id = 'pop';
  el.innerHTML = `<div class="pop-card"><div class="pop-trophy">${trophyArt(list[0].type)}</div>
    <img class="pop-photo" src="${exImg(name)}" alt="" draggable="false">
    <div class="pop-ex" style="font-size:20px">${esc(name)}</div>
    <div class="muted">${list.length} récord${list.length === 1 ? '' : 's'} · mejor marca ${esc(fmtVal(list[0].m, list[0].v))}</div>
    <div class="pop-list timeline">${list.map(t => `<div class="tl-row"><span class="tl-cup">${TROPHY_SVG}</span><div class="tl-body">
      <div class="tl-gain">${esc(fmtGain(t))}</div><div class="muted">${esc(fmtVal(t.m, t.p))} → ${esc(fmtVal(t.m, t.v))}</div><div class="muted" style="font-size:12px">${esc(fmtDate(t.date, true))}</div></div></div>`).join('')}</div>
    <button class="btn block" data-act="closepop" style="margin-top:14px">Cerrar</button></div>`;
  document.body.appendChild(el);
}

/* ===== Eventos ===== */
document.addEventListener('click', ev => {
  if (ev.target.id === 'pop') { closePop(); return; }
  if (ev.target.id === 'sheet') { closeSheet(); return; }
  const tb = ev.target.closest('#tabs button');
  if (tb) {
    if (tb.dataset.tab === 'train') {
      const cur = currentId && sessionById(currentId);
      if (cur && !cur.exercises.length) { db.sessions = db.sessions.filter(x => x.id !== cur.id); save(); }
      currentId = null; closeSheet();
    }
    tab = tb.dataset.tab; render(); $('#app').scrollTop = 0; return; }
  const el = ev.target.closest('[data-act]');
  if (!el || el.tagName === 'SELECT') return;
  const d = el.dataset, s = currentId && sessionById(currentId);
  switch (d.act) {
    case 'start': {
      let ses = db.sessions.find(x => x.date === today() && x.type === d.type);
      if (!ses) { ses = { id: uid(), date: today(), type: d.type, exercises: [] }; db.sessions.push(ses); save(); }
      currentId = ses.id; tab = 'train'; render(); $('#app').scrollTop = 0; break; }
    case 'tone': tone = d.c; localStorage.setItem('gymlog.tone', tone); applyTone(); render(); break;
    case 'calprev': if (--cal.m < 0) { cal.m = 11; cal.y--; } render(); break;
    case 'calnext': if (++cal.m > 11) { cal.m = 0; cal.y++; } render(); break;
    case 'moredays': showAllDays = !showAllDays; render(); break;
    case 'calday': {
      const all = Object.keys(daysMap()).sort().reverse(), had = all.includes(d.date), opening = had && !(cal.sel === d.date && openDays.has(d.date));
      cal.sel = d.date;
      if (had) { if (opening) { openDays.add(d.date); if (all.indexOf(d.date) >= DAYS_SHOWN) showAllDays = true; } else openDays.delete(d.date); }
      render();
      if (opening) { const t = document.querySelector(`.day-acc[data-date="${d.date}"]`); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
      break; }
    case 'open': currentId = d.id; tab = 'train'; render(); $('#app').scrollTop = 0; break;
    case 'home':
      if (s && !s.exercises.length) { db.sessions = db.sessions.filter(x => x.id !== s.id); save(); }
      currentId = null; render(); break;
    case 'pick': openPicker(); break;
    case 'newlog': openLog(); break;
    case 'trophies': openTrophies(); break;
    case 'extrophies': showTrophyEx(d.ex); break;
    case 'closepop': closePop(); break;
    case 'pyropen': openPyr(+d.ei); break;
    case 'pyrgo': { pyr.kg = document.getElementById('pyrkg').value.replace(',', '.'); pyr.phase = 'lift'; drawPyr(); break; }
    case 'pyrdone': pyrNext(); break;
    case 'pyrskip': clearInterval(pyr.t); pyr.phase = 'lift'; drawPyr(); break;
    case 'pyrclose': { const n = pyr.added, ei = pyr.ei; closePop(); if (n) checkTrophy(ei); break; }
    case 'editlog': openLog(db.logs.find(x => x.id === d.id)); break;
    case 'logkind': logKind = d.k; document.querySelectorAll('[data-act=logkind]').forEach(b => b.classList.toggle('on', b.dataset.k === logKind)); break;
    case 'savelog': {
      const sec = Math.round(num($('#logh').value) * 3600 + num($('#logm').value) * 60 + num($('#logs').value)), bpm = num($('#logbpm').value), kcal = num($('#logkcal').value);
      if (!sec && !bpm && !kcal) { $('#logm').focus(); break; }
      const date = $('#logdate').value || today(), cur = editLogId && db.logs.find(x => x.id === editLogId);
      if (cur) { Object.assign(cur, { date, kind: logKind, sec, bpm, kcal }); delete cur.min; }
      else db.logs.push({ id: uid(), date, kind: logKind, sec, bpm, kcal });
      save(); closeSheet(); render(); break; }
    case 'dellog':
      if (confirm('¿Borrar este registro?')) { db.logs = db.logs.filter(x => x.id !== d.id); save(); render(); } break;
    case 'closesheet': closeSheet(); break;
    case 'addex': addExercise(d.name); break;
    case 'addcustom': {
      const n = $('#newex').value.trim();
      if (!n) break;
      (db.custom[s.type] = db.custom[s.type] || []);
      if (!exercisesFor(s.type).includes(n)) db.custom[s.type].push(n);
      addExercise(n); break; }
    case 'delex':
      if (confirm('¿Quitar este ejercicio?')) { dropTrophies(t => t.sessionId === s.id && t.ex === s.exercises[+d.ei].name); s.exercises.splice(+d.ei, 1); save(); render(); } break;
    case 'addset': {
      const e = s.exercises[+d.ei], l = e.sets[e.sets.length - 1] || { w: 0, r: 0 };
      e.sets.push({ w: l.w, r: l.r, i: l.i, v: l.v }); save(); render(); checkTrophy(+d.ei); break; }
    case 'delset': s.exercises[+d.ei].sets.splice(+d.si, 1); save(); render(); checkTrophy(+d.ei); break;
    case 'delsession':
      if (confirm('¿Borrar este entreno entero?')) { dropTrophies(t => t.sessionId === d.id); db.sessions = db.sessions.filter(x => x.id !== d.id); save(); currentId = null; render(); } break;
    case 'export': {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' }));
      a.download = `gymlog-${today()}.json`; a.click(); break; }
    case 'import': $('#file').click(); break;
    case 'synccfg': {
      const repo = $('#syncrepo').value.trim().replace(/^https?:\/\/github\.com\//, '').replace(/\.git$/, ''), token = $('#synctoken').value.trim();
      if (!/^[\w.-]+\/[\w.-]+$/.test(repo) || !token) { setMsg('Escribe repositorio (usuario/repo) y token'); break; }
      sync = { repo, token }; localStorage.setItem(SKEY, JSON.stringify(sync)); render(); runSync(); break; }
    case 'syncnow': runSync(); break;
    case 'syncoff':
      if (confirm('¿Desconectar? Tus datos siguen en el móvil y en GitHub.')) { sync = null; localStorage.removeItem(SKEY); syncMsg = ''; render(); } break;
  }
});

document.addEventListener('input', ev => {
  const i = ev.target;
  if (!i.dataset.f) return;
  const s = sessionById(currentId);
  const st = s.exercises[+i.dataset.ei].sets[+i.dataset.si], f = i.dataset.f, row = i.closest('.set');
  const mins = () => num(row.querySelector('[data-f$=m]').value), secs = () => num(row.querySelector('[data-f$=s]').value);
  if (f === 'wm' || f === 'ws') st.w = mins() + secs() / 60;       // cardio: minutos (con decimales)
  else if (f === 'rm' || f === 'rs') st.r = Math.round(mins() * 60 + secs()); // ejercicios de tiempo: segundos
  else st[f] = num(i.value);
  save();
});

document.addEventListener('change', ev => {
  const t = ev.target;
  if (t.dataset.act === 'progsel') { progEx = t.value; animData = true; render(); }
  if (t.dataset.f && t.dataset.ei !== undefined) checkTrophy(+t.dataset.ei);
  if (t.id === 'file' && t.files[0]) {
    t.files[0].text().then(txt => {
      try {
        const data = JSON.parse(txt);
        if (!Array.isArray(data.sessions)) throw 0;
        if (!confirm(`Esto reemplazará tus datos actuales por ${data.sessions.length} entrenos. ¿Continuar?`)) return;
        db = { sessions: data.sessions, custom: data.custom || {}, deleted: data.deleted || {}, logs: data.logs || [], trophies: data.trophies || [] };
        takeSnap(); allItems().forEach(s => s.u = Date.now());
        save(); currentId = null; render();
      } catch { alert('Archivo no válido'); }
    });
  }
});

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
render();
if (sync) runSync();
document.addEventListener('visibilitychange', () => { if (!document.hidden && sync) runSync(); });
