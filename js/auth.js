/* Login con Google. El PRIMER usuario en entrar es admin (transacción sobre meta/setup). */
const login=()=>auth.signInWithPopup(new firebase.auth.GoogleAuthProvider()).catch(e=>toast('No se pudo ingresar: '+e.code));
const logout=()=>auth.signOut().then(()=>{location.hash='#/'});
async function ensureUser(u){
  const uref=db.collection('users').doc(u.uid),meta=db.collection('meta').doc('setup');let role;
  await db.runTransaction(async t=>{
    const us=await t.get(uref);if(us.exists){role=us.data().role;return}
    const m=await t.get(meta);role=m.exists?'cliente':'admin';
    if(!m.exists)t.set(meta,{adminUid:u.uid,createdAt:TS()});
    t.set(uref,{name:u.displayName,email:u.email,photo:u.photoURL,role,createdAt:TS()});
  });
  return role;
}
auth.onAuthStateChanged(async u=>{
  S.user=u;S.role=null;
  try{if(u)S.role=await ensureUser(u)}catch(e){toast('Error de sesión: '+e.code)}
  await loadFavs();
  bump();if(S.ready){renderChrome();route()}
});
/* El admin cierra sesión solo tras 30 min sin actividad */
let _idle;const bump=()=>{clearTimeout(_idle);if(S.role=='admin')_idle=setTimeout(()=>{toast('Sesión cerrada por inactividad');logout()},18e5)};
['click','keydown','scroll','touchstart'].forEach(e=>addEventListener(e,bump,{passive:true}));
