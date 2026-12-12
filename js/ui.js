// Navegación y elementos comunes de la interfaz (sin dependencias de Firebase).
import { Estado, Util } from './state.js';

export const App = {
  vistaActual: 'catalogo',
  vistas: {},

  registrar(vistas) { this.vistas = vistas; },

  init() {
    document.querySelectorAll('.tab-btn').forEach((btn) => btn.addEventListener('click', () => this.irA(btn.dataset.vista)));
    document.getElementById('btn-perfil').addEventListener('click', () => this.irA('perfil'));
    this.actualizarBadgeCarrito();
    this.actualizarHeaderUsuario();
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      navigator.serviceWorker.register('service-worker.js').catch(() => { /* la app funciona igual sin él */ });
    }
  },

  async irA(nombre, opciones = {}) {
    if (!this.vistas[nombre]) return;
    if (nombre === 'gestion' && !Estado.esAdmin()) nombre = 'catalogo';
    this.vistaActual = nombre;
    document.querySelectorAll('.tab-btn').forEach((b) => b.classList.toggle('is-active', b.dataset.vista === nombre));
    const contenedor = document.getElementById('vista');
    contenedor.focus();
    await this.vistas[nombre].render(contenedor, opciones);
    window.scrollTo(0, 0);
  },

  actualizarBadgeCarrito() {
    const badge = document.getElementById('carrito-badge');
    const n = Estado.cantidadCarrito();
    badge.textContent = n;
    badge.hidden = n === 0;
  },

  actualizarHeaderUsuario() {
    document.getElementById('header-inicial').textContent =
      Estado.estaAutenticado() ? (Estado.usuario.nombre || '?').trim().charAt(0).toUpperCase() : '👤';
    document.getElementById('tab-gestion').hidden = !Estado.esAdmin();
  },

  mostrarToast(mensaje) {
    const nodo = document.getElementById('tpl-toast').content.firstElementChild.cloneNode(true);
    nodo.textContent = mensaje;
    document.body.appendChild(nodo);
    requestAnimationFrame(() => nodo.classList.add('is-visible'));
    setTimeout(() => { nodo.classList.remove('is-visible'); setTimeout(() => nodo.remove(), 250); }, 2600);
  },

  mostrarConfiguracionPendiente() {
    document.getElementById('vista').innerHTML = `
      <h1 class="vista-titulo">Falta conectar Firebase</h1>
      <p class="vista-subtitulo">La aplicación está lista, pero todavía no pegaste la configuración de tu proyecto.</p>
      <div class="ticket">
        <ol class="pasos">
          <li>Crea un proyecto en <b>console.firebase.google.com</b>.</li>
          <li>Activa <b>Authentication → Correo electrónico/contraseña</b>.</li>
          <li>Crea la base <b>Firestore Database</b> y publica las reglas del archivo <code>firestore.rules</code>.</li>
          <li>Registra una app web (&lt;/&gt;) y copia su <b>firebaseConfig</b>.</li>
          <li>Pégalo en <code>js/firebase-config.js</code>, guarda y recarga esta página.</li>
        </ol>
      </div>
      <p class="vista-subtitulo">Los pasos detallados están en el archivo <b>README.md</b>.</p>`;
  },

  mostrarErrorCarga(err) {
    console.error(err);
    document.getElementById('vista').innerHTML = `
      <h1 class="vista-titulo">No se pudo iniciar la aplicación</h1>
      <p class="vista-subtitulo">Comprueba tu conexión a internet: la aplicación descarga Firebase desde la nube la primera vez.</p>
      <div class="error-msg">${Util.esc(err?.message || err)}</div>
      <button class="btn-primario" onclick="location.reload()">Reintentar</button>`;
  },
};
