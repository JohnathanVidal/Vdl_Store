/* Firebase init + utilidades globales (SDK compat: funciona sin bundler) */
const firebaseConfig={apiKey:"AIzaSyAMkE4mDOO7gMJqtDyaPKS3SyW2JotAC8Q",authDomain:"vdl-store-9f7b0.firebaseapp.com",projectId:"vdl-store-9f7b0",storageBucket:"vdl-store-9f7b0.firebasestorage.app",messagingSenderId:"416315497231",appId:"1:416315497231:web:689bfbbab01c913889bc7a"};
firebase.initializeApp(firebaseConfig);
const auth=firebase.auth(),db=firebase.firestore(),TS=()=>firebase.firestore.FieldValue.serverTimestamp();
const WA='573203203445';
const $=(s,r=document)=>r.querySelector(s);
const fmt=n=>'$'+Number(n||0).toLocaleString('es-CO');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const toast=m=>{const t=document.createElement('div');t.className='toast-k';t.textContent=m;document.body.append(t);setTimeout(()=>t.remove(),2800)};
/* Estado global */
const S={user:null,role:null,cats:[],prods:[],ready:false,cart:JSON.parse(localStorage.getItem('vdlCart')||'[]')};
/* Solo las 4 primeras activas por defecto; el admin activa el resto */
const DEFAULT_CATS=[['mujer','Mujer',1],['hombre','Hombre',1],['calzado','Calzado',1],['deportivo','Deportivo',1],['curve','Curve',0],['kids','Kids',0],['accesorios','Accesorios',0],['home','Home',0],['belleza','Belleza',0]].map(([id,name,a],i)=>({id,name,active:!!a,order:i}));
