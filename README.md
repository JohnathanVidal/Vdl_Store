# VDL Store
Catálogo de moda mobile-first (blanco/negro) con Firebase (Auth Google + Firestore), Cloudinary y pedidos por WhatsApp.

## Estructura
`index.html` · `css/style.css`, `css/admin.css` · `js/firebase.js, cloudinary.js, cart.js, search.js, favorites.js, auth.js, app.js, admin.js, reports.js` · `firestore.rules`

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

## Novedades v2
Footer con redes, editor de tallas/colores/cantidad (stock automático), menú móvil corregido, cards con elevación, lupa de zoom en PC, header *liquid glass* (solo CSS), modo claro/oscuro y refuerzo de seguridad.

## Novedades v3
- **Buscador con lupa** (header): se expande, busca por nombre mientras escribes y, si hay errores ortográficos, muestra **"Quizá quisiste decir: …"** con los productos más cercanos (distancia de Damerau-Levenshtein, ignora tildes y mayúsculas). Código en `js/search.js`.
- **Anti-duplicados en el admin**: al escribir el nombre de un producto nuevo se avisa si ya existe uno igual o parecido. El color no cuenta: *"Camiseta Oversize Negra"* y *"Camiseta Oversize Blanca"* son el mismo modelo, así que el aviso ofrece **Editar este** para agregar el color al existente. Al guardar un producto nuevo con el mismo modelo se pide confirmación. La lista de productos también tiene buscador.
- **Imágenes por color**: en el formulario de producto, bajo las tallas, cada color tiene sus propias imágenes (URL o subida a Cloudinary). En la tienda, al elegir un color se muestran sus fotos y al tocar/deslizar una foto se selecciona su color. Se guarda en el campo nuevo `colorImages: [{color, images[]}]` (`images` sigue siendo la galería general; los productos antiguos funcionan igual). El stock sigue siendo por talla+color.
- **Favoritos** (corazón en las cards y en el detalle). Sin sesión aparece el aviso para iniciar sesión; con sesión se guardan en `users/{uid}/favorites/{productId}` y se ven en **Mi cuenta** (`#/account`: nombre del usuario, barra inferior "Cuenta" o menú lateral → "Mis favoritos").

> ⚠️ **Vuelve a publicar `firestore.rules`** (Firebase Console → Firestore → Reglas, o `firebase deploy --only firestore:rules`). Se añadió el bloque `users/{uid}/favorites/{pid}`; sin él los favoritos darán `permission-denied`.

## Seguridad
**Ya incluido:** reglas de Firestore con denegación por defecto y validación de datos; el rol admin no se puede auto-asignar tras el primer login; los pedidos se registran con precios releídos de Firestore (el carrito local no es confiable); CSP, HSTS, anti-clickjacking y demás cabeceras (`firebase.json`); escape de HTML en todo dato dinámico; subida de imágenes limitada a JPG/PNG/WEBP ≤ 5 MB; URLs de imagen solo `https`; cierre de sesión del admin tras 30 min inactivo; enlaces externos con `noopener noreferrer`.

**Debes hacer tú (5 min):**
1. Google Cloud Console → Credenciales → tu API key → **restringir por referente HTTP** a tu dominio.
2. Firebase → **App Check** (reCAPTCHA) y activarlo para Firestore.
3. Cloudinary → preset `vdl_store_products`: limitar formatos, tamaño máx. y carpeta fija.
4. Activa **verificación en 2 pasos** en la cuenta Google del admin.
5. Despliega con `firebase deploy` (así se aplican las cabeceras).

Nota honesta: en una web estática no existe "seguridad militar"; la protección real está en las reglas de Firestore, y la `apiKey` de Firebase es pública por diseño. Si tras desplegar el login con Google falla, revisa la consola del navegador: puede requerir ajustar la CSP.
