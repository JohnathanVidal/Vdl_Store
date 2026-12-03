# VDL Store
Catálogo de moda mobile-first (blanco/negro) con Firebase (Auth Google + Firestore), Cloudinary y pedidos por WhatsApp.

## Estructura
`index.html` · `css/style.css`, `css/admin.css` · `js/firebase.js, cloudinary.js, auth.js, cart.js, app.js, admin.js, reports.js` · `firestore.rules`

## Puesta en marcha
1. En Firebase Console activa **Authentication → Google** y **Firestore**.
2. Pega `firestore.rules` en Firestore → Reglas y publícalas.
3. Authentication → Settings → **Dominios autorizados**: agrega tu dominio (`localhost` ya viene).
4. Sirve la carpeta por HTTP (el login con Google no funciona con `file://`): `python3 -m http.server 8000` y abre http://localhost:8000
5. **El primer usuario que ingrese será Administrador.** Hazlo tú primero. Al abrir el panel se crean las categorías (activas: Mujer, Hombre, Calzado, Deportivo).
6. Cloudinary: el preset `vdl_store_products` debe ser *unsigned*.

## Uso del panel (#/admin)
- **Tallas**: `S:10, M:5, L:3:off` (talla:stock[:off para desactivar]).
- **Colores**: `Negro:#000000:5, Blanco:#ffffff:3:off`.
- **Pedidos**: confirma/rechaza, cambia estado por producto, edita cantidades, notas internas.
- **Informes**: rango de fechas, ventas por día/semana/mes, rankings, bajo stock y CSV.

## Despliegue
Firebase Hosting (`firebase init hosting`, public = esta carpeta, `firebase deploy`), Netlify o Vercel: es 100% estático.
