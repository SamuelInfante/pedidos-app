import { Estado, Util } from '../state.js';
import { Datos } from '../datos.js';
import { App } from '../ui.js';
import { ETIQUETAS_ESTADO, SECUENCIA_ESTADOS } from '../estados.js';

export const VistaPedidos = {
  async render(contenedor, opciones = {}) {
    if (!Estado.estaAutenticado()) {
      contenedor.innerHTML = `
        <h1 class="vista-titulo">Mis pedidos</h1>
        <div class="vacio"><span class="vacio-emoji">🔒</span><p>Inicia sesión para ver el seguimiento de tus pedidos.</p></div>
        <button class="btn-primario" id="btn-ir-login">Iniciar sesión</button>`;
      contenedor.querySelector('#btn-ir-login').addEventListener('click', () => App.irA('perfil'));
      return;
    }
    if (opciones.pedidoId) return this._detalle(contenedor, opciones.pedidoId);

    contenedor.innerHTML = `<h1 class="vista-titulo">Mis pedidos</h1>
      <div id="pedidos-lista"><div class="vacio"><span class="vacio-emoji">⏳</span><p>Cargando…</p></div></div>`;
    const listaEl = contenedor.querySelector('#pedidos-lista');
    let pedidos;
    try { pedidos = await Datos.misPedidos(Estado.usuario.uid); }
    catch (err) { listaEl.innerHTML = `<div class="vacio"><span class="vacio-emoji">⚠️</span><p>${Util.esc(Datos.mensajeError(err))}</p></div>`; return; }

    if (!pedidos.length) { listaEl.innerHTML = `<div class="vacio"><span class="vacio-emoji">🎫</span><p>Aún no has hecho ningún pedido.</p></div>`; return; }
    listaEl.innerHTML = pedidos.map((p) => `
      <article class="pedido-card" data-id="${Util.esc(p.id)}">
        <div class="pedido-card-top"><span class="pedido-id">Pedido #${Util.esc(Util.idCorto(p.id))}</span>
          <span class="estado-chip estado-${Util.esc(p.estado)}">${Util.esc(ETIQUETAS_ESTADO[p.estado] || p.estado)}</span></div>
        <p class="pedido-fecha">${Util.fecha(p.creadoEn)} · ${Util.dinero(p.total)}</p>
      </article>`).join('');
    listaEl.querySelectorAll('.pedido-card').forEach((c) => c.addEventListener('click', () => App.irA('pedidos', { pedidoId: c.dataset.id })));
  },

  async _detalle(contenedor, pedidoId) {
    contenedor.innerHTML = `<div class="vacio"><span class="vacio-emoji">⏳</span><p>Cargando pedido…</p></div>`;
    let pedido;
    try { pedido = await Datos.obtenerPedido(pedidoId); }
    catch (err) { contenedor.innerHTML = `<div class="vacio"><span class="vacio-emoji">⚠️</span><p>${Util.esc(Datos.mensajeError(err))}</p></div>`; return; }

    const cancelado = pedido.estado === 'cancelado';
    const paso = SECUENCIA_ESTADOS.indexOf(pedido.estado);
    const fechaDe = (estado) => { const h = (pedido.historial || []).find((x) => x.estado === estado); return h ? Util.fecha(h.fecha) : 'En espera'; };

    contenedor.innerHTML = `
      <button class="btn-secundario" id="btn-volver" style="width:auto;padding:6px 14px;margin-top:0;">← Mis pedidos</button>
      <h1 class="vista-titulo" style="margin-top:14px;">Pedido #${Util.esc(Util.idCorto(pedido.id))}</h1>
      <p class="vista-subtitulo">${Util.fecha(pedido.creadoEn)} · Entrega en: ${Util.esc(pedido.direccionEnvio)}</p>
      <div class="ticket">
        ${(pedido.items || []).map((i) => `
          <div class="ticket-fila"><div><div class="nombre">${Util.esc(i.nombre)}</div><div class="sub">×${i.cantidad}</div></div>
          <div class="nombre">${Util.dinero(i.precioUnit * i.cantidad)}</div></div>`).join('')}
        <div class="ticket-total"><span>Total</span><span>${Util.dinero(pedido.total)}</span></div>
      </div>
      ${cancelado ? `<div class="error-msg">Este pedido fue cancelado.</div>` : `
        <ul class="riel">${SECUENCIA_ESTADOS.map((estado, i) => `
          <li class="${i <= paso ? 'hecho' : ''}"><span class="punto"></span>
            <div class="riel-texto"><div class="riel-estado">${ETIQUETAS_ESTADO[estado]}</div><div class="riel-fecha">${fechaDe(estado)}</div></div></li>`).join('')}
        </ul>`}`;
    contenedor.querySelector('#btn-volver').addEventListener('click', () => App.irA('pedidos'));
  },
};
