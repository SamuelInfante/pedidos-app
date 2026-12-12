// Estado de la aplicación y utilidades. La sesión la gestiona Firebase Auth;
// aquí solo guardamos el perfil cargado y el carrito (en el dispositivo).

export const Util = {
  // Escapa texto antes de insertarlo con innerHTML (previene XSS).
  esc(valor) {
    return String(valor ?? '')
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  },
  dinero(n) { return '$' + Number(n || 0).toFixed(2); },
  fecha(ts) {
    const d = ts && typeof ts.toDate === 'function' ? ts.toDate() : (ts instanceof Date ? ts : null);
    return d ? d.toLocaleString('es-EC', { dateStyle: 'medium', timeStyle: 'short' }) : '—';
  },
  idCorto(id) { return String(id).slice(0, 6).toUpperCase(); },
};

function leerCarrito() {
  try { return JSON.parse(localStorage.getItem('cft_carrito') || '[]'); } catch { return []; }
}

export const Estado = {
  usuario: null,            // { uid, nombre, email, telefono, direccion, rol }
  carrito: leerCarrito(),   // [{ producto: {id, nombre, precio, emoji}, cantidad }]
  catalogo: [],

  setUsuario(u) { this.usuario = u; },
  estaAutenticado() { return Boolean(this.usuario); },
  esAdmin() { return this.usuario?.rol === 'admin'; },

  guardarCarrito() { localStorage.setItem('cft_carrito', JSON.stringify(this.carrito)); },
  agregarAlCarrito(producto, cantidad = 1) {
    const item = this.carrito.find((i) => i.producto.id === producto.id);
    if (item) item.cantidad += cantidad;
    else this.carrito.push({ producto: { id: producto.id, nombre: producto.nombre, precio: producto.precio, emoji: producto.emoji }, cantidad });
    this.guardarCarrito();
  },
  cambiarCantidad(productoId, delta) {
    const item = this.carrito.find((i) => i.producto.id === productoId);
    if (!item) return;
    item.cantidad += delta;
    if (item.cantidad <= 0) this.carrito = this.carrito.filter((i) => i.producto.id !== productoId);
    this.guardarCarrito();
  },
  vaciarCarrito() { this.carrito = []; this.guardarCarrito(); },
  totalCarrito() { return this.carrito.reduce((a, i) => a + i.producto.precio * i.cantidad, 0); },
  cantidadCarrito() { return this.carrito.reduce((a, i) => a + i.cantidad, 0); },
};
