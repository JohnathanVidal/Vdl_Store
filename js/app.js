/* Tienda: datos, rutas (#/, #/c/:id, #/p/:id, #/cart, #/admin), catálogo y producto */
const F = { max: 0, size: '', color: '', sort: '' }, SEL = { size: '', color: '' };
const activeCats = () => S.cats.filter(c => c.active);
const visible = () => { const ids = activeCats().map(c => c.id); return S.prods.filter(p => catsOf(p).some(x => ids.includes(x))) };
async function loadData() {
  const [c, p] = await Promise.all([db.collection('categories').orderBy('order').get(), db.collection('products').where('active', '==', true).get()]);
  S.cats = c.empty ? DEFAULT_CATS : c.docs.map(d => ({ id: d.id, ...d.data() }));
  S.prods = p.docs.map(d => ({ id: d.id, ...d.data() }));
}
const card = p => `<a class="pcard" href="#/p/${p.id}"${cardAttr(p)}><div class="pimg"><img loading="lazy" src="${esc(cover(p))}" alt="${esc(p.name)}">${p.oldPrice > p.price ? `<span class="tag">-${Math.round(100 - p.price / p.oldPrice * 100)}%</span>` : ''}${favHeart(p.id)}<div class="gslot">${genderTag(p)}</div></div><div class="pinfo">${cardDots(p)}<div class="pname">${esc(p.name)}</div><b>${fmt(p.price)}</b>${p.oldPrice > p.price ? `<s class="old">${fmt(p.oldPrice)}</s>` : ''}</div></a>`;
const chips = cur => `<div class="chips"><a class="${cur == 'all' ? 'on' : ''}" href="#/c/all">Todo</a>${activeCats().map(c => `<a class="${cur == c.id ? 'on' : ''}" href="#/c/${c.id}">${esc(c.name)}</a>`).join('')}</div>`;
const shelf = (t, a) => a.length ? `<h2 class="sec">${t}</h2><div class="grid">${a.slice(0, 8).map(card).join('')}</div>` : '';
function renderChrome() {
  $('#cBadge').textContent = S.cart.reduce((a, i) => a + i.qty, 0);
  $('#uBtn').textContent = S.user ? (S.user.displayName || '').split(' ')[0] : 'Ingresar';
  $('#uBtn').onclick = S.user ? () => { location.hash = S.role == 'admin' ? '#/admin' : '#/account' } : login;
  $('#menuBody').innerHTML = `<a class="d-block py-2" onclick="go(event,this.hash)" href="#/c/all">Todo el catálogo</a>${activeCats().map(c => `<a class="d-block py-2" onclick="go(event,this.hash)" href="#/c/${c.id}">${esc(c.name)}</a>`).join('')}<hr>${S.user ? '<a class="d-block py-2" onclick="go(event,this.hash)" href="#/account">Mis favoritos</a>' : ''}${S.role == 'admin' ? '<a class="d-block py-2" onclick="go(event,this.hash)" href="#/admin">Panel de administración</a>' : ''}${S.user ? '<button class="lnk" onclick="logout()">Cerrar sesión</button>' : '<button class="lnk" onclick="login()">Ingresar con Google</button>'}`;
}
function home() {
  const v = visible(), byDate = [...v].sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)), best = [...v].sort((a, b) => (b.sold || 0) - (a.sold || 0));
  $('#view').innerHTML = `<section class="hero"><div class="wrap"><h1><span class="xh">Temporada<svg class="xhat" viewBox="0 0 100 76" aria-hidden="true"><path d="M12 58C16 28 36 10 64 12c0 18 14 32 26 46z" fill="#d62828"/><path d="M12 58C16 28 36 10 64 12c-18 8-34 22-40 46z" fill="#b01e1e" opacity=".5"/><rect x="6" y="54" width="90" height="16" rx="8" fill="#fff"/><circle cx="66" cy="12" r="10" fill="#fff"/></svg></span><br>Navideña</h1><p>Prendas esenciales, cortes limpios y precios claros. Pide por WhatsApp en minutos.</p><a class="btn-k" href="#/c/all">Ver catálogo</a></div></section>${chips('')}<div class="wrap pt-0">${shelf('Destacados', v.filter(p => p.featured))}${shelf('Nuevos', byDate)}${shelf('Más vendidos', best.filter(p => p.sold))}${v.length ? '' : '<p class="empty">Aún no hay productos. El administrador puede cargarlos desde el panel.</p>'}</div>`;
}
function catalog(id = 'all') {
  let a = visible().filter(p => id == 'all' || catsOf(p).includes(id));
  const sizes = [...new Set(a.flatMap(p => (p.sizes || []).map(s => s.size)))], colors = [...new Set(a.flatMap(p => (p.colors || []).map(c => c.name)))];
  if (F.max) a = a.filter(p => p.price <= F.max);
  if (F.size) a = a.filter(p => (p.sizes || []).some(s => s.size == F.size && s.active !== false && s.stock > 0));
  if (F.color) a = a.filter(p => (p.colors || []).some(c => c.name == F.color && c.active !== false));
  if (F.sort == 'asc') a.sort((x, y) => x.price - y.price); if (F.sort == 'desc') a.sort((x, y) => y.price - x.price);
  const o = (arr, k) => arr.map(x => `<option ${F[k] == x ? 'selected' : ''}>${esc(x)}</option>`).join('');
  $('#view').innerHTML = `${chips(id)}<div class="wrap pt-0"><div class="filters">
  <select onchange="F.max=+this.value;catalog('${id}')"><option value="0">Precio</option>${[50000, 100000, 200000, 400000].map(x => `<option value="${x}" ${F.max == x ? 'selected' : ''}>Hasta ${fmt(x)}</option>`).join('')}</select>
  <select onchange="F.size=this.value;catalog('${id}')"><option value="">Talla</option>${o(sizes, 'size')}</select>
  <select onchange="F.color=this.value;catalog('${id}')"><option value="">Color</option>${o(colors, 'color')}</select>
  <select onchange="F.sort=this.value;catalog('${id}')"><option value="">Orden</option><option value="asc" ${F.sort == 'asc' ? 'selected' : ''}>Menor precio</option><option value="desc" ${F.sort == 'desc' ? 'selected' : ''}>Mayor precio</option></select></div>
  ${a.length ? `<div class="grid">${a.map(card).join('')}</div>` : '<p class="empty">No hay productos con estos filtros.</p>'}</div>`;
}
function product(id) {
  const p = S.prods.find(x => x.id == id); if (!p) { $('#view').innerHTML = '<p class="empty">Producto no disponible.</p>'; return }
  CUR = p; SEL.size = SEL.color = ''; const im = GAL.items = galItems(p), at = p.attrs || {}, c0 = im[0]?.c; GAL.i = 0;
  $('#view').innerHTML = `<div class="wrap"><div class="gal"><div><div class="zwrap"><img class="main" id="mainImg" src="${esc(im[0]?.u || '')}" alt="">${favHeart(p.id)}${im.length > 1 ? '<button type="button" class="gnav gprev" aria-label="Imagen anterior" onclick="galShow(GAL.i-1,true)">‹</button><button type="button" class="gnav gnext" aria-label="Imagen siguiente" onclick="galShow(GAL.i+1,true)">›</button>' : ''}<div class="lens"></div><div class="zres"></div></div><div class="thumbs">${im.map((x, k) => `<img class="${k == 0 ? 'cur ' : ''}${c0 && x.c === c0 ? 'grp' : ''}" src="${esc(x.u)}" alt="" onclick="galShow(${k},true)">`).join('')}</div></div>
  <div><div id="gtag">${genderTag(p)}</div><h1 style="font-size:1.4rem;font-weight:600;margin-top:.4rem">${esc(p.name)}</h1><p><b style="font-size:1.3rem">${fmt(p.price)}</b>${p.oldPrice > p.price ? `<s class="old">${fmt(p.oldPrice)}</s>` : ''}</p>
  ${(p.sizes || []).length ? `<p class="mb-1 mt-3">Talla</p>${p.sizes.map(s => `<button class="opt" ${s.active === false || s.stock <= 0 ? 'disabled' : ''} onclick="pick('size','${esc(s.size)}',this)">${esc(s.size)}</button>`).join('')}` : ''}
  ${(p.colors || []).length ? `<p class="mb-1 mt-3">Color</p>${p.colors.map(c => `<button class="opt" data-c="${esc(c.name)}" ${c.active === false || c.stock <= 0 ? 'disabled' : ''} onclick="pick('color','${esc(c.name)}',this)"><span class="sw-c" style="background:${esc(swGrad(cHex(c)))};width:16px;height:16px;margin-right:.4rem"></span>${esc(c.name)}</button>`).join('')}` : ''}
  <button class="btn-k w-100 mt-3" onclick="addFromPage('${p.id}')">Agregar a la bolsa</button>
  <p class="mt-3" style="color:var(--g3)">${esc(p.description)}</p>
  <table class="attrs">${Object.entries(at).filter(([, v]) => v).map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join('')}</table></div></div></div>`; zoomInit(); galInit(); lbInit();
}
function pick(k, v, b) { SEL[k] = v; b.parentNode.querySelectorAll('.opt').forEach(x => { if (x.getAttribute('onclick').startsWith("pick('" + k)) x.classList.remove('on') }); b.classList.add('on'); if (k == 'size') colorAvail(); if (k == 'color') { galColor(v); updGender() } }
function addFromPage(id) {
  const p = S.prods.find(x => x.id == id);
  if ((p.sizes || []).length && !SEL.size) return toast('Elige una talla');
  if ((p.colors || []).length && !SEL.color) return toast('Elige un color');
  const vs = p.variants || []; if (vs.length && !vs.some(v => v.size == SEL.size && v.color == SEL.color && v.active && v.stock > 0)) return toast('Esa combinación no está disponible');
  addCart({ id: p.id, name: p.name, img: (SEL.color && GAL.items.find(x => x.c === SEL.color)?.u) || cover(p), price: p.price, category: p.category, size: SEL.size, color: SEL.color, qty: 1 });
}
function route() {
  if (!S.ready) return; const [, r, a] = location.hash.slice(1).split('/'); window.scrollTo(0, 0);
  ({ c: () => catalog(a), p: () => product(a), cart: cartView, admin: adminView, account: accountView }[r] || home)();
}
addEventListener('hashchange', route);
loadData().then(() => { S.ready = true; renderChrome(); saveCart(); route() }).catch(e => { $('#view').innerHTML = '<p class="empty">No se pudo cargar la tienda (' + esc(e.code || e.message) + '). Revisa las reglas de Firestore y abre la página desde http://localhost o tu hosting.</p>' });

