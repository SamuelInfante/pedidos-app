import { App } from './ui.js';
import { configurado } from './firebase-config.js';

window.__cftIniciado = true;
App.init();

if (!configurado()) {
  App.mostrarConfiguracionPendiente();
} else {
  try {
    const { arrancar } = await import('./arranque.js'); // descarga Firebase y arranca la app
    await arrancar();
  } catch (err) {
    App.mostrarErrorCarga(err);
  }
}
