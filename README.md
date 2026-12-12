# CFT Sabores — App de pedidos a domicilio (HTML + CSS + JavaScript + Firebase)

Aplicación web instalable (PWA) para que los clientes de un centro de capacitación técnica vean el catálogo,
armen un pedido y le den seguimiento. Todo el "servidor" lo pone **Firebase** (Authentication + Firestore + Hosting).
**No hay Node.js, npm ni base de datos que instalar para ejecutarla.**

## Qué necesitas
1. **Visual Studio Code** con la extensión **Live Server** (autor: Ritwick Dey). VS Code te la sugiere al abrir la carpeta.
2. Una **cuenta de Google** (para usar Firebase, el plan gratuito «Spark» es suficiente).
3. Un navegador moderno (Chrome, Edge, Firefox o Safari) con internet.

> ⚠️ **No abras `index.html` con doble clic.** Los módulos de JavaScript y Firebase no funcionan desde `file://`.
> Siempre ábrela con Live Server (paso 5). Si lo haces mal, la propia app te lo avisa en pantalla.

---

## Puesta en marcha (una sola vez)

### 1. Crear el proyecto en Firebase
Entra a <https://console.firebase.google.com> → **Agregar proyecto** → ponle un nombre (p. ej. `cft-sabores`).
Google Analytics puedes desactivarlo.

### 2. Activar el inicio de sesión
**Compilación → Authentication → Comenzar → Método de acceso → Correo electrónico/contraseña → Habilitar → Guardar.**

### 3. Crear la base de datos y publicar las reglas
1. **Compilación → Firestore Database → Crear base de datos** → elige una ubicación → modo **producción** → Habilitar.
2. Abre la pestaña **Reglas**, borra todo lo que haya y pega el contenido del archivo **`firestore.rules`** de este proyecto → **Publicar**.

### 4. Conectar la app con tu proyecto
1. En la consola: engranaje ⚙ → **Configuración del proyecto** → pestaña **General** → sección **Tus apps** → botón **`</>` (Web)** → ponle un apodo → **Registrar app**.
2. Copia el objeto `firebaseConfig` que aparece.
3. Abre **`js/firebase-config.js`** en VS Code y reemplaza los valores de ejemplo por los tuyos. Guarda.

### 5. Abrir la app
En VS Code: clic derecho sobre **`index.html`** → **Open with Live Server**.
Se abre en `http://127.0.0.1:5500`. Si todavía no pegaste la configuración, verás una pantalla «Falta conectar Firebase».

### 6. Crear el administrador
1. En la app: icono de cuenta (arriba a la derecha) → **Registrarme** → crea tu cuenta.
2. En la consola de Firebase: **Firestore Database → Datos → colección `usuarios` →** abre tu documento →
   cambia el campo **`rol`** de `cliente` a **`admin`** → Actualizar.
3. Recarga la app: aparece la pestaña **Gestión**.
   (Por seguridad, nadie puede asignarse el rol de administrador desde la app; solo desde la consola.)

### 7. Cargar el catálogo
Pestaña **Gestión → Catálogo → «Cargar catálogo de ejemplo»**. Luego puedes agregar tus propios productos,
retirar los que no estén disponibles, y en **Gestión → Pedidos** cambiar el estado de cada pedido
(Pendiente → Confirmado → En preparación → Listo → Entregado, o Cancelado).

---

## Publicar en internet (opcional, necesario para instalar la app en el celular)
La instalación como app (PWA) requiere HTTPS; Firebase Hosting lo da gratis.
Esto es lo único que requiere Node.js, y solo para instalar la herramienta de Firebase:

```bash
npm install -g firebase-tools
firebase login
firebase use --add        # elige tu proyecto
firebase deploy           # publica el sitio y las reglas
```
Al terminar te da una dirección `https://TU-PROYECTO.web.app`.

---

## Si algo no funciona
| Síntoma | Causa probable y solución |
|---|---|
| Pantalla «Abre la app con Live Server» | Abriste el archivo con doble clic. Usa Live Server (paso 5). |
| Pantalla «Falta conectar Firebase» | No has pegado tu `firebaseConfig` en `js/firebase-config.js` (paso 4). |
| «No se pudo iniciar la aplicación» | Sin internet, o un bloqueador impide cargar `gstatic.com`. Revisa la conexión. |
| «Falta activar Correo electrónico/contraseña» | Paso 2 pendiente. |
| «Sin permisos en Firestore…» | No publicaste las reglas (paso 3.2) o no iniciaste sesión. |
| Catálogo vacío | Paso 7: carga el catálogo desde Gestión (necesitas ser administrador, paso 6). |
| Cambié el código y no se ve | Recarga con Ctrl+F5. El caché de la app usa «red primero», pero el navegador puede guardar copias. |
| No aparece la pestaña Gestión | El campo `rol` del usuario no es exactamente `admin`, o no recargaste la página. |

Para ver errores técnicos: en Chrome presiona F12 → pestaña **Console**.

---

## Estructura del proyecto
```
cft-sabores/
├── index.html                 Estructura de la app
├── manifest.webmanifest       Datos para instalar la PWA
├── service-worker.js          Uso sin conexión (archivos de la interfaz)
├── firestore.rules            Reglas de seguridad (se pegan en la consola)
├── firebase.json              Configuración de Firebase Hosting
├── css/styles.css             Estilos
├── icons/                     Íconos de la app
└── js/
    ├── main.js                Arranque
    ├── firebase-config.js     ← AQUÍ pegas tu configuración
    ├── firebase.js            Inicializa Firebase (SDK desde la nube)
    ├── datos.js               Todo el acceso a Authentication y Firestore
    ├── state.js, ui.js        Estado (carrito, sesión) y navegación
    ├── estados.js             Estados del pedido
    ├── arranque.js            Une las vistas con la sesión
    └── views/                 catalogo, carrito, pedidos, auth, gestion
```

## Modelo de datos en Firestore
- **`usuarios/{uid}`**: nombre, email, telefono, direccion, **rol** (`cliente` | `admin`), creadoEn.
- **`productos/{id}`**: nombre, categoria, ordenCategoria, orden, descripcion, precio, emoji, disponible.
- **`pedidos/{id}`**: usuarioId, usuarioNombre, usuarioEmail, estado, direccionEnvio, notas, total,
  `items[]` (productoId, nombre, precioUnit, cantidad), `historial[]` (estado, fecha), creadoEn, actualizadoEn.

## Seguridad: qué protege y qué no
- Cada cliente solo puede leer **sus** pedidos; el administrador ve todos (reglas de Firestore).
- Nadie puede asignarse el rol `admin` ni modificar productos si no es administrador.
- Solo el administrador cambia estados, y únicamente los campos `estado`, `historial` y `actualizadoEn`.
- Los textos se escapan antes de mostrarse (protección contra XSS).
- **Límite conocido:** al no haber servidor propio, el **total del pedido lo calcula el navegador**. La app relee los precios
  desde Firestore al confirmar, pero las reglas no pueden verificar la suma. Para un uso comercial real se recomienda
  una Cloud Function que calcule el total en el servidor.
- La `apiKey` de Firebase no es un secreto (va en el navegador por diseño); la protección real son las reglas.

## Funciones pendientes / ideas
Pasarela de pago, notificaciones push, recuperación de contraseña, cancelación de pedidos por el cliente,
validación del orden de los estados y reportes de ventas.
