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
  el.innerHTML=`<button class="btn-k mb-2" onclick="A.edit='new';adminView()">+ Nuevo producto</button><input id="psq" class="w-100 mb-1" type="search" placeholder="Buscar producto por nombre (para saber si ya existe)…" oninput="pFilter(this.value)" aria-label="Buscar producto"><div id="psn" class="small mb-2" style="color:var(--g3)"></div>${s.docs.map(d=>{const p=d.data();return `<div class="row-i prow" data-n="${esc(p.name)}"><div class="th"><img src="${esc(cover(p))}" alt=""></div><div class="g"><b>${esc(p.name)}</b><small>${esc(catsOf(p).map(catName).join(', '))} · ${fmt(p.price)} · stock ${p.stock??0}</small></div><div class="r"><label><input type="checkbox" ${p.active?'checked':''} onchange="pTog('${d.id}',this.checked)"> Activo</label><button class="lnk" onclick="A.edit='${d.id}';adminView()">Editar</button><button class="x" onclick="pDel('${d.id}')">✕</button></div></div>`}).join('')||'<p class="empty">Sin productos.</p>'}`;
}
const pTog=async(id,a)=>{await db.collection('products').doc(id).update({active:a});loadData()};
const pDel=async id=>{if(confirm('¿Eliminar producto?')){await db.collection('products').doc(id).delete();refresh()}};
const vStr=(a,c)=>(a||[]).map(v=>c?`${v.name}:${v.hex}:${v.stock}${v.active===false?':off':''}`:`${v.size}:${v.stock}${v.active===false?':off':''}`).join(', ');
const vParse=(t,c)=>t.split(',').map(x=>x.trim()).filter(Boolean).map(x=>{const a=x.split(':').map(y=>y.trim()),off=a[a.length-1]=='off';if(off)a.pop();return c?{name:a[0],hex:a[1]||'#000000',stock:+a[2]||0,active:!off}:{size:a[0],stock:+a[1]||0,active:!off}});
const ATTRS=['material','fit','cuello','manga','largo','cuidados','suela','tipo'];
async function pForm(el){
  let p={active:true};
  if(A.edit!=='new'){const d=await db.collection('products').doc(A.edit).get();p=d.data()}
  try{A.all=(await db.collection('products').get()).docs.map(d=>({id:d.id,...d.data()}))}catch(e){A.all=[]}
  const at=p.attrs||{},f=(id,l,v='',t='text')=>`<label>${l}<input id="${id}" type="${t}" value="${esc(v)}"></label>`;
  el.innerHTML=`<button class="lnk" onclick="A.edit=null;adminView()">← Productos</button><div class="f mt-3">
  ${f('pn','Nombre',p.name)}<div id="dup"></div><label>Descripción<textarea id="pd" rows="3">${esc(p.description)}</textarea></label>
  ${f('pp','Precio',p.price,'number')}${f('po','Precio anterior (tachado)',p.oldPrice,'number')}
  <fieldset class="catbox"><legend>Categorías (marca todas las que apliquen)</legend>${S.cats.map(c=>`<label class="act"><input type="checkbox" name="pcat" value="${esc(c.id)}" ${catsOf(p).includes(c.id)?'checked':''}> ${esc(c.name)}${c.active?'':' (desactivada)'}</label>`).join('')}</fieldset>
  ${f('pt','Tags (separados por coma)',(p.tags||[]).join(', '))}
  <div id="vbox"></div><div id="cbox"></div>
  ${ATTRS.map(k=>f('a_'+k,k[0].toUpperCase()+k.slice(1),at[k])).join('')}
  <label>Imágenes generales, para todos los colores (una URL por línea)<textarea id="pi" rows="4">${esc((p.images||[]).join('\n'))}</textarea></label>
  <label>Subir imágenes a Cloudinary<input type="file" accept="image/*" multiple onchange="pUp(this)"></label>
  <label><span><input type="checkbox" id="pa" ${p.active?'checked':''}> Activo</span></label><label><span><input type="checkbox" id="pf" ${p.featured?'checked':''}> Destacado</span></label>
  <button class="btn-k" onclick="pSave()">Guardar producto</button></div>`;ciLoad(p);vInit(p);$('#pn').addEventListener('input',dupCheck);dupCheck();
}
async function pUp(i){toast('Subiendo…');try{const u=await uploadImages(i.files);$('#pi').value=($('#pi').value.trim()+'\n'+u.join('\n')).trim();toast('Imágenes listas')}catch(e){toast(e.message)}}
async function pSave(){
  const {variants,sizes,colors,stock}=vCollect(),attrs={};
  const categories=[...document.querySelectorAll('[name=pcat]:checked')].map(x=>x.value);if(!categories.length)return toast('Elige al menos una categoría');
  const noCol=V.picked.filter(s=>!V.rows.some(r=>r.size===s));if(noCol.length)return toast('La talla '+noCol[0]+' no tiene color ni cantidad: agrégalos o desmárcala');ATTRS.forEach(k=>{const v=$('#a_'+k).value.trim();if(v)attrs[k]=v});
  const d={name:$('#pn').value.trim(),description:$('#pd').value.trim(),price:+$('#pp').value||0,oldPrice:+$('#po').value||0,categories,category:categories[0],tags:$('#pt').value.split(',').map(x=>x.trim()).filter(Boolean),sizes,colors,attrs,images:$('#pi').value.split('\n').map(x=>x.trim()).filter(u=>/^https:\/\/[^\s"'<>]+$/.test(u)),active:$('#pa').checked,featured:$('#pf').checked,variants,sizeSystem:V.sys,stock,colorImages:ciCollect()};
  if(!d.name||!d.price)return toast('Nombre y precio son obligatorios');
  if(!variants.length)return toast('Elige al menos una talla y agrega sus colores y cantidades');
  if(A.edit=='new'){const same=dupFind(d.name).find(h=>h.same);if(same&&!confirm(`Ya existe «${same.p.name}» (mismo modelo). Si este producto es solo otro color, cancela y agrégalo a ese producto desde «Editar este».\n\n¿Crear de todos modos un producto nuevo?`))return}
  if(A.edit=='new')await db.collection('products').add({...d,sold:0,createdAt:TS()});else await db.collection('products').doc(A.edit).update(d);
  toast('Producto guardado');A.edit=null;refresh();
}

/* ===== Editor de tallas y colores: dos formas de cargar (por talla / por color), colores escritos libremente ===== */
let V={sys:'',mode:'size',rows:[],picked:[],cn:[],cg:{}};   // rows = [{size,color,qty,on}] es la fuente de verdad
const cleanC=s=>String(s||'').replace(/\//g,'-').replace(/[^\p{L}\p{N} \-+&]/gu,'').replace(/\s+/g,' ').trim().slice(0,30).replace(/^./,c=>c.toUpperCase());
const cleanS=s=>String(s||'').replace(/[^\p{L}\p{N}.\-]/gu,'').slice(0,10);
const sameC=(a,b)=>TXT.norm(a)===TXT.norm(b);
/* Color escrito -> muestra visual (reconoce palabras como blanco, rojo… y combina hasta 2) */
const LK=(()=>{const m={};Object.entries(COLORS).forEach(([k,v])=>{m[TXT.norm(k)]=v});
Object.entries({blanca:'#ffffff',negra:'#000000',roja:'#d62828',amarilla:'#f4d03f',rosada:'#f4a6c0',morada:'#7b4bb7',marron:'#6b4423',gris:'#808080',grises:'#808080',white:'#ffffff',black:'#000000',red:'#d62828',blue:'#1f4fd8',green:'#2e8b57',pink:'#f4a6c0',gray:'#808080',grey:'#808080',yellow:'#f4d03f',orange:'#f28c28',purple:'#7b4bb7',brown:'#6b4423',gold:'#d4af37',silver:'#c0c0c0',mint:'#98e8c1',lime:'#a4e32b',olive:'#6b7d2b',coral:'#ff7f6e',lemon:'#fff44f',wine:'#722f37',sky:'#87ceeb',violet:'#8f5bd6',lilac:'#c8a2c8',mustard:'#e1ad01',camel:'#c19a6b',ivory:'#fffff0',cafe:'#6b4423',vinotinto:'#722f37',neon:'#39ff14'}).forEach(([k,v])=>{if(!m[k])m[k]=v});return m})();
const LKW=new Set(Object.keys(LK).flatMap(k=>k.split(' ')));
const LKM={claro:.35,clara:.35,pastel:.35,oscuro:-.35,oscura:-.35,fuerte:-.15};
const LKX=new Set(['y','e','con','de','del','la','el','tipo','tono','color','colores','mas','con','en','a']);
const mixHex=(h,t)=>{const n=parseInt(h.slice(1),16),f=t<0?0:255,k=Math.abs(t);return'#'+[16,8,0].map(s=>Math.round(((n>>s&255)*(1-k)+f*k)).toString(16).padStart(2,'0')).join('')};
const lkWord=w=>LKW.has(w)||LKM[w]!=null||LKX.has(w)?w:[w.replace(/(es|s)$/,''),w.replace(/as$/,'o'),w.replace(/a$/,'o'),w.replace(/os$/,'o'),w.replace(/a$/,'e')].find(c=>c&&(LKW.has(c)||LKM[c]!=null))||w;
const colorHexes=n=>{const t=TXT.norm(n).split(' ').filter(Boolean).map(lkWord),f=[];
for(let i=0;i<t.length&&f.length<4;){let v=null,l=0;for(let k=Math.min(3,t.length-i);k>0;k--){const x=LK[t.slice(i,i+k).join(' ')];if(x){v=x;l=k;break}}
if(!v){const w=t[i];if(LKM[w]!=null&&f.length){f[f.length-1]=mixHex(f[f.length-1],LKM[w])}i++;continue}
i+=l;(Array.isArray(v)?v:[v]).forEach(h=>{if(f.length<4&&!f.includes(h))f.push(h)})}
return f.length?f:['#888888']};
const swatchBg=n=>swGrad(colorHexes(n));
const vKeys=()=>[...new Set([...SIZE_SYSTEMS[V.sys],...V.rows.map(r=>r.size)])];
const vSel=s=>V.picked.includes(s)||V.rows.some(r=>r.size===s);
const vColors=()=>{const o=[];[...V.cn,...V.rows.map(r=>r.color)].forEach(c=>{if(!o.some(x=>sameC(x,c)))o.push(c)});return o};
function vInit(p){
  V={sys:p.sizeSystem||'',mode:'size',rows:[],picked:[],cn:[],cg:{}};
  (p.colors||[]).forEach(c=>{if(c.gender)V.cg[cleanC(c.name)]=c.gender});
  V.rows=(p.variants||[]).map(v=>({size:cleanS(v.size),color:cleanC(v.color),qty:v.stock|0,on:v.active!==false}));
  if(!p.variants?.length)V.rows=(p.sizes||[]).map(s=>({size:cleanS(s.size),color:'Único',qty:s.stock|0,on:s.active!==false}));
  if(!SIZE_SYSTEMS[V.sys])V.sys=Object.keys(SIZE_SYSTEMS).find(k=>V.rows.every(r=>SIZE_SYSTEMS[k].includes(r.size)))||Object.keys(SIZE_SYSTEMS)[0];
  vRender();
}
const vSys=v=>{V.sys=v;vRender()};
function vRender(){
  const bs=V.mode==='size';
  $('#vbox').innerHTML=`<label>1. Tipo de talla<select onchange="vSys(this.value)">${Object.keys(SIZE_SYSTEMS).map(k=>`<option ${k==V.sys?'selected':''}>${k}</option>`).join('')}</select></label>
  <div class="seg"><button type="button" class="${bs?'on':''}" onclick="V.mode='size';vRender()">Cargar por talla</button><button type="button" class="${bs?'':'on'}" onclick="V.mode='color';vRender()">Cargar por color</button></div>
  ${bs?vBySize():vByColor()}
  <div class="vtotal">Stock total: <b id="vtot"></b> unidades</div>`;vTot();ciRender();
}
/* Forma 1: talla -> escribir color -> cantidad (los colores nuevos aparecen al lado) */
function vBySize(){
  const ks=vKeys(),all=ks.length>0&&ks.every(vSel);
  return `<div class="small" style="color:var(--g3)">2. Marca las tallas. Al lado de cada una escribe el color, pulsa «Agregar color» y pon la cantidad.</div>
  <label class="act"><input type="checkbox" ${all?'checked':''} onchange="vAll(this.checked)"> <b>Todas las tallas disponibles</b></label>
  <div class="addall"><span>Mismo color para todas las tallas marcadas:</span><input id="allc" placeholder="Ej: Blanco con rojo" maxlength="30"><input id="allq" type="number" min="0" placeholder="Cant."><button type="button" class="btn-o" onclick="vAddAll()">Agregar a todas</button></div>
  <div class="slist">${ks.map(s=>{const sel=vSel(s);return `<div class="srow"><label class="stog"><input type="checkbox" ${sel?'checked':''} onchange="vTog('${s}')"> Talla ${s}</label>${sel?`<div class="chiprow">${V.rows.map((r,i)=>r.size!==s?'':`<div class="ce"><span class="sw-c" style="background:${swatchBg(r.color)}"></span><b>${esc(r.color)}</b><input type="number" min="0" value="${r.qty}" oninput="vSet(${i},'qty',this.value)" aria-label="Cantidad"><label class="act"><input type="checkbox" ${r.on?'checked':''} onchange="vSet(${i},'on',this.checked)"> Activo</label><button type="button" class="x" onclick="vDel(${i})" aria-label="Quitar">✕</button></div>`).join('')}<span class="addc"><input id="nc_${s}" placeholder="Escribe un color" maxlength="30" onkeydown="if(event.key==='Enter'){event.preventDefault();vAdd('${s}')}"><button type="button" class="btn-o" onclick="vAdd('${s}')">Agregar color</button></span></div>`:''}</div>`}).join('')}</div>`;
}
/* Forma 2: escribir color -> elegir qué tallas hay y cuántas */
function vByColor(){
  const cs=vColors(),ks=vKeys();
  return `<div class="small" style="color:var(--g3)">2. Escribe un color y agrégalo. Luego elige para ese color las tallas que hay y sus cantidades.</div>
  <div class="addc"><input id="ncol" placeholder="Ej: Blanco con negro" maxlength="30" onkeydown="if(event.key==='Enter'){event.preventDefault();vAddCol()}"><button type="button" class="btn-o" onclick="vAddCol()">Agregar color</button></div>
  ${cs.map((c,ci)=>{const mine=V.rows.map((r,i)=>[r,i]).filter(([r])=>sameC(r.color,c)),allOn=ks.length>0&&ks.every(s=>mine.some(([r])=>r.size===s));
    return `<div class="vcard"><div class="vh"><b><span class="sw-c" style="background:${swatchBg(c)}"></span> ${esc(c)}</b><select class="gsel" onchange="vGM(${ci},this.value)" aria-label="Para quién es este color">${genOpts(V.cg[c])}</select><button type="button" class="x" onclick="vDelCol(${ci})">Quitar color ✕</button></div>
    <div><label class="act" style="display:inline-flex"><input type="checkbox" ${allOn?'checked':''} onchange="vAllCol(${ci},this.checked)"> <b>Todas las tallas</b></label> <span class="inq">· Cantidad para todas: <input type="number" min="0" id="q_${ci}" placeholder="0" onchange="vQtyAll(${ci},this.value)"></span></div>
    <div class="chiprow">${ks.map(s=>{const m=mine.find(([r])=>r.size===s);return m?`<div class="ce"><label class="act"><input type="checkbox" checked onchange="vTogB(${ci},'${s}')"> <b>${s}</b></label><input type="number" min="0" value="${m[0].qty}" oninput="vSet(${m[1]},'qty',this.value)" aria-label="Cantidad"><label class="act"><input type="checkbox" ${m[0].on?'checked':''} onchange="vSet(${m[1]},'on',this.checked)"> Activo</label></div>`:`<div class="ce off"><label class="act"><input type="checkbox" onchange="vTogB(${ci},'${s}')"> ${s}</label></div>`}).join('')}</div></div>`}).join('')}`;
}
function vPush(size,color,qty){color=cleanC(color);if(!color)return false;if(V.rows.some(r=>r.size===size&&sameC(r.color,color)))return false;V.rows.push({size,color,qty:Math.max(0,parseInt(qty)||0),on:true});return true}
function vTog(s){if(vSel(s)){V.rows=V.rows.filter(r=>r.size!==s);V.picked=V.picked.filter(x=>x!==s)}else V.picked.push(s);vRender()}
function vAll(on){if(!on&&V.rows.length&&!confirm('¿Quitar todas las tallas con sus colores y cantidades?'))return vRender();if(on)V.picked=vKeys().slice();else{V.picked=[];V.rows=[]}vRender()}
function vAdd(s){const c=cleanC($('#nc_'+s).value);if(!c)return toast('Escribe el color');if(!vPush(s,c,0))toast('Esa talla ya tiene ese color');vRender();setTimeout(()=>$('#nc_'+s)?.focus(),0)}
function vAddAll(){const c=cleanC($('#allc').value),q=$('#allq').value,sel=vKeys().filter(vSel);if(!c)return toast('Escribe el color');if(!sel.length)return toast('Marca primero las tallas');sel.forEach(s=>vPush(s,c,q));vRender()}
const vSet=(i,k,v)=>{V.rows[i][k]=k==='qty'?Math.max(0,parseInt(v)||0):v;vTot()};
const vDel=i=>{V.rows.splice(i,1);vRender()};
function vAddCol(){const c=cleanC($('#ncol').value);if(!c)return toast('Escribe el color');if(vColors().some(x=>sameC(x,c)))return toast('Ese color ya está agregado');V.cn.push(c);vRender();setTimeout(()=>$('#ncol')?.focus(),0)}
function vTogB(ci,s){const c=vColors()[ci],i=V.rows.findIndex(r=>r.size===s&&sameC(r.color,c));if(i>=0)V.rows.splice(i,1);else vPush(s,c,0);vRender()}
function vAllCol(ci,on){const c=vColors()[ci],q=$('#q_'+ci)?.value;if(!V.cn.some(x=>sameC(x,c)))V.cn.push(c);if(on)vKeys().forEach(s=>vPush(s,c,q));else V.rows=V.rows.filter(r=>!sameC(r.color,c));vRender()}
const vQtyAll=(ci,v)=>{const c=vColors()[ci];V.rows.forEach(r=>{if(sameC(r.color,c))r.qty=Math.max(0,parseInt(v)||0)});vRender()};
function vDelCol(ci){const c=vColors()[ci];V.rows=V.rows.filter(r=>!sameC(r.color,c));V.cn=V.cn.filter(x=>!sameC(x,c));vRender()}
const vTot=()=>{$('#vtot').textContent=vCollect().stock};
/* variants = fuente de verdad (talla+color+stock); sizes/colors se derivan para filtros y vitrina. Stock total automático */
function vCollect(){
  const order=vKeys(),variants=V.rows.filter(r=>r.size&&r.color).map(r=>{const h=colorHexes(r.color);return{size:r.size,color:r.color,hex:h[0],hex2:h[1]||'',hex3:h[2]||'',hex4:h[3]||'',stock:r.qty,active:r.on}}),sizes=[],colors=[];
  variants.forEach(v=>{let a=sizes.find(x=>x.size===v.size);if(!a)sizes.push(a={size:v.size,stock:0,active:false});let b=colors.find(x=>x.name===v.color);if(!b)colors.push(b={name:v.color,hex:v.hex,hex2:v.hex2,hex3:v.hex3,hex4:v.hex4,gender:V.cg[v.color]||'',stock:0,active:false});if(v.active){a.stock+=v.stock;b.stock+=v.stock;a.active=b.active=true}});
  sizes.sort((a,b)=>order.indexOf(a.size)-order.indexOf(b.size));
  return {variants,sizes,colors,stock:variants.reduce((t,v)=>t+(v.active?v.stock:0),0)};
}

/* ===== v3: buscador de duplicados ===== */
/* Productos existentes (activos o no) con nombre muy parecido. El color no cuenta: mismo modelo = mismo producto */
const dupFind=name=>(A.all||[]).filter(p=>p.id!==A.edit).map(p=>({p,...TXT.dup(name,p.name)})).filter(h=>h.score>=.7).sort((a,b)=>b.score-a.score).slice(0,5);
function dupCheck(){
  const el=$('#dup');if(!el)return;const n=$('#pn').value;
  if(TXT.norm(n).length<3){el.innerHTML='';return}
  const h=dupFind(n);
  el.innerHTML=h.length?`<div class="dupbox"><b>⚠ Ya existe algo parecido</b><small>Si es el mismo modelo en otro color, no crees uno nuevo: abre el existente y agrega el color con sus imágenes.</small>${h.map(x=>`<div class="row-i"><div class="th"><img src="${esc(cover(x.p))}" alt=""></div><div class="g">${esc(x.p.name)}<small>${x.same?(x.color?'Mismo modelo (distinto color)':'Mismo nombre'):x.score>=.8?'Muy similar':'Similar'}${x.p.active?'':' · inactivo'}</small></div><button type="button" class="lnk" onclick="dupOpen('${esc(x.p.id)}')">Editar este</button></div>`).join('')}</div>`:'<div class="dupok">✓ No hay productos con nombre parecido</div>';
}
function dupOpen(id){if(confirm('Se cerrará este formulario (los cambios sin guardar se perderán) y se abrirá el producto existente.'))  {A.edit=id;adminView()}}
/* Filtro de la lista de productos con "Quizá quisiste decir…" */
function pFilter(q){
  const rows=[...document.querySelectorAll('.prow')],n=$('#psn');
  if(!TXT.norm(q)){rows.forEach(r=>r.style.display='');n.textContent='';return}
  const r=TXT.rank(q,rows,x=>x.dataset.n),keep=new Set(r.hits.map(h=>h.it));
  rows.forEach(x=>x.style.display=keep.has(x)?'':'none');
  n.innerHTML=r.mode=='fuzzy'?`Quizá quisiste decir: <b>${esc(r.hits[0].it.dataset.n)}</b>`:r.mode=='none'?'✓ No existe ningún producto con ese nombre.':'';
}
/* ===== v3: imágenes independientes por color ===== */
let CIMG={};
const ciHttps=u=>/^https:\/\/[^\s"'<>]+$/.test(u);
const ciNames=()=>[...new Set(V.rows.map(r=>r.color))];
const ciLoad=p=>{CIMG={};(p.colorImages||[]).forEach(g=>{CIMG[g.color]=[...(g.images||[])]})};
const ciCollect=()=>ciNames().map(n=>({color:n,images:(CIMG[n]||[]).map(u=>u.trim()).filter(ciHttps).slice(0,10)})).filter(g=>g.images.length);
const ciThumbs=i=>(CIMG[ciNames()[i]]||[]).filter(ciHttps).map((u,k)=>`<span class="cti"><img src="${esc(u)}" alt=""><button type="button" class="x" onclick="ciDel(${i},${k})" aria-label="Quitar imagen">✕</button></span>`).join('');
function ciRender(){
  const el=$('#cbox');if(!el)return;const ns=ciNames();
  el.innerHTML=`<div class="small" style="color:var(--g3)">3. Para quién es cada color e imágenes (opcional). Al elegir un color en la tienda se mostrarán sus fotos, y al deslizar a una foto se selecciona su color.</div>`+(ns.length?ns.map((n,i)=>`<div class="cimg"><div class="chd"><span class="sw-c" style="background:${swatchBg(n)};width:18px;height:18px"></span><b>${esc(n)}</b><select class="gsel" onchange="vGI(${i},this.value)" aria-label="Para quién es este color">${genOpts(V.cg[n])}</select></div><textarea rows="2" placeholder="Una URL https por línea" oninput="ciSet(${i},this.value)" onchange="$('#cth${i}').innerHTML=ciThumbs(${i})">${esc((CIMG[n]||[]).join('\n'))}</textarea><div class="cth" id="cth${i}">${ciThumbs(i)}</div><label class="cup">Subir imágenes de este color<input type="file" accept="image/*" multiple onchange="ciUpload(${i},this)"></label></div>`).join(''):'<p class="small">Agrega tallas y colores arriba para poder asignarles imágenes.</p>');
}
const ciSet=(i,t)=>{CIMG[ciNames()[i]]=t.split('\n').map(x=>x.trim()).filter(Boolean)};
const ciDel=(i,k)=>{const n=ciNames()[i];CIMG[n].splice(k,1);ciRender()};
async function ciUpload(i,inp){toast('Subiendo…');try{const u=await uploadImages(inp.files),n=ciNames()[i];CIMG[n]=[...(CIMG[n]||[]),...u];ciRender();toast('Imágenes listas')}catch(e){toast(e.message)}}

/* ===== v6: género por color (Según el producto / Hombre / Mujer / Mixto) ===== */
const genOpts=v=>[['','Según el producto'],['hombre','Hombre'],['mujer','Mujer'],['mixto','Mixto']].map(([k,l])=>`<option value="${k}" ${(v||'')===k?'selected':''}>${l}</option>`).join('');
const setCG=(n,g)=>{if(g)V.cg[n]=g;else delete V.cg[n];vRender()};
const vGM=(ci,g)=>setCG(vColors()[ci],g),vGI=(i,g)=>setCG(ciNames()[i],g);