/* ===== v2 ===== */
let CUR;
const menuClose = () => bootstrap.Offcanvas.getInstance('#menu')?.hide();
/* Header: blanco arriba, "liquid glass" al hacer scroll */
addEventListener('scroll', () => $('.top').classList.toggle('glass', scrollY > 20), { passive: true });
/* Con variantes (talla+color), solo se habilitan los colores que existen en la talla elegida */
function colorAvail() { const vs = CUR.variants || []; if (!vs.length) return; document.querySelectorAll('[data-c]').forEach(b => { const ok = vs.some(v => v.size == SEL.size && v.color == b.dataset.c && v.active && v.stock > 0); b.disabled = !ok; if (!ok && b.classList.contains('on')) { b.classList.remove('on'); SEL.color = '' } }) }
/* Lupa tipo AliExpress (solo PC con mouse) */
function zoomInit() {
  const w = $('.zwrap'), img = $('#mainImg'); if (!w || !(matchMedia('(min-width:992px)').matches && !matchMedia('(pointer:coarse)').matches)) return;
  const lens = $('.lens'), res = $('.zres'), Z = 2.5;
  w.onmouseenter = () => { res.style.width = w.offsetWidth + 'px'; res.style.height = w.offsetHeight + 'px'; res.style.backgroundImage = `url("${img.src}")`; res.style.backgroundSize = `${w.offsetWidth * Z}px ${w.offsetHeight * Z}px`; lens.style.display = res.style.display = 'block' };
  w.onmouseleave = () => { lens.style.display = res.style.display = 'none' };
  w.onmousemove = e => {
    const r = w.getBoundingClientRect(), lw = r.width / Z, lh = r.height / Z, x = Math.min(Math.max(e.clientX - r.left - lw / 2, 0), r.width - lw), y = Math.min(Math.max(e.clientY - r.top - lh / 2, 0), r.height - lh);
    Object.assign(lens.style, { width: lw + 'px', height: lh + 'px', left: x + 'px', top: y + 'px' }); res.style.backgroundPosition = `-${x * Z}px -${y * Z}px`
  };
}

