/* Tema claro/oscuro + modo navideño (nieve canvas ligera + decoraciones SVG) */
(()=>{const r=document.documentElement,K='vdlTheme';let t;try{t=localStorage.getItem(K)}catch(e){}
t=(t==='dark'||t==='light')?t:(matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light');
const I=p=>'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+p+'</svg>';
const sun=I('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'),moon=I('<path d="M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z"/>');
window.setTheme=x=>{r.setAttribute('data-bs-theme',x);try{localStorage.setItem(K,x)}catch(e){}document.dispatchEvent(new Event('themechange'));const b=document.getElementById('themeBtn');if(b)b.innerHTML=x==='dark'?moon:sun};
window.toggleTheme=()=>setTheme(r.getAttribute('data-bs-theme')==='dark'?'light':'dark');
r.setAttribute('data-bs-theme',t);document.addEventListener('DOMContentLoaded',()=>setTheme(t));})();

(()=>{const r=document.documentElement,K='vdlXmas',RM=matchMedia('(prefers-reduced-motion:reduce)');let on;try{on=localStorage.getItem(K)==='1'}catch(e){}
const V=(w,h,p)=>`<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg">${p}</svg>`;
const bauble=a=>`<svg width="22" height="22" viewBox="0 0 24 24" fill="${a?'#d62828':'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v3"/><rect x="9" y="5" width="6" height="3" rx="1" fill="${a?'#e6b422':'none'}"/><circle cx="12" cy="15" r="7"/><path d="M7.5 14.5c1-2 2.500-3 4.500-3" stroke-width="1.400"/></svg>`;
const SYM={sm:'<circle cx="32" cy="47" r="14" fill="#fff" stroke="#b8c7d6" stroke-width="2"/><circle cx="32" cy="23" r="10" fill="#fff" stroke="#b8c7d6" stroke-width="2"/><rect x="23" y="9" width="18" height="4" rx="1" fill="#222"/><rect x="26" y="1" width="12" height="9" fill="#222"/><path d="M32 23l9 2-9 2z" fill="#f28c28"/><circle cx="28" cy="20" r="1.600" fill="#222"/><circle cx="36" cy="20" r="1.600" fill="#222"/><rect x="22" y="30" width="20" height="4" rx="2" fill="#d62828"/><circle cx="32" cy="42" r="1.500" fill="#222"/><circle cx="32" cy="49" r="1.500" fill="#222"/>',
gf:'<rect x="8" y="26" width="48" height="32" rx="3" fill="#d62828"/><rect x="5" y="20" width="54" height="10" rx="3" fill="#b01e1e"/><rect x="28" y="20" width="8" height="38" fill="#e6b422"/><path d="M32 20c-12-14-20-2-8 0zM32 20c12-14 20-2 8 0z" fill="none" stroke="#e6b422" stroke-width="3"/>',
gg:'<rect x="8" y="26" width="48" height="32" rx="3" fill="#146b3a"/><rect x="5" y="20" width="54" height="10" rx="3" fill="#0f5230"/><rect x="28" y="20" width="8" height="38" fill="#fff"/><path d="M32 20c-12-14-20-2-8 0zM32 20c12-14 20-2 8 0z" fill="none" stroke="#fff" stroke-width="3"/>',
cn:'<path d="M40 60V26A10 10 0 0 0 20 26" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round"/><path d="M40 60V26A10 10 0 0 0 20 26" fill="none" stroke="#d62828" stroke-width="8" stroke-dasharray="6 6" stroke-linecap="butt"/>',
st:'<path d="M32 4l8.500 17.500 19 2.700-13.800 13.400 3.300 19L32 47.500 15 56.600l3.300-19L4.500 24.200l19-2.700z" fill="#e6b422" stroke="#c99a10" stroke-width="2" stroke-linejoin="round"/>',
bl:'<path d="M32 6c-12 0-16 10-16 22 0 10-6 14-8 18h48c-2-4-8-8-8-18 0-12-4-22-16-22z" fill="#e6b422" stroke="#c99a10" stroke-width="2"/><circle cx="32" cy="52" r="5" fill="#a87c00"/><circle cx="32" cy="5" r="3" fill="#146b3a"/><path d="M14 56c6 4 30 4 36 0" fill="none" stroke="#d62828" stroke-width="4" stroke-linecap="round"/>',
tr:'<path d="M32 4L14 28h8L8 46h14L6 62h52L42 46h14L42 28h8z" fill="#146b3a"/><rect x="28" y="60" width="8" height="4" fill="#6b4423"/><circle cx="26" cy="36" r="2.500" fill="#d62828"/><circle cx="38" cy="50" r="2.500" fill="#e6b422"/><circle cx="30" cy="22" r="2" fill="#fff"/><path d="M32 0l2 4h4l-3 3 1 4-4-2-4 2 1-4-3-3h4z" fill="#e6b422"/>',
bb:'<rect x="26" y="4" width="12" height="9" rx="2" fill="#e6b422"/><circle cx="32" cy="38" r="22" fill="#d62828"/><path d="M18 34c2-8 8-12 14-12" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".6"/><path d="M14 44c10 6 26 6 36 0" fill="none" stroke="#e6b422" stroke-width="3" stroke-dasharray="2 5" stroke-linecap="round"/>',
sl:'<path d="M10 14h60l-6 22H22z" fill="#d62828"/><path d="M4 40h64c8 0 12-8 8-14" fill="none" stroke="#e6b422" stroke-width="4" stroke-linecap="round"/><path d="M26 36v6M54 36v6" stroke="#e6b422" stroke-width="3"/><rect x="26" y="2" width="16" height="12" rx="2" fill="#146b3a"/><rect x="32" y="2" width="4" height="12" fill="#fff"/><circle cx="56" cy="8" r="6" fill="#fff"/>'};
const SPR=Object.entries(SYM).map(([k,v])=>`<symbol id="x-${k}" viewBox="${k=='sl'?'0 0 80 48':'0 0 64 64'}">${v}</symbol>`).join('');
const PL=[['sm',3,62,54,'a'],['gf',2,80,44,'b'],['cn',8,28,34,'c'],['st',4,14,28,'d'],['bl',93,22,34,'e'],['tr',92,58,56,'a'],['gg',95,82,40,'b'],['bb',90,8,30,'c'],['cn',50,90,32,'d','xd'],['st',72,76,26,'e','xd'],['bl',22,86,30,'a','xd'],['sm',84,40,46,'b','xd']];
let cv,cx,W,H,fl=[],raf=0,col,ro;
const tone=()=>{col=r.getAttribute('data-bs-theme')==='dark'?'rgba(255,255,255,.9)':'rgba(110,150,205,.8)'};
const mk=a=>{const q=1+Math.random()*2.300;return{x:Math.random()*W,y:a?Math.random()*H:-5,r:q,v:.35+q*.22,s:Math.random()*6.280,d:.3+Math.random()*.5}};
const size=()=>{W=cv.width=innerWidth;H=cv.height=innerHeight;draw()};
const draw=()=>{cx.clearRect(0,0,W,H);cx.fillStyle=col;cx.beginPath();for(const f of fl){cx.moveTo(f.x+f.r,f.y);cx.arc(f.x,f.y,f.r,0,6.283)}cx.fill()};
const step=()=>{for(const f of fl){f.y+=f.v;f.s+=.012;f.x+=Math.sin(f.s)*f.d;if(f.y>H+5){Object.assign(f,mk(false))}}draw();raf=requestAnimationFrame(step)};
const play=()=>{if(!raf&&cv&&!RM.matches&&!document.hidden)raf=requestAnimationFrame(step)},stop=()=>{cancelAnimationFrame(raf);raf=0};
const vis=()=>document.hidden?stop():play();
const rsz=()=>{clearTimeout(ro);ro=setTimeout(()=>cv&&size(),150)};
function build(){if(cv||!document.body)return;tone();cv=document.createElement('canvas');cv.id='xsnow';cv.setAttribute('aria-hidden','true');cx=cv.getContext('2d');document.body.append(cv);W=cv.width=innerWidth;H=cv.height=innerHeight;const n=innerWidth<600?22:34;fl=Array.from({length:n},()=>mk(true));
const d=document.createElement('div');d.id='xdeco';d.setAttribute('aria-hidden','true');d.innerHTML=`<svg width="0" height="0" style="position:absolute">${SPR}</svg><svg class="xsl" viewBox="0 0 80 48"><use href="#x-sl"/></svg>`+PL.map(([k,x,y,w,a,c])=>`<svg class="xs ${a} ${c||''}" style="left:${x}%;top:${y}%;width:${w}px;height:${w}px"><use href="#x-${k}"/></svg>`).join('');document.body.append(d);
addEventListener('resize',rsz);document.addEventListener('visibilitychange',vis);document.addEventListener('themechange',tone);draw();play()}
function kill(){stop();removeEventListener('resize',rsz);document.removeEventListener('visibilitychange',vis);document.removeEventListener('themechange',tone);cv&&cv.remove();cv=null;const d=document.getElementById('xdeco');d&&d.remove()}
window.setXmas=v=>{on=!!v;try{localStorage.setItem(K,on?'1':'0')}catch(e){}
on?r.setAttribute('data-theme','christmas'):r.removeAttribute('data-theme');r.classList.toggle('xmas',on);
const b=document.getElementById('xmasBtn');if(b){b.innerHTML=bauble(on);b.setAttribute('aria-pressed',on)}on?build():kill()};
window.toggleXmas=()=>setXmas(!on);
if(on){r.setAttribute('data-theme','christmas');r.classList.add('xmas')}
document.addEventListener('DOMContentLoaded',()=>setXmas(on));RM.addEventListener&&RM.addEventListener('change',()=>RM.matches?(stop(),draw()):play());})();
