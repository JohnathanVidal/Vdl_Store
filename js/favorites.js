/* Favoritos: users/{uid}/favorites/{productId}. Solo con sesión iniciada; no afecta carrito ni pedidos. */
S.favs=new Set();
let FAV_PEND=null;const FAV_BUSY=new Set();
const favCol=()=>db.collection('users').doc(S.user.uid).collection('favorites');
const favIcon='<svg width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 00-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 00-7.8 7.8l1 1.1L12 21.2l7.8-7.7 1-1.1a5.5 5.5 0 000-7.8z"/></svg>';
/* Corazón (esquina superior derecha de la imagen). <span role=button> porque la card completa es un <a> */
const favHeart=id=>{const on=S.favs.has(id);return `<span class="fav${on?' on':''}" data-fav="${esc(id)}" role="button" tabindex="0" aria-pressed="${on}" aria-label="${on?'Quitar de favoritos':'Guardar en favoritos'}" onclick="favClick(event,'${esc(id)}')" onkeydown="if(event.key==='Enter'||event.key===' ')favClick(event,'${esc(id)}')">${favIcon}</span>`};
function favClick(e,id){e.preventDefault();e.stopPropagation();favToggle(id)}
function favPaint(id){
  const on=S.favs.has(id);
  document.querySelectorAll(`[data-fav="${CSS.escape(id)}"]`).forEach(b=>{b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);b.setAttribute('aria-label',on?'Quitar de favoritos':'Guardar en favoritos')});
}
async function loadFavs(){
  S.favs=new Set();if(!S.user)return;
  try{const s=await favCol().get();S.favs=new Set(s.docs.map(d=>d.id))}catch(e){console.warn('Favoritos no disponibles:',e.code||e.message)}
  /* si el usuario tocó el corazón sin sesión y luego inició sesión, se guarda ese producto */
  if(FAV_PEND){const id=FAV_PEND;FAV_PEND=null;if(!S.favs.has(id))await favToggle(id)}
}
async function favToggle(id){
  if(!S.user)return favLoginPrompt(id);
  if(FAV_BUSY.has(id))return;FAV_BUSY.add(id);
  const was=S.favs.has(id);
  was?S.favs.delete(id):S.favs.add(id);favPaint(id);
  if(/^#\/account/.test(location.hash))accountView();
  try{
    const r=favCol().doc(id);
    was?await r.delete():await r.set({productId:id,createdAt:TS()});
    toast(was?'Quitado de favoritos':'Guardado en favoritos');
  }catch(e){
    was?S.favs.add(id):S.favs.delete(id);favPaint(id);
    if(/^#\/account/.test(location.hash))accountView();
    toast('No se pudo actualizar favoritos: '+(e.code||e.message));
  }finally{FAV_BUSY.delete(id)}
}
/* Aviso para usuarios sin sesión */
function favLoginPrompt(id){
  FAV_PEND=id;$('#favModal')?.remove();
  const m=document.createElement('div');m.className='fav-modal';m.id='favModal';
  m.innerHTML='<div class="fav-box" role="dialog" aria-modal="true" aria-labelledby="favT"><p id="favT">Para guardar este producto en favoritos primero debes iniciar sesión</p><div class="d-flex gap-2 justify-content-center flex-wrap"><button type="button" class="btn-k" id="favGo">Iniciar sesión</button><button type="button" class="btn-o" id="favNo">Ahora no</button></div></div>';
  document.body.append(m);
  const onKey=e=>{if(e.key==='Escape')dismiss()};
  const shut=()=>{m.remove();document.removeEventListener('keydown',onKey)};
  const dismiss=()=>{FAV_PEND=null;shut()};
  document.addEventListener('keydown',onKey);
  m.addEventListener('click',e=>{if(e.target===m)dismiss()});
  $('#favNo').onclick=dismiss;
  $('#favGo').onclick=async()=>{shut();await login();if(!auth.currentUser)FAV_PEND=null};
  $('#favGo').focus();
}
/* Mi cuenta: perfil + favoritos */
function accountView(){
  const v=$('#view');
  if(!S.user){v.innerHTML='<div class="wrap empty"><p>Inicia sesión para ver tu cuenta y tus favoritos.</p><button class="btn-k" onclick="login()">Ingresar con Google</button></div>';return}
  const favs=visible().filter(p=>S.favs.has(p.id));
  v.innerHTML=`<div class="wrap"><div class="acc">${S.user.photoURL?`<img src="${esc(S.user.photoURL)}" alt="" referrerpolicy="no-referrer">`:''}<div><b>${esc(S.user.displayName)}</b><small>${esc(S.user.email)}</small></div></div>
  <h2 class="sec">Mis favoritos</h2>
  ${favs.length?`<div class="grid">${favs.map(card).join('')}</div>`:'<div class="empty"><p>Aún no tienes favoritos. Toca el corazón en un producto para guardarlo aquí.</p><a class="btn-k" href="#/c/all">Ver catálogo</a></div>'}
  <div class="d-flex gap-2 flex-wrap mt-4"><a class="btn-o" href="#/cart">Ver mi bolsa</a>${S.role=='admin'?'<a class="btn-o" href="#/admin">Panel de administración</a>':''}<button class="btn-o" onclick="logout()">Cerrar sesión</button></div></div>`;
}