/* Lightbox a pantalla completa al tocar la imagen (móvil/táctil; en PC con mouse se mantiene la lupa) */
function lbClose() { const b = $('.lb'); if (b) b.remove(); document.body.style.overflow = ''; removeEventListener('keydown', lbKey) }
function lbKey(e) { if (e.key === 'Escape') lbClose() }
function lbInit() {
  const img = $('#mainImg'); if (!img || (matchMedia('(min-width:992px)').matches && !matchMedia('(pointer:coarse)').matches)) return;
  img.style.cursor = 'zoom-in';
  img.addEventListener('click', () => {
    lbClose(); const b = document.createElement('div'); b.className = 'lb'; b.setAttribute('role', 'dialog'); b.setAttribute('aria-modal', 'true');
    b.innerHTML = '<button type="button" class="lb-x" aria-label="Cerrar">&times;</button><img alt="">'; b.querySelector('img').src = img.currentSrc || img.src;
    b.addEventListener('click', e => { if (e.target.tagName !== 'IMG') lbClose() });
    document.body.appendChild(b); document.body.style.overflow = 'hidden'; addEventListener('keydown', lbKey);
  });
}

/* Navegación del menú lateral: cambia la ruta y cierra el panel (no depende del comportamiento por defecto del enlace) */
function go(e, h) { e.preventDefault(); menuClose(); if (location.hash === h) route(); else location.hash = h }
document.addEventListener('themechange', () => { if (location.hash === '#/admin' && A.tab === 'reports') adminView() });

