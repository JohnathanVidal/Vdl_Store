/* Firebase init + utilidades globales (SDK compat: funciona sin bundler) */
const firebaseConfig = { apiKey: "AIzaSyAMkE4mDOO7gMJqtDyaPKS3SyW2JotAC8Q", authDomain: "vdl-store-9f7b0.firebaseapp.com", projectId: "vdl-store-9f7b0", storageBucket: "vdl-store-9f7b0.firebasestorage.app", messagingSenderId: "416315497231", appId: "1:416315497231:web:689bfbbab01c913889bc7a" };
firebase.initializeApp(firebaseConfig);
const auth = firebase.auth(), db = firebase.firestore(), TS = () => firebase.firestore.FieldValue.serverTimestamp();
const WA = '573203203445';
const $ = (s, r = document) => r.querySelector(s);
const fmt = n => '$' + Number(n || 0).toLocaleString('es-CO');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const toast = m => { const t = document.createElement('div'); t.className = 'toast-k'; t.textContent = m; document.body.append(t); setTimeout(() => t.remove(), 2800) };
/* Carrito leído con validación (localStorage puede ser manipulado) */
function loadCart() { try { const a = JSON.parse(localStorage.getItem('vdlCart') || '[]'); return Array.isArray(a) ? a.slice(0, 30).filter(i => i && typeof i.id == 'string' && Number.isFinite(i.price)).map(i => ({ ...i, qty: Math.min(20, Math.max(1, parseInt(i.qty) || 1)) })) : [] } catch (e) { return [] } }
/* Tallas por sistema y colores comunes */
const _r = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => String(a + i));
const SIZE_SYSTEMS = { 'Ropa (XS a XXL)': ['XS', 'S', 'M', 'L', 'XL', 'XXL'], 'Calzado Colombia': _r(34, 45), 'Calzado Europa (EU)': _r(35, 47), 'Calzado EE.UU. hombre (US)': _r(6, 14), 'Calzado EE.UU. mujer (US)': _r(5, 12), 'Calzado Reino Unido (UK)': _r(3, 12), 'Talla única': ['Única'] };
const COLORS = { 'Negro': '#000000', 'Blanco': '#ffffff', 'Gris': '#808080', 'Beige': '#d9c7a3', 'Café': '#6b4423', 'Azul': '#1f4fd8', 'Azul marino': '#14213d', 'Rojo': '#d62828', 'Rosado': '#f4a6c0', 'Verde': '#2e8b57', 'Amarillo': '#f4d03f', 'Naranja': '#f28c28', 'Morado': '#7b4bb7', 'Plateado': '#c0c0c0', 'Dorado': '#d4af37', 'Multicolor': '#888888', 'Único': '#cccccc' };
/* Estado global */
const S = { user: null, role: null, cats: [], prods: [], ready: false, cart: loadCart() };
/* Solo las 4 primeras activas por defecto; el admin activa el resto */
const DEFAULT_CATS = [['mujer', 'Mujer', 1], ['hombre', 'Hombre', 1], ['calzado', 'Calzado', 1], ['deportivo', 'Deportivo', 1], ['curve', 'Curve', 0], ['kids', 'Kids', 0], ['accesorios', 'Accesorios', 0], ['home', 'Home', 0], ['belleza', 'Belleza', 0]].map(([id, name, a], i) => ({ id, name, active: !!a, order: i }));

/* Un producto puede tener varias categorías (categories[]); category = la principal (compatibilidad con pedidos e informes) */
const catsOf = p => p.categories?.length ? p.categories : (p.category ? [p.category] : []);
const catName = id => (S.cats.find(c => c.id == id) || {}).name || id;
/* Etiqueta de género: hombre = azul, mujer = rosado, ambas = mixto (gris), ninguna = nada */
const prodGender = p => { const c = catsOf(p), h = c.includes('hombre'), m = c.includes('mujer'); return h && m ? 'mixto' : h ? 'hombre' : m ? 'mujer' : '' };
const gTag = g => g === 'mixto' ? '<span class="gb x">Mixto</span>' : g === 'hombre' ? '<span class="gb h">Hombre</span>' : g === 'mujer' ? '<span class="gb m">Mujer</span>' : '';
const genderTag = p => gTag(prodGender(p));
/* Género de un color: el que se le asignó, o el del producto si no tiene uno propio */
const colorGender = (p, n) => (p.colors || []).find(c => c.name === n)?.gender || prodGender(p);
