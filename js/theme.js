/* Tema claro/oscuro: sol en modo claro, luna en modo oscuro */
(()=>{const r=document.documentElement,K='vdlTheme';let t;try{t=localStorage.getItem(K)}catch(e){}
t=(t==='dark'||t==='light')?t:(matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light');
const I=p=>'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+p+'</svg>';
const sun=I('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'),moon=I('<path d="M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z"/>');
window.setTheme=x=>{r.setAttribute('data-bs-theme',x);try{localStorage.setItem(K,x)}catch(e){}document.dispatchEvent(new Event('themechange'));const b=document.getElementById('themeBtn');if(b)b.innerHTML=x==='dark'?moon:sun};
window.toggleTheme=()=>setTheme(r.getAttribute('data-bs-theme')==='dark'?'light':'dark');
r.setAttribute('data-bs-theme',t);document.addEventListener('DOMContentLoaded',()=>setTheme(t));})();