/* ===== v3: imágenes por color (estilo Shein) ===== */
/* Portada: primera imagen general o, si no hay, la primera imagen de algún color */
const cover = p => p.images?.[0] || (p.colorImages || []).find(g => g.images?.length)?.images[0] || '';
/* Lista plana [{u:url, c:color|''}]: primero imágenes generales, luego las de cada color (sin repetir URLs) */
function galItems(p) {
  const it = [], seen = new Set();
  (p.colorImages || []).forEach(g => (g.images || []).forEach(u => seen.add(u)));
  (p.images || []).forEach(u => { if (!seen.has(u)) it.push({ u, c: '' }) });
  (p.colorImages || []).forEach(g => (g.images || []).forEach(u => it.push({ u, c: g.color })));
  return it;
}
const GAL = { items: [], i: 0 };
/* Muestra la imagen i. Si la acción viene del usuario (clic, miniatura, deslizar) se selecciona el color de esa imagen */
function galShow(i, sync) {
  const n = GAL.items.length, m = $('#mainImg'); if (!n || !m) return;
  const d = i >= GAL.i ? 1 : -1; i = (i % n + n) % n; GAL.i = i; const it = GAL.items[i];
  m.src = it.u; m.style.setProperty('--dx', d * 28 + 'px'); m.classList.remove('gin'); void m.offsetWidth; m.classList.add('gin');
  const z = $('.zres'); if (z && z.style.display === 'block') z.style.backgroundImage = `url("${it.u}")`;
  const th = [...document.querySelectorAll('.thumbs img')], bar = $('.thumbs');
  th.forEach((t, k) => { t.classList.toggle('cur', k === i); t.classList.toggle('grp', !!it.c && GAL.items[k].c === it.c) });
  if (th[i] && bar) bar.scrollTo({ left: th[i].offsetLeft - (bar.clientWidth - th[i].clientWidth) / 2, behavior: 'smooth' });
  if (sync) galSyncColor(it.c);
}
/* Imagen -> color. Si ese color no está disponible en la talla elegida, se limpia la selección de color */
function galSyncColor(c) {
  if (!c || c === SEL.color) return;
  const all = [...document.querySelectorAll('[data-c]')], b = all.find(x => x.dataset.c === c); if (!b) return;
  all.forEach(x => x.classList.remove('on'));
  if (b.disabled) { SEL.color = ''; updGender(); return }
  b.classList.add('on'); SEL.color = c; updGender();
}
/* Color -> imágenes: salta a la primera imagen de ese color (si ya estás viendo una de ese color, no se mueve) */
function galColor(c) { const k = GAL.items.findIndex(x => x.c === c); if (k < 0 || GAL.items[GAL.i]?.c === c) return; galShow(k, false) }
/* Deslizar (táctil) sobre la imagen principal */
function galInit() {
  const w = $('.zwrap'); if (!w || GAL.items.length < 2) return; let x0 = null, y0 = 0;
  w.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY }, { passive: true });
  w.addEventListener('touchend', e => { if (x0 === null) return; const t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0; x0 = null; if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) galShow(GAL.i + (dx < 0 ? 1 : -1), true) }, { passive: true });
}

