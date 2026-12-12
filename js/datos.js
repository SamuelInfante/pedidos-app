// Capa de datos: todo el acceso a Firebase (Authentication y Firestore) está aquí.
import {
  auth, db, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, updateProfile,
  doc, getDoc, setDoc, updateDoc, collection, getDocs, addDoc, query, where, orderBy,
  serverTimestamp, Timestamp, arrayUnion, writeBatch,
} from './firebase.js';
import { ESTADOS } from './estados.js';

const redondear = (n) => Math.round(n * 100) / 100;

const CATALOGO_EJEMPLO = [
  { categoria: 'Panadería y pastelería', ordenCategoria: 1, nombre: 'Pan de yuca', descripcion: 'Elaborado por los alumnos de panadería, docena', precio: 3.5, emoji: '🥖' },
  { categoria: 'Panadería y pastelería', ordenCategoria: 1, nombre: 'Torta de chocolate (porción)', descripcion: 'Receta del módulo de pastelería avanzada', precio: 2.75, emoji: '🍰' },
  { categoria: 'Panadería y pastelería', ordenCategoria: 1, nombre: 'Empanadas de morocho', descripcion: 'Unidad, receta tradicional', precio: 1.0, emoji: '🥟' },
  { categoria: 'Platos del taller de cocina', ordenCategoria: 2, nombre: 'Seco de pollo', descripcion: 'Menú del día, incluye arroz y ensalada', precio: 4.5, emoji: '🍛' },
  { categoria: 'Platos del taller de cocina', ordenCategoria: 2, nombre: 'Bowl vegetariano', descripcion: 'Preparado en el taller de cocina saludable', precio: 4.0, emoji: '🥗' },
  { categoria: 'Platos del taller de cocina', ordenCategoria: 2, nombre: 'Locro de papa', descripcion: 'Con aguacate y queso, porción individual', precio: 3.25, emoji: '🍲' },
  { categoria: 'Bebidas', ordenCategoria: 3, nombre: 'Jugo natural', descripcion: 'Fruta de temporada, 500ml', precio: 1.5, emoji: '🥤' },
  { categoria: 'Bebidas', ordenCategoria: 3, nombre: 'Café del taller de barismo', descripcion: 'Preparado por alumnos del módulo de café', precio: 1.25, emoji: '☕' },
];

