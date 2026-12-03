/* Panel admin: pedidos, productos, categorías, informes */
const A={tab:'orders',edit:null,order:null,cur:null};
const ST=['Pendiente','Confirmado','Parcialmente enviado','Completado','Cancelado'],IST=['Pendiente','Confirmado','Sin stock','Modificado'];
async function adminView(){
  const v=$('#view');
  if(!S.user){v.innerHTML='<div class="wrap empty"><p>Inicia sesión para continuar.</p><button class="btn-k" onclick="login()">Ingresar con Google</button></div>';return}
  if(S.role!=='admin'){v.innerHTML='<div class="wrap empty"><p>Acceso restringido a administradores.</p></div>';return}
  v.innerHTML=`<div class="wrap adm"><nav class="tabs">${[['orders','Pedidos'],['products','Productos'],['cats','Categorías'],['reports','Informes']].map(([k,l])=>`<button class="${A.tab==k?'on':''}" onclick="A.tab='${k}';A.edit=A.order=A.cur=null;adminView()">${l}</button>`).join('')}</nav><div id="ap"><div class="spin"></div></div></div>`;
  try{await({orders:aOrders,products:aProducts,cats:aCats,reports:renderReports}[A.tab])($('#ap'))}catch(e){$('#ap').innerHTML='<p class="empty">Error: '+esc(e.code||e.message)+'</p>'}
}
const refresh=async()=>{await loadData();renderChrome();adminView()};
/* ---------- Pedidos ---------- */
async function aOrders(el){
  if(A.order)return orderDetail(el);
  const s=await db.collection('orders').orderBy('createdAt','desc').limit(200).get();
  el.innerHTML=s.empty?'<p class="empty">Aún no hay pedidos.</p>':s.docs.map(d=>{const o=d.data();return `<div class="row-i" style="cursor:pointer" onclick="A.order='${d.id}';adminView()"><div><b>#${d.id.slice(0,6).toUpperCase()}</b> ${esc(o.customer?.name)}<small>${o.createdAt?.toDate().toLocaleString('es-CO')||''}</small></div><div class="r"><span class="pill s-${o.status.split(' ')[0]}">${o.status}</span><b>${fmt(o.total)}</b></div></div>`}).join('');
}
const oCalc=o=>o.items.filter(i=>i.status!='Sin stock').reduce((a,i)=>a+i.price*i.qty,0);
async function orderDetail(el){
  if(!A.cur||A.cur.id!==A.order){const d=await db.collection('orders').doc(A.order).get();A.cur={id:d.id,...d.data()}}
  const o=A.cur;
  el.innerHTML=`<button class="lnk" onclick="A.order=A.cur=null;adminView()">← Pedidos</button><h2 class="sec">Pedido #${o.id.slice(0,6).toUpperCase()}</h2><p>${esc(o.customer?.name)} · ${esc(o.customer?.email)}</p>
  ${o.items.map((it,i)=>`<div class="row-i"><div class="g">${esc(it.name)}<small>Talla ${esc(it.size||'-')} · ${esc(it.color||'-')} · ${fmt(it.price)}</small></div><div class="r"><input type="number" min="1" value="${it.qty}" onchange="oi(${i},'qty',+this.value)"><select onchange="oi(${i},'status',this.value)">${IST.map(s=>`<option ${s==it.status?'selected':''}>${s}</option>`).join('')}</select><button class="x" onclick="oDel(${i})">✕</button></div></div>`).join('')}
  <div class="f mt-3"><label>Notas internas<textarea id="onotes" rows="3">${esc(o.notes)}</textarea></label>
  <label>Estado del pedido<select id="ost">${ST.map(s=>`<option ${s==o.status?'selected':''}>${s}</option>`).join('')}</select></label>
  <div>Total: <b id="otot">${fmt(oCalc(o))}</b></div>
  <div class="d-flex gap-2 flex-wrap"><button class="btn-k" onclick="oSave()">Guardar</button><button class="btn-o" onclick="oAll()">Confirmar todo</button><button class="btn-o" onclick="oReject()">Rechazar pedido</button></div></div>`;
}
function oi(i,k,v){const it=A.cur.items[i];it[k]=v;if(k=='qty'&&it.status=='Confirmado')it.status='Modificado';$('#otot').textContent=fmt(oCalc(A.cur))}
function oDel(i){A.cur.items.splice(i,1);orderDetail($('#ap'))}
async function oSave(st){
  const o=A.cur;o.status=st||$('#ost').value;o.notes=$('#onotes')?.value??o.notes;o.total=oCalc(o);
  await db.collection('orders').doc(o.id).update({items:o.items,notes:o.notes,status:o.status,total:o.total,updatedAt:TS()});
  toast('Pedido actualizado');A.order=A.cur=null;adminView();
}
const oAll=()=>{A.cur.items.forEach(i=>{if(i.status!='Sin stock')i.status='Confirmado'});oSave('Confirmado')};
const oReject=()=>oSave('Cancelado');
/* ---------- Categorías ---------- */
async function aCats(el){
  let s=await db.collection('categories').orderBy('order').get();
  if(s.empty){const b=db.batch();DEFAULT_CATS.forEach(c=>b.set(db.collection('categories').doc(c.id),{name:c.name,active:c.active,order:c.order}));await b.commit();s=await db.collection('categories').orderBy('order').get()}
  el.innerHTML=s.docs.map(d=>{const c=d.data();return `<div class="row-i"><b>${esc(c.name)}</b><div class="r"><input type="number" value="${c.order}" onchange="cUp('${d.id}',{order:+this.value})"><label><input type="checkbox" ${c.active?'checked':''} onchange="cUp('${d.id}',{active:this.checked})"> Activa</label><button class="x" onclick="cDel('${d.id}')">✕</button></div></div>`}).join('')+`<div class="d-flex gap-2 mt-3"><input id="cn" placeholder="Nueva categoría"><button class="btn-k" onclick="cAdd()">Agregar</button></div>`;
}
const cUp=async(id,d)=>{await db.collection('categories').doc(id).update(d);await loadData();renderChrome()};
const cDel=async id=>{if(confirm('¿Eliminar categoría?')){await db.collection('categories').doc(id).delete();refresh()}};
async function cAdd(){const n=$('#cn').value.trim();if(!n)return;await db.collection('categories').doc(n.toLowerCase().replace(/\W+/g,'-')).set({name:n,active:false,order:S.cats.length});refresh()}
/* ---------- Productos ---------- */
async function aProducts(el){
  if(A.edit!==null)return pForm(el);
  const s=await db.collection('products').orderBy('createdAt','desc').get();
  el.innerHTML=`<button class="btn-k mb-2" onclick="A.edit='new';adminView()">+ Nuevo producto</button>${s.docs.map(d=>{const p=d.data();return `<div class="row-i"><div class="th"><img src="${esc(p.images?.[0]||'')}" alt=""></div><div class="g"><b>${esc(p.name)}</b><small>${esc(p.category)} · ${fmt(p.price)} · stock ${p.stock??0}</small></div><div class="r"><label><input type="checkbox" ${p.active?'checked':''} onchange="pTog('${d.id}',this.checked)"> Activo</label><button class="lnk" onclick="A.edit='${d.id}';adminView()">Editar</button><button class="x" onclick="pDel('${d.id}')">✕</button></div></div>`}).join('')||'<p class="empty">Sin productos.</p>'}`;
}
const pTog=async(id,a)=>{await db.collection('products').doc(id).update({active:a});loadData()};
const pDel=async id=>{if(confirm('¿Eliminar producto?')){await db.collection('products').doc(id).delete();refresh()}};
const vStr=(a,c)=>(a||[]).map(v=>c?`${v.name}:${v.hex}:${v.stock}${v.active===false?':off':''}`:`${v.size}:${v.stock}${v.active===false?':off':''}`).join(', ');
const vParse=(t,c)=>t.split(',').map(x=>x.trim()).filter(Boolean).map(x=>{const a=x.split(':').map(y=>y.trim()),off=a[a.length-1]=='off';if(off)a.pop();return c?{name:a[0],hex:a[1]||'#000000',stock:+a[2]||0,active:!off}:{size:a[0],stock:+a[1]||0,active:!off}});
const ATTRS=['material','fit','cuello','manga','largo','cuidados','suela','tipo'];
async function pForm(el){
  let p={active:true};
  if(A.edit!=='new'){const d=await db.collection('products').doc(A.edit).get();p=d.data()}
  const at=p.attrs||{},f=(id,l,v='',t='text')=>`<label>${l}<input id="${id}" type="${t}" value="${esc(v)}"></label>`;
  el.innerHTML=`<button class="lnk" onclick="A.edit=null;adminView()">← Productos</button><div class="f mt-3">
  ${f('pn','Nombre',p.name)}<label>Descripción<textarea id="pd" rows="3">${esc(p.description)}</textarea></label>
  ${f('pp','Precio',p.price,'number')}${f('po','Precio anterior (tachado)',p.oldPrice,'number')}
  <label>Categoría<select id="pc">${S.cats.map(c=>`<option value="${c.id}" ${c.id==p.category?'selected':''}>${esc(c.name)}</option>`).join('')}</select></label>
  ${f('pt','Tags (separados por coma)',(p.tags||[]).join(', '))}
  <div id="vbox"></div>
  ${ATTRS.map(k=>f('a_'+k,k[0].toUpperCase()+k.slice(1),at[k])).join('')}
  <label>Imágenes (una URL por línea)<textarea id="pi" rows="4">${esc((p.images||[]).join('\n'))}</textarea></label>
  <label>Subir imágenes a Cloudinary<input type="file" accept="image/*" multiple onchange="pUp(this)"></label>
  <label><span><input type="checkbox" id="pa" ${p.active?'checked':''}> Activo</span></label><label><span><input type="checkbox" id="pf" ${p.featured?'checked':''}> Destacado</span></label>
  <button class="btn-k" onclick="pSave()">Guardar producto</button></div>`;vInit(p);
}
async function pUp(i){toast('Subiendo…');try{const u=await uploadImages(i.files);$('#pi').value=($('#pi').value.trim()+'\n'+u.join('\n')).trim();toast('Imágenes listas')}catch(e){toast(e.message)}}
async function pSave(){
  const {variants,sizes,colors,stock}=vCollect(),attrs={};ATTRS.forEach(k=>{const v=$('#a_'+k).value.trim();if(v)attrs[k]=v});
  const d={name:$('#pn').value.trim(),description:$('#pd').value.trim(),price:+$('#pp').value||0,oldPrice:+$('#po').value||0,category:$('#pc').value,tags:$('#pt').value.split(',').map(x=>x.trim()).filter(Boolean),sizes,colors,attrs,images:$('#pi').value.split('\n').map(x=>x.trim()).filter(u=>/^https:\/\/[^\s"'<>]+$/.test(u)),active:$('#pa').checked,featured:$('#pf').checked,variants,sizeSystem:V.sys,stock};
  if(!d.name||!d.price)return toast('Nombre y precio son obligatorios');
  if(!variants.length)return toast('Elige al menos una talla y agrega sus colores y cantidades');
  if(A.edit=='new')await db.collection('products').add({...d,sold:0,createdAt:TS()});else await db.collection('products').doc(A.edit).update(d);
  toast('Producto guardado');A.edit=null;refresh();
}

/* ===== Editor de tallas: tipo -> lista de tallas -> color y cantidad al lado (stock total automático) ===== */
let V={sys:'',sizes:{}};
function vInit(p){
  V={sys:p.sizeSystem||'',sizes:{}};
  (p.variants||[]).forEach(v=>{(V.sizes[v.size]??={colors:[]}).colors.push({name:v.color,qty:v.stock,on:v.active!==false})});
  if(!p.variants?.length)(p.sizes||[]).forEach(s=>{V.sizes[s.size]={colors:[{name:'Único',qty:s.stock,on:s.active!==false}]}});
  if(!SIZE_SYSTEMS[V.sys])V.sys=Object.keys(SIZE_SYSTEMS).find(k=>Object.keys(V.sizes).every(s=>SIZE_SYSTEMS[k].includes(s)))||Object.keys(SIZE_SYSTEMS)[0];
  vRender();
}
function vRender(){
  const keys=[...new Set([...SIZE_SYSTEMS[V.sys],...Object.keys(V.sizes)])];
  $('#vbox').innerHTML=`<label>1. Tipo de talla<select onchange="V.sys=this.value;vRender()">${Object.keys(SIZE_SYSTEMS).map(k=>`<option ${k==V.sys?'selected':''}>${k}</option>`).join('')}</select></label>
  <div class="small" style="color:var(--g3)">2. Marca cada talla que tienes. Al lado escribe de qué color es y cuántas unidades hay.</div>
  <div class="slist">${keys.map(s=>{const o=V.sizes[s];return `<div class="srow"><label class="stog"><input type="checkbox" ${o?'checked':''} onchange="vTog('${s}')"> Talla ${s}</label>${o?`<div class="sbody">${o.colors.map((c,i)=>`<div class="vr"><span class="sw-c" style="background:${COLORS[c.name]||'#888'};width:18px;height:18px"></span><select onchange="vSet('${s}',${i},'name',this.value);vRender()">${[...new Set([...Object.keys(COLORS),c.name])].map(n=>`<option ${n==c.name?'selected':''}>${esc(n)}</option>`).join('')}</select><input type="number" min="0" value="${c.qty}" oninput="vSet('${s}',${i},'qty',this.value)" aria-label="Cantidad"><small>unid.</small><label class="act"><input type="checkbox" ${c.on?'checked':''} onchange="vSet('${s}',${i},'on',this.checked)"> Activo</label><button type="button" class="x" onclick="vDelC('${s}',${i})">✕</button></div>`).join('')}<button type="button" class="lnk" onclick="vAddC('${s}')">+ Otro color</button></div>`:''}</div>`}).join('')}</div>
  <div class="vtotal">Stock total: <b id="vtot"></b> unidades</div>`;vTot();
}
const vTog=s=>{V.sizes[s]?delete V.sizes[s]:V.sizes[s]={colors:[{name:'Negro',qty:0,on:true}]};vRender()};
const vAddC=s=>{V.sizes[s].colors.push({name:'Blanco',qty:0,on:true});vRender()};
const vDelC=(s,i)=>{V.sizes[s].colors.splice(i,1);if(!V.sizes[s].colors.length)delete V.sizes[s];vRender()};
const vSet=(s,i,k,v)=>{V.sizes[s].colors[i][k]=k=='qty'?Math.max(0,parseInt(v)||0):v;vTot()};
const vTot=()=>{$('#vtot').textContent=vCollect().stock};
/* variants = fuente de verdad (talla+color+stock); sizes/colors se derivan para filtros y vitrina */
function vCollect(){
  const variants=[],sizes=[],colors=[];
  Object.entries(V.sizes).forEach(([s,o])=>o.colors.forEach(c=>variants.push({size:s,color:c.name,hex:COLORS[c.name]||'#888888',stock:c.qty,active:c.on})));
  variants.forEach(v=>{let a=sizes.find(x=>x.size==v.size);if(!a)sizes.push(a={size:v.size,stock:0,active:false});let b=colors.find(x=>x.name==v.color);if(!b)colors.push(b={name:v.color,hex:v.hex,stock:0,active:false});if(v.active){a.stock+=v.stock;b.stock+=v.stock;a.active=b.active=true}});
  return {variants,sizes,colors,stock:variants.reduce((t,v)=>t+(v.active?v.stock:0),0)};
}
