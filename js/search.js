/* Buscador inteligente: similitud de texto (Damerau-Levenshtein) + "Quizá quisiste decir…" + detector de duplicados del admin */
const TXT=(()=>{
  /* minúsculas, sin tildes ni signos: "Pantalón  Jean!" -> "pantalon jean" */
  const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
  /* Distancia de edición con transposiciones (camsia -> camisa = 1) */
  function dist(a,b){
    const m=a.length,n=b.length;if(!m)return n;if(!n)return m;
    let p2=null,p1=Array.from({length:n+1},(_,j)=>j);
    for(let i=1;i<=m;i++){
      const c=[i];
      for(let j=1;j<=n;j++){
        let v=Math.min(p1[j]+1,c[j-1]+1,p1[j-1]+(a[i-1]===b[j-1]?0:1));
        if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])v=Math.min(v,p2[j-2]+1);
        c[j]=v;
      }
      p2=p1;p1=c;
    }
    return p1[n];
  }
  const sim=(a,b)=>{const L=Math.max(a.length,b.length);return L?1-dist(a,b)/L:1};
  /* similitud de una palabra escrita (q) contra una palabra del nombre (t); también sirve mientras se escribe */
  function tok(q,t){
    if(t.startsWith(q))return 1;
    if(q.length>=3&&t.includes(q))return .95;
    if(q.length<3)return 0;
    let s=sim(q,t);
    if(q.length<t.length)s=Math.max(s,sim(q,t.slice(0,q.length))*.95);
    return s;
  }
  const FUZZY=.65,FUZZY_MIN=.55;
  /* ¿cuánto se parece la búsqueda al nombre? exact = todas las palabras coinciden tal cual (o por prefijo) */
  function match(nq,name){
    const nn=norm(name);if(!nq||!nn)return{exact:false,score:0,pos:0};
    const at=nn.indexOf(nq);if(at>=0)return{exact:true,score:1,pos:at};
    const qt=nq.split(' '),nt=nn.split(' ');let tot=0,min=1;
    for(const q of qt){let b=0;for(const t of nt)b=Math.max(b,tok(q,t));tot+=b;min=Math.min(min,b)}
    const avg=tot/qt.length;
    if(min>=.95)return{exact:true,score:avg,pos:1e3};
    const full=sim(nq,nn)*.95;
    return{exact:false,score:min>=FUZZY_MIN?Math.max(avg,full):full,pos:1e3};
  }
  /* Ordena items por nombre. mode: exact | fuzzy (sugerencias) | none | empty */
  function rank(q,items,getName){
    const nq=norm(q);if(!nq)return{mode:'empty',hits:[]};
    const ex=[],fz=[];
    items.forEach(it=>{const nm=getName(it),m=match(nq,nm);if(m.exact)ex.push({it,score:m.score,pos:m.pos,len:nm.length});else if(m.score>=FUZZY)fz.push({it,score:m.score})});
    if(ex.length)return{mode:'exact',hits:ex.sort((a,b)=>a.pos-b.pos||a.len-b.len)};
    if(fz.length){fz.sort((a,b)=>b.score-a.score);const top=fz[0].score;return{mode:'fuzzy',hits:fz.filter(h=>h.score>=top-.2).slice(0,6)}}
    return{mode:'none',hits:[]};
  }
  /* ---- Duplicados (admin): el color no cuenta, "Camiseta Negra" y "Camiseta Blanca" son el MISMO modelo ---- */
  const COLOR_WORDS=new Set('negro negra negros negras blanco blanca blancos blancas gris grises beige crema cafe marron azul azules marino rojo roja rojos rojas rosado rosada rosa verde verdes amarillo amarilla naranja morado morada morados moradas lila violeta plateado plateada dorado dorada multicolor vinotinto vino celeste turquesa fucsia mostaza caqui khaki coral oliva menta nude color colores unico'.split(' '));
  const model=s=>{const n=norm(s),k=n.split(' ').filter(w=>!COLOR_WORDS.has(w)).join(' ');return k||n};
  function dup(a,b){
    const ma=model(a),mb=model(b);if(!ma||!mb)return{score:0,same:false,color:false};
    const same=ma===mb;
    let s=same?1:Math.max(sim(ma,mb),sim(ma.split(' ').sort().join(' '),mb.split(' ').sort().join(' ')));
    if(!same&&(` ${ma} `.includes(` ${mb} `)||` ${mb} `.includes(` ${ma} `)))s=Math.max(s,.8);
    return{score:s,same,color:same&&norm(a)!==norm(b)};
  }
  return{norm,dist,sim,match,rank,dup,model};
})();

/* ===== Lupa del header: se expande, busca mientras escribes ===== */
let _sT;
const searchIsOpen=()=>$('.top').classList.contains('sopen');
function searchOpen(){
  $('.top').classList.add('sopen');$('#sBtn').setAttribute('aria-expanded','true');
  const q=$('#sq');q.focus();searchRun();
}
function searchClose(){
  const t=$('.top');if(!t||!t.classList.contains('sopen'))return;
  t.classList.remove('sopen');$('#sBtn').setAttribute('aria-expanded','false');
  $('#sq').value='';$('#sres').classList.remove('on');$('#sres').innerHTML='';$('#sq').blur();
}
const searchToggle=()=>searchIsOpen()?searchClose():searchOpen();
const searchInput=()=>{clearTimeout(_sT);_sT=setTimeout(searchRun,90)};
function searchSet(t){const q=$('#sq');q.value=t;q.focus();searchRun()}
function searchRun(){
  const q=$('#sq').value,p=$('#sres'),n=TXT.norm(q);
  if(!n){p.classList.remove('on');p.innerHTML='';return}
  p.classList.add('on');
  if(n.length<2){p.innerHTML='<div class="sr-msg">Escribe al menos 2 letras…</div>';return}
  const r=TXT.rank(q,visible(),x=>x.name);
  const row=h=>{const x=h.it;return `<a class="sr-item" href="#/p/${esc(x.id)}" onclick="searchClose()"><img src="${esc(cover(x))}" alt=""><span class="sr-t"><span class="sr-n">${esc(x.name)}</span><b>${fmt(x.price)}</b></span></a>`};
  if(r.mode=='none'){p.innerHTML=`<div class="sr-msg">No encontramos productos para «${esc(q.trim())}».</div>`;return}
  const msg=r.mode=='fuzzy'?`<div class="sr-msg">Quizá quisiste decir: <button type="button" class="sr-sug" data-q="${esc(r.hits[0].it.name)}" onclick="searchSet(this.dataset.q)">${esc(r.hits[0].it.name)}</button></div>`:'';
  p.innerHTML=msg+r.hits.slice(0,30).map(row).join('');
}
$('#sq').addEventListener('input',searchInput);
$('#sq').addEventListener('keydown',e=>{if(e.key==='Enter'){const a=$('#sres .sr-item');if(a){e.preventDefault();a.click()}}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&searchIsOpen()){searchClose();$('#sBtn').focus()}});
/* e.target.isConnected: si el clic re-pintó el panel (p. ej. la sugerencia), el nodo ya no está y no cuenta como "clic fuera" */
document.addEventListener('click',e=>{if(searchIsOpen()&&e.target.isConnected&&!e.target.closest('.top'))searchClose()});
addEventListener('hashchange',searchClose);