/* ===== v5: el texto del header se adapta a lo que hay debajo (modo cristal) ===== */
const LUM = new Map(), lumOf = (r, g, b) => (.299 * r + .587 * g + .114 * b) / 255;
/* Luminosidad de cada imagen en una grilla 8x8 (con CORS; si el servidor no lo permite se ignora sin afectar la imagen) */
function imgGrid(src) {
  if (LUM.has(src)) return LUM.get(src); LUM.set(src, undefined);
  const im = new Image(); im.crossOrigin = 'anonymous';
  im.onload = () => { try { const c = document.createElement('canvas'); c.width = c.height = 8; const x = c.getContext('2d'); x.drawImage(im, 0, 0, 8, 8); const d = x.getImageData(0, 0, 8, 8).data, g = []; for (let i = 0; i < d.length; i += 4)g.push(lumOf(d[i], d[i + 1], d[i + 2])); LUM.set(src, g); hdrTone() } catch (e) { LUM.set(src, null) } };
  im.onerror = () => LUM.set(src, null); im.src = src; return undefined;
}
/* Luminosidad (0 negro … 1 blanco) del primer elemento visible debajo del punto, ignorando el header */
function lumAt(x, y) {
  for (const el of document.elementsFromPoint(x, y)) {
    if (el.closest('.top')) continue;
    if (el.tagName === 'IMG') { const g = imgGrid(el.currentSrc || el.src); if (g) { const r = el.getBoundingClientRect(), cx = Math.min(7, Math.max(0, Math.floor((x - r.left) / r.width * 8))), cy = Math.min(7, Math.max(0, Math.floor((y - r.top) / r.height * 8))); return g[cy * 8 + cx] } continue }
    const m = getComputedStyle(el).backgroundColor.match(/[\d.]+/g);
    if (m && (m.length < 4 || +m[3] > .5)) return lumOf(+m[0], +m[1], +m[2]);
  }
  return document.documentElement.dataset.bsTheme === 'dark' ? 0 : 1;
}
let _ht = 0;
function hdrTone() {
  if (_ht) return; _ht = requestAnimationFrame(() => {
    _ht = 0;
    const top = $('.top'); if (!top) return;
    [$('.bar>:first-child'), $('.bar>.logo'), $('.bar>:last-child')].forEach(z => {
      if (!z) return;
      if (!top.classList.contains('glass')) { ['--hfg', '--hbg', '--hsh'].forEach(k => z.style.removeProperty(k)); return }
      const r = z.getBoundingClientRect(), y = r.top + r.height / 2, L = [.15, .5, .85].map(f => lumAt(r.left + r.width * f, y)).reduce((p, q) => p + q) / 3, dark = L < .5;
      z.style.setProperty('--hfg', dark ? '#ffffff' : '#0a0a0a'); z.style.setProperty('--hbg', dark ? '#000000' : '#ffffff');
      z.style.setProperty('--hsh', dark ? '0 1px 8px rgba(0,0,0,.5)' : '0 1px 8px rgba(255,255,255,.6)');
    });
  });
}
addEventListener('scroll', hdrTone, { passive: true }); addEventListener('resize', hdrTone); addEventListener('hashchange', () => setTimeout(hdrTone, 150));
addEventListener('load', () => setTimeout(hdrTone, 300)); document.addEventListener('themechange', () => setTimeout(hdrTone, 100));

