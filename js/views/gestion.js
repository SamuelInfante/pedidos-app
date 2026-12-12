// Panel del administrador: gestión de pedidos y del catálogo (solo rol «admin»).
import { Estado, Util } from '../state.js';
import { Datos } from '../datos.js';
import { App } from '../ui.js';
import { ESTADOS, ETIQUETAS_ESTADO } from '../estados.js';

export const VistaGestion = {
  seccion: 'pedidos', // 'pedidos' | 'catalogo'

  async render(contenedor) {
    if (!Estado.esAdmin()) {
      contenedor.innerHTML = `<div class="vacio"><span class="vacio-emoji">🔒</span><p>Esta sección es solo para administradores.</p></div>`;
      return;
    }
    contenedor.innerHTML = `
      <h1 class="vista-titulo">Gestión</h1>
      <p class="vista-subtitulo">Administra los pedidos y el catálogo del centro.</p>
      <div class="auth-toggle">
        <button data-sec="pedidos" class="${this.seccion === 'pedidos' ? 'is-active' : ''}">Pedidos</button>
        <button data-sec="catalogo" class="${this.seccion === 'catalogo' ? 'is-active' : ''}">Catálogo</button>
      </div>
      <div id="gestion-contenido"><div class="vacio"><span class="vacio-emoji">⏳</span><p>Cargando…</p></div></div>`;
    contenedor.querySelectorAll('[data-sec]').forEach((b) => b.addEventListener('click', () => { this.seccion = b.dataset.sec; this.render(contenedor); }));
    const cont = contenedor.querySelector('#gestion-contenido');
    try {
      if (this.seccion === 'pedidos') await this._pedidos(cont); else await this._catalogo(cont, contenedor);
    } catch (err) {
      cont.innerHTML = `<div class="vacio"><span class="vacio-emoji">⚠️</span><p>${Util.esc(Datos.mensajeError(err))}</p></div>`;
    }
  },

  async _pedidos(cont) {
    const pedidos = await Datos.adminPedidos();
    if (!pedidos.length) { cont.innerHTML = `<div class="vacio"><span class="vacio-emoji">🎫</span><p>Todavía no hay pedidos.</p></div>`; return; }
    cont.innerHTML = pedidos.map((p) => `
      <article class="gestion-fila" data-id="${Util.esc(p.id)}">
        <div class="gestion-top">
          <strong>Pedido #${Util.esc(Util.idCorto(p.id))}</strong>
          <span class="estado-chip estado-${Util.esc(p.estado)}" data-chip>${Util.esc(ETIQUETAS_ESTADO[p.estado] || p.estado)}</span>
        </div>
        <p class="pedido-fecha">${Util.fecha(p.creadoEn)} · ${Util.esc(p.usuarioNombre || '')} · ${Util.dinero(p.total)}</p>
        <p class="sub">${(p.items || []).map((i) => `${i.cantidad}× ${Util.esc(i.nombre)}`).join(', ')}</p>
        <p class="sub">Entrega: ${Util.esc(p.direccionEnvio)}${p.notas ? ' — Nota: ' + Util.esc(p.notas) : ''}</p>
        <label class="campo" for="est-${Util.esc(p.id)}">Cambiar estado</label>
        <select class="campo-input" id="est-${Util.esc(p.id)}" data-estado>
          ${ESTADOS.map((e) => `<option value="${e}" ${e === p.estado ? 'selected' : ''}>${ETIQUETAS_ESTADO[e]}</option>`).join('')}
        </select>
      </article>`).join('');

    cont.querySelectorAll('[data-estado]').forEach((sel) => sel.addEventListener('change', async () => {
      const fila = sel.closest('.gestion-fila');
      sel.disabled = true;
      try {
        await Datos.adminCambiarEstado(fila.dataset.id, sel.value);
        const chip = fila.querySelector('[data-chip]');
        chip.className = `estado-chip estado-${sel.value}`;
        chip.textContent = ETIQUETAS_ESTADO[sel.value];
        App.mostrarToast('Estado actualizado');
      } catch (err) {
        App.mostrarToast(Datos.mensajeError(err));
      } finally { sel.disabled = false; }
    }));
  },

  async _catalogo(cont, contenedor) {
    const productos = await Datos.adminProductos();
    const sembrar = productos.length === 0
      ? `<div class="ticket"><p class="sub">El catálogo está vacío.</p>
         <button class="btn-primario" id="btn-sembrar" style="margin-top:8px;">Cargar catálogo de ejemplo</button></div>` : '';

    cont.innerHTML = `
      ${sembrar}
      ${productos.map((p) => `
        <article class="gestion-fila">
          <div class="gestion-top">
            <div><strong>${Util.esc(p.emoji || '🍽️')} ${Util.esc(p.nombre)}</strong>
              <div class="sub">${Util.esc(p.categoria || '')} · ${Util.dinero(p.precio)}</div></div>
            <label class="interruptor"><input type="checkbox" data-disp="${Util.esc(p.id)}" ${p.disponible !== false ? 'checked' : ''} /> Disponible</label>
          </div>
        </article>`).join('')}
      <h2 class="categoria-titulo" style="margin-top:22px;">Agregar producto</h2>
      <form id="form-producto" novalidate>
        <label class="campo" for="p-nombre">Nombre</label><input class="campo-input" id="p-nombre" required />
        <label class="campo" for="p-categoria">Categoría</label><input class="campo-input" id="p-categoria" placeholder="Ej. Bebidas" required />
        <label class="campo" for="p-precio">Precio (USD)</label><input class="campo-input" id="p-precio" type="number" step="0.01" min="0" required />
        <label class="campo" for="p-desc">Descripción (opcional)</label><input class="campo-input" id="p-desc" />
        <label class="campo" for="p-emoji">Ícono (un emoji, opcional)</label><input class="campo-input" id="p-emoji" maxlength="4" />
        <div id="p-error"></div>
        <button class="btn-primario" type="submit">Agregar al catálogo</button>
      </form>`;

    cont.querySelector('#btn-sembrar')?.addEventListener('click', async (e) => {
      e.currentTarget.disabled = true;
      try { const n = await Datos.adminSembrarCatalogo(); App.mostrarToast(`Catálogo cargado (${n} productos)`); this.render(contenedor); }
      catch (err) { App.mostrarToast(Datos.mensajeError(err)); e.currentTarget.disabled = false; }
    });

    cont.querySelectorAll('[data-disp]').forEach((chk) => chk.addEventListener('change', async () => {
      chk.disabled = true;
      try { await Datos.adminSetDisponible(chk.dataset.disp, chk.checked); App.mostrarToast(chk.checked ? 'Producto disponible' : 'Producto retirado del catálogo'); }
      catch (err) { chk.checked = !chk.checked; App.mostrarToast(Datos.mensajeError(err)); }
      finally { chk.disabled = false; }
    }));

    cont.querySelector('#form-producto').addEventListener('submit', async (e) => {
      e.preventDefault();
      const err = cont.querySelector('#p-error'); err.innerHTML = '';
      const nombre = cont.querySelector('#p-nombre').value.trim();
      const categoria = cont.querySelector('#p-categoria').value.trim();
      const precio = parseFloat(cont.querySelector('#p-precio').value);
      if (!nombre || !categoria || !(precio >= 0)) { err.innerHTML = `<div class="error-msg">Completa nombre, categoría y un precio válido.</div>`; return; }
      try {
        await Datos.adminAgregarProducto({ nombre, categoria, precio, descripcion: cont.querySelector('#p-desc').value.trim(), emoji: cont.querySelector('#p-emoji').value.trim() });
        App.mostrarToast('Producto agregado'); this.render(contenedor);
      } catch (e2) { err.innerHTML = `<div class="error-msg">${Util.esc(Datos.mensajeError(e2))}</div>`; }
    });
  },
};
