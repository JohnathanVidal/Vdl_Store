/* Carrito (localStorage) + pedido por WhatsApp */
const saveCart=()=>{localStorage.setItem('vdlCart',JSON.stringify(S.cart));$('#cBadge').textContent=S.cart.reduce((a,i)=>a+i.qty,0)};
function addCart(it){
  const k=i=>[i.id,i.size,i.color].join('|'),f=S.cart.find(i=>k(i)==k(it));
  f?f.qty+=it.qty:S.cart.push(it);saveCart();toast('Agregado a la bolsa');
}
const cartQty=(i,d)=>{S.cart[i].qty=Math.min(20,Math.max(1,S.cart[i].qty+d));saveCart();cartView()};
const cartDel=i=>{S.cart.splice(i,1);saveCart();cartView()};
const cartTotal=()=>S.cart.reduce((a,i)=>a+i.price*i.qty,0);
function cartView(){
  const v=$('#view');
  if(!S.cart.length){v.innerHTML='<div class="wrap empty"><p>Tu bolsa está vacía.</p><a class="btn-k" href="#/c/all">Ver catálogo</a></div>';return}
  v.innerHTML=`<div class="wrap" style="max-width:720px"><h2 class="sec">Tu bolsa</h2>${S.cart.map((i,n)=>`<div class="cl"><img src="${esc(i.img)}" alt=""><div class="flex-grow-1"><div>${esc(i.name)}</div><small>${i.size?'Talla '+esc(i.size):''} ${i.color?'· '+esc(i.color):''}</small><b>${fmt(i.price)}</b>
  <div class="qty mt-2"><button onclick="cartQty(${n},-1)">−</button> <span class="px-2">${i.qty}</span> <button onclick="cartQty(${n},1)">+</button> <button class="x ms-3" onclick="cartDel(${n})">Quitar</button></div></div></div>`).join('')}
  <div class="d-flex justify-content-between my-3"><span>Total</span><b>${fmt(cartTotal())}</b></div>
  <button class="btn-k w-100" id="waBtn" onclick="checkout()">Enviar pedido por WhatsApp</button>
  <p class="empty py-2" style="font-size:.8rem">${S.user?'Pedido a nombre de '+esc(S.user.displayName):'Te pediremos ingresar con Google para registrar tu pedido.'}</p></div>`;
}
function waMessage(id,items,total){
  const l=items.map((i,n)=>`${n+1}. ${i.name}\n   Talla: ${i.size||'-'} | Color: ${i.color||'-'} | Cant: ${i.qty}\n   Unitario: ${fmt(i.price)} | Subtotal: ${fmt(i.price*i.qty)}`).join('\n\n');
  return `Hola VDL Store 👋, quiero hacer este pedido (#${id.slice(0,6).toUpperCase()}):\n\n${l}\n\n*Total: ${fmt(total)}*\n\nCliente: ${S.user.displayName}\nEmail: ${S.user.email}\n\nPor favor confírmenme la disponibilidad de stock y las formas de pago. ¡Gracias!`;
}
async function checkout(){
  if(!S.user){await login();if(!S.user)return}
  const b=$('#waBtn');b.disabled=true;b.textContent='Registrando pedido…';
  try{
    const items=[];
    /* Precios, nombre y stock se releen de Firestore: nunca se confía en el carrito local */
    for(const i of S.cart){const d=await db.collection('products').doc(i.id).get(),p=d.data();if(!d.exists||!p.active)continue;const vs=p.variants||[];if(vs.length&&!vs.some(v=>v.size==i.size&&v.color==i.color&&v.active&&v.stock>0))continue;
      items.push({productId:i.id,name:p.name,category:p.category||'',size:String(i.size||'').slice(0,20),color:String(i.color||'').slice(0,30),qty:Math.min(20,Math.max(1,parseInt(i.qty)||1)),price:p.price,status:'Pendiente'})}
    if(!items.length)throw{code:'productos no disponibles'};
    const total=items.reduce((a,i)=>a+i.price*i.qty,0);
    const ref=await db.collection('orders').add({userId:S.user.uid,customer:{name:S.user.displayName,email:S.user.email},items,total,status:'Pendiente',notes:'',createdAt:TS()});
    const url=`https://wa.me/${WA}?text=${encodeURIComponent(waMessage(ref.id,items,total))}`;
    S.cart=[];saveCart();location.href=url;
  }catch(e){toast('No se pudo registrar el pedido: '+e.code);b.disabled=false;b.textContent='Enviar pedido por WhatsApp'}
}
