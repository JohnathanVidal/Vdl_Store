/* Informes: KPIs, gráfico (Chart.js), rankings, bajo stock, CSV */
const R={from:null,to:null,g:'day',chart:null,all:[]};
const ld=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
function rq(k){const t=new Date(),f=new Date();t.setHours(23,59,59,999);f.setHours(0,0,0,0);
  if(k=='mes')f.setDate(1);else f.setDate(f.getDate()-k);R.from=f;R.to=t;adminView()}
function rc(){R.from=new Date($('#rf').value+'T00:00:00');R.to=new Date($('#rt').value+'T23:59:59');R.g=$('#rg').value;adminView()}
async function renderReports(el){
  if(!R.from)rq(29);
  const [s,ls]=await Promise.all([db.collection('orders').where('createdAt','>=',R.from).where('createdAt','<=',R.to).orderBy('createdAt').get(),db.collection('products').where('stock','<=',5).get()]);
  const all=R.all=s.docs.map(d=>({id:d.id,...d.data()})),sold=all.filter(o=>['Confirmado','Parcialmente enviado','Completado'].includes(o.status)),pend=all.filter(o=>o.status=='Pendiente');
  const rev=sold.reduce((a,o)=>a+o.total,0),pv=pend.reduce((a,o)=>a+o.total,0),P={},C={},T={};
  sold.forEach(o=>{const d=o.createdAt.toDate(),k=R.g=='month'?ld(d).slice(0,7):R.g=='week'?(d.setDate(d.getDate()-(d.getDay()+6)%7),ld(d)):ld(d);T[k]=(T[k]||0)+o.total;
    o.items.forEach(i=>{if(i.status=='Sin stock')return;const r=i.qty*i.price,c=i.category||'—';P[i.name]=P[i.name]||{q:0,r:0};C[c]=C[c]||{q:0,r:0};P[i.name].q+=i.qty;P[i.name].r+=r;C[c].q+=i.qty;C[c].r+=r})});
  const top=o=>Object.entries(o).sort((a,b)=>b[1].r-a[1].r).slice(0,10).map(([n,v])=>`<tr><td>${esc(n)}</td><td>${v.q}</td><td>${fmt(v.r)}</td></tr>`).join('')||'<tr><td colspan=3>Sin datos</td></tr>';
  const keys=Object.keys(T).sort();
  el.innerHTML=`<div class="d-flex gap-2 flex-wrap align-items-center"><button class="btn-o" onclick="rq(0)">Hoy</button><button class="btn-o" onclick="rq(6)">7 días</button><button class="btn-o" onclick="rq(29)">30 días</button><button class="btn-o" onclick="rq('mes')">Este mes</button>
  <input type="date" id="rf" value="${ld(R.from)}" onchange="rc()"><input type="date" id="rt" value="${ld(R.to)}" onchange="rc()"><select id="rg" onchange="rc()">${[['day','Por día'],['week','Por semana'],['month','Por mes']].map(([v,l])=>`<option value="${v}" ${R.g==v?'selected':''}>${l}</option>`).join('')}</select><button class="lnk" onclick="csvOut()">Exportar CSV</button></div>
  <div class="kpis"><div class="kpi"><small>Ventas</small><b>${fmt(rev)}</b></div><div class="kpi"><small>Pedidos (confirmados+)</small><b>${sold.length}</b></div><div class="kpi"><small>Ticket promedio</small><b>${fmt(sold.length?rev/sold.length:0)}</b></div><div class="kpi"><small>Pendientes (${pend.length})</small><b>${fmt(pv)}</b></div></div>
  <canvas id="rch" height="120"></canvas>
  <h2 class="sec">Productos más vendidos</h2><table><tr><th>Producto</th><th>Cant.</th><th>Ingresos</th></tr>${top(P)}</table>
  <h2 class="sec">Categorías más vendidas</h2><table><tr><th>Categoría</th><th>Cant.</th><th>Ingresos</th></tr>${top(C)}</table>
  <h2 class="sec">Bajo stock (≤5)</h2><table>${ls.docs.map(d=>`<tr><td>${esc(d.data().name)}</td><td>${d.data().stock}</td></tr>`).join('')||'<tr><td>Todo en orden</td></tr>'}</table>`;
  const cs=getComputedStyle(document.body);Chart.defaults.color=cs.color;Chart.defaults.borderColor=cs.getPropertyValue('--g2');R.chart?.destroy();R.chart=new Chart($('#rch'),{type:'bar',data:{labels:keys,datasets:[{label:'Ventas',data:keys.map(k=>T[k]),backgroundColor:getComputedStyle(document.body).color}]},options:{plugins:{legend:{display:false}}}});
}
function csvOut(){
  const rows=[['id','fecha','cliente','email','estado','total'],...R.all.map(o=>[o.id,o.createdAt.toDate().toISOString(),o.customer?.name,o.customer?.email,o.status,o.total])];
  const b=new Blob(['\ufeff'+rows.map(r=>r.map(c=>'"'+String(c??'').replace(/"/g,'""')+'"').join(',')).join('\n')],{type:'text/csv'});
  const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='pedidos.csv';a.click();
}
