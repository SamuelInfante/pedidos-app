import { Estado, Util } from '../state.js';
import { Datos } from '../datos.js';
import { App } from '../ui.js';

export const VistaPerfil = {
  modo: 'login', // 'login' | 'registro'

  render(contenedor) {
    if (Estado.estaAutenticado()) {
      contenedor.innerHTML = `
        <h1 class="vista-titulo">Mi cuenta</h1>
        <div class="perfil-card">
          <div class="perfil-nombre">${Util.esc(Estado.usuario.nombre)}</div>
          <div class="perfil-email">${Util.esc(Estado.usuario.email)}</div>
          ${Estado.esAdmin() ? '<div class="perfil-email"><b>Rol: administrador</b></div>' : ''}
        </div>
        <button class="btn-secundario" id="btn-salir">Cerrar sesión</button>`;
      contenedor.querySelector('#btn-salir').addEventListener('click', async () => {
        await Datos.cerrarSesion();
        Estado.setUsuario(null);
        App.actualizarHeaderUsuario();
        App.mostrarToast('Sesión cerrada');
        App.irA('catalogo');
      });
      return;
    }

    const esLogin = this.modo === 'login';
    contenedor.innerHTML = `
      <h1 class="vista-titulo">${esLogin ? 'Inicia sesión' : 'Crea tu cuenta'}</h1>
      <p class="vista-subtitulo">Necesitas una cuenta para hacer pedidos y ver su seguimiento.</p>
      <div class="auth-toggle">
        <button data-modo="login" class="${esLogin ? 'is-active' : ''}">Iniciar sesión</button>
        <button data-modo="registro" class="${!esLogin ? 'is-active' : ''}">Registrarme</button>
      </div>
      <form id="form-auth" novalidate>
        ${!esLogin ? `
          <label class="campo" for="nombre">Nombre completo</label><input class="campo-input" id="nombre" required />
          <label class="campo" for="telefono">Teléfono (opcional)</label><input class="campo-input" id="telefono" />
          <label class="campo" for="direccion">Dirección habitual (opcional)</label>
          <input class="campo-input" id="direccion" placeholder="Se usará como dirección de entrega por defecto" />` : ''}
        <label class="campo" for="email">Correo electrónico</label><input class="campo-input" id="email" type="email" required />
        <label class="campo" for="password">Contraseña</label><input class="campo-input" id="password" type="password" required minlength="6" />
        <div id="auth-error"></div>
        <button class="btn-primario" type="submit">${esLogin ? 'Entrar' : 'Crear cuenta'}</button>
      </form>`;

    contenedor.querySelectorAll('[data-modo]').forEach((b) => b.addEventListener('click', () => { this.modo = b.dataset.modo; this.render(contenedor); }));

    contenedor.querySelector('#form-auth').addEventListener('submit', async (e) => {
      e.preventDefault();
      const boton = e.currentTarget.querySelector('button[type="submit"]');
      const errorEl = contenedor.querySelector('#auth-error');
      errorEl.innerHTML = '';
      const email = contenedor.querySelector('#email').value.trim();
      const password = contenedor.querySelector('#password').value;
      if (!email || !password) { errorEl.innerHTML = `<div class="error-msg">Escribe tu correo y contraseña.</div>`; return; }
      if (!esLogin && !contenedor.querySelector('#nombre').value.trim()) { errorEl.innerHTML = `<div class="error-msg">Escribe tu nombre.</div>`; return; }

      boton.disabled = true; boton.textContent = 'Un momento…';
      try {
        const perfil = esLogin
          ? await Datos.iniciarSesion(email, password)
          : await Datos.registrar({
              nombre: contenedor.querySelector('#nombre').value.trim(), email, password,
              telefono: contenedor.querySelector('#telefono').value.trim(),
              direccion: contenedor.querySelector('#direccion').value.trim(),
            });
        this.modo = 'login'; // la próxima vez (p. ej. tras cerrar sesión) se muestra «Iniciar sesión»
        Estado.setUsuario(perfil);
        App.actualizarHeaderUsuario();
        App.mostrarToast(`¡Bienvenido/a, ${(perfil.nombre || '').split(' ')[0]}!`);
        App.irA(Estado.carrito.length ? 'carrito' : 'catalogo');
      } catch (err) {
        errorEl.innerHTML = `<div class="error-msg">${Util.esc(Datos.mensajeError(err))}</div>`;
        boton.disabled = false; boton.textContent = esLogin ? 'Entrar' : 'Crear cuenta';
      }
    });
  },
};