/* ===== v6: puntos de colores en cada card + carrusel de colores al pasar el cursor ===== */
/* Colores disponibles (activos y con stock) con su imagen y a quién van dirigidos */
function cardColors(p) {
  const ci = p.colorImages || [];
  return (p.colors || []).filter(c => c.active !== false && c.stock > 0).map(c => ({ n: c.name, hx: cHex(c), img: (ci.find(g => g.color === c.name)?.images || [])[0] || '', g: colorGender(p, c.name) }));
}
const cardAttr = p => { const cs = cardColors(p); return cs.length < 2 ? '' : ` data-imgs="${esc(cs.map(x => x.img || cover(p)).join(' '))}" data-gs="${esc(cs.map(x => x.g).join(','))}"` };
const cardDots = p => {
  const cs = cardColors(p); if (cs.length < 2) return '';
  return `<div class="cdots">${cs.slice(0, 6).map((x, i) => `<span class="cd" data-k="${i}" title="${esc(x.n)}" style="background:${esc(swGrad(x.hx))}"></span>`).join('')}${cs.length > 6 ? `<span class="cmore">+${cs.length - 6}</span>` : ''}</div>`;
};
/* Muestra el color k en la card: cambia la foto, resalta el punto y ajusta la etiqueta Hombre/Mujer/Mixto de ese color */
function cardShow(c, k) {
  const u = (c.dataset.imgs || '').split(' '), im = c.querySelector('.pimg img'); if (!u[k] || !im) return;
  im.src = u[k]; im.classList.remove('cfade'); void im.offsetWidth; im.classList.add('cfade');
  c.querySelectorAll('.cd').forEach((d, i) => d.classList.toggle('on', i === k));
  const s = c.querySelector('.gslot'), g = (c.dataset.gs || '').split(',')[k]; if (s) s.innerHTML = g ? gTag(g) : c._g;
}
function cardStart(c) {
  if (c._on || !c.dataset.imgs) return; const u = c.dataset.imgs.split(' '); if (new Set(u).size < 2) return;
  c._on = true; c._o = c.querySelector('.pimg img').src; c._g = c.querySelector('.gslot')?.innerHTML || '';
  u.forEach(x => { new Image().src = x }); let k = -1;
  c._t = setInterval(() => { k = (k + 1) % u.length; cardShow(c, k) }, 1100);
  setTimeout(() => { if (c._t && k < 0) { k = 0; cardShow(c, 0) } }, 300);
}
function cardStop(c) {
  clearInterval(c._t); c._t = 0; if (!c._on) return; c._on = false;
  const im = c.querySelector('.pimg img'); if (im) im.src = c._o;
  c.querySelectorAll('.cd.on').forEach(d => d.classList.remove('on'));
  const s = c.querySelector('.gslot'); if (s) s.innerHTML = c._g;
}
document.addEventListener('mouseover', e => {
  if (!matchMedia('(hover:hover)').matches) return;
  const c = e.target.closest?.('.pcard'); if (!c) return; cardStart(c);
  const d = e.target.closest('.cd'); if (d && c._on) { clearInterval(c._t); c._t = 0; cardShow(c, +d.dataset.k) }   // sobre un punto: se queda en ese color
});
document.addEventListener('mouseout', e => { const c = e.target.closest?.('.pcard'); if (c && !c.contains(e.relatedTarget)) cardStop(c) });
/* Página de producto: la etiqueta de género sigue al color elegido */
const updGender = () => { const t = $('#gtag'); if (t && CUR) t.innerHTML = SEL.color ? gTag(colorGender(CUR, SEL.color)) : genderTag(CUR) };
