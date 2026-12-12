import { Estado, Util } from '../state.js';
import { Datos } from '../datos.js';
import { App } from '../ui.js';

export const VistaCatalogo = {
  async render(contenedor) {
    contenedor.innerHTML = `
      <h1 class="vista-titulo">Catálogo</h1>
      <p class="vista-subtitulo">Productos preparados por los alumnos del centro. Elige y agrega a tu carrito.</p>
      <div id="catalogo-contenido"><div class="vacio"><span class="vacio-emoji">⏳</span><p>Cargando catálogo…</p></div></div>`;
    const el = contenedor.querySelector('#catalogo-contenido');

    try {
      Estado.catalogo = await Datos.catalogo();
    } catch (err) {
      el.innerHTML = `<div class="vacio"><span class="vacio-emoji">⚠️</span><p>${Util.esc(Datos.mensajeError(err))}</p></div>`;
      return;
    }
    this._pintar(el);
  },

  _pintar(el) {
    if (!Estado.catalogo.length) {
      const ayuda = Estado.esAdmin()
        ? 'Entra a la pestaña <b>Gestión → Catálogo</b> para cargar el catálogo de ejemplo o agregar productos.'
        : 'Aún no hay productos disponibles.';
      el.innerHTML = `<div class="vacio"><span class="vacio-emoji">🍽️</span><p>${ayuda}</p></div>`;
      return;
    }
    el.innerHTML = Estado.catalogo.map((cat) => `
      <section class="categoria">
        <h2 class="categoria-titulo">${Util.esc(cat.nombre)}</h2>
        ${cat.productos.map((p) => this._tarjeta(p)).join('')}
      </section>`).join('');

    el.querySelectorAll('[data-agregar]').forEach((btn) => btn.addEventListener('click', () => {
      const producto = Estado.catalogo.flatMap((c) => c.productos).find((p) => p.id === btn.dataset.agregar);
      Estado.agregarAlCarrito(producto, 1);
      App.actualizarBadgeCarrito();
      App.mostrarToast(`${producto.nombre} agregado al carrito`);
    }));
  },

  _tarjeta(p) {
    return `
      <article class="producto-card">
        <div class="producto-emoji" aria-hidden="true">${Util.esc(p.emoji || '🍽️')}</div>
        <div class="producto-info">
          <p class="producto-nombre">${Util.esc(p.nombre)}</p>
          <p class="producto-desc">${Util.esc(p.descripcion || '')}</p>
          <p class="producto-precio">${Util.dinero(p.precio)}</p>
        </div>
        <button class="btn-agregar" data-agregar="${Util.esc(p.id)}">+ Agregar</button>
      </article>`;
  },
};
