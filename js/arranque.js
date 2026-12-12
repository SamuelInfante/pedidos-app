// Punto donde se une todo lo que depende de Firebase. Se carga de forma diferida desde main.js
// para poder mostrar un mensaje claro si Firebase no se pudiera descargar.
import { App } from './ui.js';
import { Estado } from './state.js';
import { Datos } from './datos.js';
import { VistaCatalogo } from './views/catalogo.js';
import { VistaCarrito } from './views/carrito.js';
import { VistaPedidos } from './views/pedidos.js';
import { VistaPerfil } from './views/auth.js';
import { VistaGestion } from './views/gestion.js';

export function arrancar() {
  App.registrar({ catalogo: VistaCatalogo, carrito: VistaCarrito, pedidos: VistaPedidos, perfil: VistaPerfil, gestion: VistaGestion });
  return new Promise((resolve) => {
    let primera = true;
    Datos.escucharSesion(async (user) => {
      if (!user) Estado.setUsuario(null);
      else if (Estado.usuario?.uid !== user.uid) {
        const perfil = await Datos.cargarPerfil(user);
        // Si mientras tanto la vista de registro/login ya fijó el perfil completo, no lo pisamos.
        if (Estado.usuario?.uid !== user.uid) Estado.setUsuario(perfil);
      }
      App.actualizarHeaderUsuario();
      if (primera) { primera = false; await App.irA('catalogo'); resolve(); }
      else if (App.vistaActual === 'gestion' && !Estado.esAdmin()) App.irA('catalogo');
    });
  });
}
