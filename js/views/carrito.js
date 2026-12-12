import { Estado, Util } from '../state.js';
import { Datos } from '../datos.js';
import { App } from '../ui.js';

export const VistaCarrito = {
  render(contenedor) {
    if (!Estado.carrito.length) {
      contenedor.innerHTML = `
        <h1 class="vista-titulo">Tu carrito</h1>
        <div class="vacio"><span class="vacio-emoji">🧺</span><p>Todavía no has agregado productos.<br>Ve al catálogo y arma tu pedido.</p></div>`;
      return;
    }

    if (!Estado.estaAutenticado()) {
      contenedor.innerHTML = `
        <h1 class="vista-titulo">Tu carrito</h1>
        <p class="vista-subtitulo">Inicia sesión para completar tu pedido. Tu carrito se mantiene guardado.</p>
        ${this._ticket(false)}
        <button class="btn-primario" id="btn-ir-login">Iniciar sesión para continuar</button>`;
      contenedor.querySelector('#btn-ir-login').addEventListener('click', () => App.irA('perfil'));
      return;
    }

    contenedor.innerHTML = `
      <h1 class="vista-titulo">Tu carrito</h1>
      <p class="vista-subtitulo">Revisa tu comanda antes de confirmar el pedido.</p>
      ${this._ticket(true)}
      <label class="campo" for="direccion">Dirección de entrega</label>
      <input class="campo-input" id="direccion" placeholder="Calle, número, referencia" value="${Util.esc(Estado.usuario.direccion || '')}" />
      <label class="campo" for="notas">Notas para el pedido (opcional)</label>
      <textarea class="campo-input" id="notas" rows="2" placeholder="Ej. tocar el timbre, sin cebolla…"></textarea>
      <div id="carrito-error"></div>
      <button class="btn-primario" id="btn-confirmar">Confirmar pedido · ${Util.dinero(Estado.totalCarrito())}</button>`;

    this._enlazarCantidades(contenedor);

    contenedor.querySelector('#btn-confirmar').addEventListener('click', async (e) => {
      const boton = e.currentTarget;
      const direccion = contenedor.querySelector('#direccion').value.trim();
      const notas = contenedor.querySelector('#notas').value.trim();
      const errorEl = contenedor.querySelector('#carrito-error');
      errorEl.innerHTML = '';
      if (!direccion) { errorEl.innerHTML = `<div class="error-msg">Escribe una dirección de entrega.</div>`; return; }

      boton.disabled = true; boton.textContent = 'Enviando pedido…';
      try {
        const pedidoId = await Datos.crearPedido({ items: Estado.carrito, direccionEnvio: direccion, notas });
        Estado.vaciarCarrito();
        App.actualizarBadgeCarrito();
        App.mostrarToast('¡Pedido enviado! Ya puedes seguirlo en "Mis pedidos".');
        App.irA('pedidos', { pedidoId });
      } catch (err) {
        errorEl.innerHTML = `<div class="error-msg">${Util.esc(Datos.mensajeError(err))}</div>`;
        boton.disabled = false; boton.textContent = `Confirmar pedido · ${Util.dinero(Estado.totalCarrito())}`;
      }
    });
  },

  _ticket(editable) {
    const filas = Estado.carrito.map((i) => `
      <div class="ticket-fila">
        <div><div class="nombre">${Util.esc(i.producto.nombre)}</div><div class="sub">${Util.dinero(i.producto.precio)} c/u</div></div>
        ${editable
          ? `<div class="stepper" data-producto="${Util.esc(i.producto.id)}"><button data-menos aria-label="Quitar uno">−</button><span>${i.cantidad}</span><button data-mas aria-label="Agregar uno">+</button></div>`
          : `<div class="nombre">×${i.cantidad}</div>`}
      </div>`).join('');
    return `<div class="ticket">${filas}<div class="ticket-total"><span>Total</span><span>${Util.dinero(Estado.totalCarrito())}</span></div></div>`;
  },

  _enlazarCantidades(contenedor) {
    contenedor.querySelectorAll('.stepper').forEach((s) => {
      const id = s.dataset.producto;
      const cambiar = (d) => { Estado.cambiarCantidad(id, d); App.actualizarBadgeCarrito(); this.render(document.getElementById('vista')); };
      s.querySelector('[data-mas]').addEventListener('click', () => cambiar(1));
      s.querySelector('[data-menos]').addEventListener('click', () => cambiar(-1));
    });
  },
};
