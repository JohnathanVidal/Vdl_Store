/* Tienda: datos, rutas (#/, #/c/:id, #/p/:id, #/cart, #/admin), catálogo y producto */
const F={max:0,size:'',color:'',sort:''},SEL={size:'',color:''};
const activeCats=()=>S.cats.filter(c=>c.active);
const visible=()=>{const ids=activeCats().map(c=>c.id);return S.prods.filter(p=>ids.includes(p.category))};
async function loadData(){
  const [c,p]=await Promise.all([db.collection('categories').orderBy('order').get(),db.collection('products').where('active','==',true).get()]);
  S.cats=c.empty?DEFAULT_CATS:c.docs.map(d=>({id:d.id,...d.data()}));
  S.prods=p.docs.map(d=>({id:d.id,...d.data()}));
}
const card=p=>`<a class="pcard" href="#/p/${p.id}"><div class="pimg"><img loading="lazy" src="${esc(p.images?.[0]||'')}" alt="${esc(p.name)}">${p.oldPrice>p.price?`<span class="tag">-${Math.round(100-p.price/p.oldPrice*100)}%</span>`:''}</div><div class="pinfo"><div class="pname">${esc(p.name)}</div><b>${fmt(p.price)}</b>${p.oldPrice>p.price?`<s class="old">${fmt(p.oldPrice)}</s>`:''}</div></a>`;
const chips=cur=>`<div class="chips"><a class="${cur=='all'?'on':''}" href="#/c/all">Todo</a>${activeCats().map(c=>`<a class="${cur==c.id?'on':''}" href="#/c/${c.id}">${esc(c.name)}</a>`).join('')}</div>`;
const shelf=(t,a)=>a.length?`<h2 class="sec">${t}</h2><div class="grid">${a.slice(0,8).map(card).join('')}</div>`:'';
function renderChrome(){
  $('#cBadge').textContent=S.cart.reduce((a,i)=>a+i.qty,0);
  $('#uBtn').textContent=S.user?(S.user.displayName||'').split(' ')[0]:'Ingresar';
  $('#uBtn').onclick=S.user?()=>{location.hash=S.role=='admin'?'#/admin':'#/cart'}:login;
  $('#menuBody').innerHTML=`<a class="d-block py-2" data-bs-dismiss="offcanvas" href="#/c/all">Todo el catálogo</a>${activeCats().map(c=>`<a class="d-block py-2" data-bs-dismiss="offcanvas" href="#/c/${c.id}">${esc(c.name)}</a>`).join('')}<hr>${S.role=='admin'?'<a class="d-block py-2" data-bs-dismiss="offcanvas" href="#/admin">Panel de administración</a>':''}${S.user?'<button class="lnk" onclick="logout()">Cerrar sesión</button>':'<button class="lnk" onclick="login()">Ingresar con Google</button>'}`;
}
function home(){
  const v=visible(),byDate=[...v].sort((a,b)=>(b.createdAt?.seconds||0)-(a.createdAt?.seconds||0)),best=[...v].sort((a,b)=>(b.sold||0)-(a.sold||0));
  $('#view').innerHTML=`<section class="hero"><div class="wrap"><h1>Nueva<br>temporada</h1><p>Prendas esenciales, cortes limpios y precios claros. Pide por WhatsApp en minutos.</p><a class="btn-k" href="#/c/all">Ver catálogo</a></div></section>${chips('')}<div class="wrap pt-0">${shelf('Destacados',v.filter(p=>p.featured))}${shelf('Nuevos',byDate)}${shelf('Más vendidos',best.filter(p=>p.sold))}${v.length?'':'<p class="empty">Aún no hay productos. El administrador puede cargarlos desde el panel.</p>'}</div>`;
}
function catalog(id='all'){
  let a=visible().filter(p=>id=='all'||p.category==id);
  const sizes=[...new Set(a.flatMap(p=>(p.sizes||[]).map(s=>s.size)))],colors=[...new Set(a.flatMap(p=>(p.colors||[]).map(c=>c.name)))];
  if(F.max)a=a.filter(p=>p.price<=F.max);
  if(F.size)a=a.filter(p=>(p.sizes||[]).some(s=>s.size==F.size&&s.active!==false&&s.stock>0));
  if(F.color)a=a.filter(p=>(p.colors||[]).some(c=>c.name==F.color&&c.active!==false));
  if(F.sort=='asc')a.sort((x,y)=>x.price-y.price);if(F.sort=='desc')a.sort((x,y)=>y.price-x.price);
  const o=(arr,k)=>arr.map(x=>`<option ${F[k]==x?'selected':''}>${esc(x)}</option>`).join('');
  $('#view').innerHTML=`${chips(id)}<div class="wrap pt-0"><div class="filters">
  <select onchange="F.max=+this.value;catalog('${id}')"><option value="0">Precio</option>${[50000,100000,200000,400000].map(x=>`<option value="${x}" ${F.max==x?'selected':''}>Hasta ${fmt(x)}</option>`).join('')}</select>
  <select onchange="F.size=this.value;catalog('${id}')"><option value="">Talla</option>${o(sizes,'size')}</select>
  <select onchange="F.color=this.value;catalog('${id}')"><option value="">Color</option>${o(colors,'color')}</select>
  <select onchange="F.sort=this.value;catalog('${id}')"><option value="">Orden</option><option value="asc" ${F.sort=='asc'?'selected':''}>Menor precio</option><option value="desc" ${F.sort=='desc'?'selected':''}>Mayor precio</option></select></div>
  ${a.length?`<div class="grid">${a.map(card).join('')}</div>`:'<p class="empty">No hay productos con estos filtros.</p>'}</div>`;
}
function product(id){
  const p=S.prods.find(x=>x.id==id);if(!p){$('#view').innerHTML='<p class="empty">Producto no disponible.</p>';return}
  SEL.size=SEL.color='';const im=p.images||[],at=p.attrs||{};
  $('#view').innerHTML=`<div class="wrap"><div class="gal"><div><img class="main" id="mainImg" src="${esc(im[0]||'')}" alt=""><div class="thumbs">${im.map(u=>`<img src="${esc(u)}" alt="" onclick="$('#mainImg').src=this.src">`).join('')}</div></div>
  <div><h1 style="font-size:1.4rem;font-weight:600">${esc(p.name)}</h1><p><b style="font-size:1.3rem">${fmt(p.price)}</b>${p.oldPrice>p.price?`<s class="old">${fmt(p.oldPrice)}</s>`:''}</p>
  ${(p.sizes||[]).length?`<p class="mb-1 mt-3">Talla</p>${p.sizes.map(s=>`<button class="opt" ${s.active===false||s.stock<=0?'disabled':''} onclick="pick('size','${esc(s.size)}',this)">${esc(s.size)}</button>`).join('')}`:''}
  ${(p.colors||[]).length?`<p class="mb-1 mt-3">Color</p>${p.colors.map(c=>`<button class="opt" ${c.active===false||c.stock<=0?'disabled':''} onclick="pick('color','${esc(c.name)}',this)"><span class="sw-c" style="background:${esc(c.hex)};width:16px;height:16px;margin-right:.4rem"></span>${esc(c.name)}</button>`).join('')}`:''}
  <button class="btn-k w-100 mt-3" onclick="addFromPage('${p.id}')">Agregar a la bolsa</button>
  <p class="mt-3" style="color:#444">${esc(p.description)}</p>
  <table class="attrs">${Object.entries(at).filter(([,v])=>v).map(([k,v])=>`<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join('')}</table></div></div></div>`;
}
function pick(k,v,b){SEL[k]=v;b.parentNode.querySelectorAll('.opt').forEach(x=>{if(x.getAttribute('onclick').startsWith("pick('"+k))x.classList.remove('on')});b.classList.add('on')}
function addFromPage(id){
  const p=S.prods.find(x=>x.id==id);
  if((p.sizes||[]).length&&!SEL.size)return toast('Elige una talla');
  if((p.colors||[]).length&&!SEL.color)return toast('Elige un color');
  addCart({id:p.id,name:p.name,img:p.images?.[0]||'',price:p.price,category:p.category,size:SEL.size,color:SEL.color,qty:1});
}
function route(){
  if(!S.ready)return;const [,r,a]=location.hash.slice(1).split('/');window.scrollTo(0,0);
  ({c:()=>catalog(a),p:()=>product(a),cart:cartView,admin:adminView}[r]||home)();
}
addEventListener('hashchange',route);
loadData().then(()=>{S.ready=true;renderChrome();saveCart();route()}).catch(e=>{$('#view').innerHTML='<p class="empty">No se pudo cargar la tienda ('+esc(e.code||e.message)+'). Revisa las reglas de Firestore y abre la página desde http://localhost o tu hosting.</p>'});