export const Datos = {
  // ------------------------------------------------------------ errores
  mensajeError(err) {
    const mapa = {
      'auth/email-already-in-use': 'Ya existe una cuenta con ese correo.',
      'auth/invalid-email': 'El correo electrónico no es válido.',
      'auth/weak-password': 'La contraseña debe tener al menos 6 caracteres.',
      'auth/invalid-credential': 'Correo o contraseña incorrectos.',
      'auth/user-not-found': 'Correo o contraseña incorrectos.',
      'auth/wrong-password': 'Correo o contraseña incorrectos.',
      'auth/too-many-requests': 'Demasiados intentos. Espera unos minutos e inténtalo de nuevo.',
      'auth/network-request-failed': 'No hay conexión con Firebase. Revisa tu internet.',
      'auth/operation-not-allowed': 'Falta activar «Correo electrónico/contraseña» en Authentication (consola de Firebase).',
      'permission-denied': 'Sin permisos en Firestore. Verifica que publicaste las reglas (firestore.rules) y que iniciaste sesión.',
      'unavailable': 'No se pudo conectar con Firebase. Revisa tu conexión.',
      'not-found': 'No se encontró la información solicitada.',
    };
    return mapa[err?.code] || err?.message || 'Ocurrió un error inesperado.';
  },

  // ------------------------------------------------------------ sesión
  escucharSesion(callback) { return onAuthStateChanged(auth, callback); },

  async registrar({ nombre, email, password, telefono, direccion }) {
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    try { await updateProfile(cred.user, { displayName: nombre }); } catch { /* no es crítico */ }
    const perfil = { nombre, email: email.trim().toLowerCase(), telefono: telefono || '', direccion: direccion || '', rol: 'cliente' };
    await setDoc(doc(db, 'usuarios', cred.user.uid), { ...perfil, creadoEn: serverTimestamp() });
    return { uid: cred.user.uid, ...perfil };
  },

  async iniciarSesion(email, password) {
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    return this.cargarPerfil(cred.user);
  },

  cerrarSesion() { return signOut(auth); },

  // Lee el perfil (rol, dirección…) desde Firestore. Si aún no existe, usa los datos de Auth.
  async cargarPerfil(user) {
    try {
      const snap = await getDoc(doc(db, 'usuarios', user.uid));
      if (snap.exists()) return { uid: user.uid, ...snap.data() };
    } catch (err) { console.warn('No se pudo leer el perfil:', err); }
    return { uid: user.uid, nombre: user.displayName || user.email, email: user.email, telefono: '', direccion: '', rol: 'cliente' };
  },

  // ------------------------------------------------------------ catálogo
  async catalogo() {
    const snap = await getDocs(collection(db, 'productos'));
    const productos = snap.docs.map((d) => ({ id: d.id, ...d.data() })).filter((p) => p.disponible !== false);
    const grupos = new Map();
    productos.forEach((p) => {
      const clave = p.categoria || 'Otros';
      if (!grupos.has(clave)) grupos.set(clave, { id: clave, nombre: clave, orden: p.ordenCategoria ?? 99, productos: [] });
      grupos.get(clave).productos.push(p);
    });
    const lista = [...grupos.values()].sort((a, b) => a.orden - b.orden);
    lista.forEach((g) => g.productos.sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0) || a.nombre.localeCompare(b.nombre)));
    return lista;
  },

  // ------------------------------------------------------------ pedidos (cliente)
  async crearPedido({ items, direccionEnvio, notas }) {
    const usuario = auth.currentUser;
    if (!usuario) throw new Error('Debes iniciar sesión para hacer un pedido.');
    if (!Array.isArray(items) || items.length === 0) throw new Error('El pedido debe incluir al menos un producto.');
    if (!direccionEnvio || !direccionEnvio.trim()) throw new Error('La dirección de entrega es obligatoria.');

    // Consolidar líneas repetidas y limitar cantidades
    const consolidado = new Map();
    items.forEach((i) => {
      const cant = Math.min(99, Math.max(1, parseInt(i.cantidad, 10) || 1));
      consolidado.set(i.producto.id, Math.min(99, (consolidado.get(i.producto.id) || 0) + cant));
    });

    // Releer precio y disponibilidad desde Firestore (no confiar en el carrito local)
    const lineas = [];
    let total = 0;
    for (const [productoId, cantidad] of consolidado) {
      const snap = await getDoc(doc(db, 'productos', productoId));
      if (!snap.exists()) throw new Error('Uno de los productos del carrito ya no existe. Quítalo del carrito.');
      const p = snap.data();
      if (p.disponible === false) throw new Error(`El producto "${p.nombre}" ya no está disponible.`);
      lineas.push({ productoId, nombre: p.nombre, precioUnit: p.precio, cantidad });
      total += p.precio * cantidad;
    }

    const perfil = await this.cargarPerfil(usuario);
    const pedido = {
      usuarioId: usuario.uid,
      usuarioNombre: perfil.nombre || usuario.email,
      usuarioEmail: usuario.email,
      estado: 'pendiente',
      direccionEnvio: direccionEnvio.trim(),
      notas: (notas || '').trim(),
      total: redondear(total),
      items: lineas,
      historial: [{ estado: 'pendiente', fecha: Timestamp.now() }],
      creadoEn: serverTimestamp(),
      actualizadoEn: serverTimestamp(),
    };
    const ref = await addDoc(collection(db, 'pedidos'), pedido);
    return ref.id;
  },

  async misPedidos(uid) {
    const snap = await getDocs(query(collection(db, 'pedidos'), where('usuarioId', '==', uid)));
    const lista = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    const ms = (p) => p.creadoEn?.toMillis?.() ?? Date.now();
    return lista.sort((a, b) => ms(b) - ms(a));
  },

  async obtenerPedido(id) {
    const snap = await getDoc(doc(db, 'pedidos', id));
    if (!snap.exists()) { const e = new Error('Pedido no encontrado.'); e.code = 'not-found'; throw e; }
    return { id: snap.id, ...snap.data() };
  },

  // ------------------------------------------------------------ administración
  async adminPedidos() {
    const snap = await getDocs(query(collection(db, 'pedidos'), orderBy('creadoEn', 'desc')));
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  },

  async adminCambiarEstado(pedidoId, estado) {
    if (!ESTADOS.includes(estado)) throw new Error('Estado no válido.');
    await updateDoc(doc(db, 'pedidos', pedidoId), {
      estado,
      actualizadoEn: serverTimestamp(),
      historial: arrayUnion({ estado, fecha: Timestamp.now() }),
    });
  },

  async adminProductos() {
    const snap = await getDocs(collection(db, 'productos'));
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }))
      .sort((a, b) => (a.ordenCategoria ?? 99) - (b.ordenCategoria ?? 99) || a.nombre.localeCompare(b.nombre));
  },

  async adminSetDisponible(productoId, disponible) {
    await updateDoc(doc(db, 'productos', productoId), { disponible: Boolean(disponible) });
  },

  async adminAgregarProducto({ nombre, categoria, descripcion, precio, emoji }) {
    const existentes = await this.adminProductos();
    const mismaCat = existentes.find((p) => p.categoria === categoria);
    const ordenCategoria = mismaCat ? mismaCat.ordenCategoria : (Math.max(0, ...existentes.map((p) => p.ordenCategoria || 0)) + 1);
    const ref = await addDoc(collection(db, 'productos'), {
      nombre, categoria, descripcion: descripcion || '', precio: redondear(Number(precio)),
      emoji: emoji || '🍽️', disponible: true, ordenCategoria, orden: existentes.filter((p) => p.categoria === categoria).length + 1,
    });
    return ref.id;
  },

  async adminSembrarCatalogo() {
    const existentes = await getDocs(collection(db, 'productos'));
    if (!existentes.empty) throw new Error('El catálogo ya tiene productos; no se volvió a cargar.');
    const lote = writeBatch(db);
    CATALOGO_EJEMPLO.forEach((p, i) => lote.set(doc(collection(db, 'productos')), { ...p, disponible: true, orden: i + 1 }));
    await lote.commit();
    return CATALOGO_EJEMPLO.length;
  },
};
