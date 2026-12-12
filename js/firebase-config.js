// =====================================================================
//  CONFIGURACIÓN DE FIREBASE  (aquí pegas los datos de TU proyecto)
//
//  Dónde sacarlos: Consola de Firebase → engranaje ⚙ → Configuración del
//  proyecto → pestaña General → "Tus apps" → app Web (</>) → "Config".
//  Reemplaza los valores de abajo por los que te muestra Firebase.
// =====================================================================

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
export const firebaseConfig = {
  apiKey: "AIzaSyDxiGdDZPk_CAkS2XQPMaJvxEq5g7SoCro",
  authDomain: "pedidos-e71c8.firebaseapp.com",
  projectId: "pedidos-e71c8",
  storageBucket: "pedidos-e71c8.firebasestorage.app",
  messagingSenderId: "514249250897",
  appId: "1:514249250897:web:9c94d43a2c5800fbbf0070",
  measurementId: "G-T691182ZFR"
};


// Devuelve false mientras no hayas pegado tu configuración real.
export const configurado = () => !String(firebaseConfig.apiKey).startsWith("PEGA_");
