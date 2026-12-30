// 🔐 Primero que nada: la sesión que se renueva sola para todos los pedidos
//    (tiene que cargarse antes que las pantallas que crean sus clientes HTTP).
import './services/sesionGlobal'
import React from 'react'
import ReactDOM from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import { Provider } from 'react-redux'
import { store } from './store'
import App from './App'
import './index.css'
import { Toaster } from 'react-hot-toast'
// 🚀 IMPORTAMOS EL PROVIDER
import { AuthProvider } from './context/AuthContext'
// 🎨 MOTOR ÚNICO DE TEMA (claro/oscuro)
import { ThemeProvider } from './context/ThemeContext'
// 🏷️ MARCA (THAMES / MALVINAS): logo, colores y nombre según la oficina del usuario
import { MarcaProvider } from './marca/MarcaContext'

// 🔗 LINK CORTO DEL PORTAL (30/12/2026): el cliente entra por /p/K7M2QX9A (sin #). Vercel manda todo
//    a index.html y acá se pasa a #/p/K7M2QX9A, que es lo que entiende el HashRouter.
{
  const m = window.location.pathname.match(/^\/p\/([A-Za-z0-9]{6,12})\/?$/)
  if (m && !window.location.hash) {
    window.history.replaceState(null, '', `/#/p/${m[1]}`)
  }
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Provider store={store}>
      {/* 🎨 El tema envuelve todo, así cualquier pantalla lo puede leer/cambiar */}
      <ThemeProvider>
        <Toaster position="top-right" reverseOrder={false} />
        <HashRouter>
          {/* 🚀 ENVOLVEMOS LA APP */}
          <AuthProvider>
            {/* 🏷️ Adentro del Auth: necesita saber quién entró para elegir la marca */}
            <MarcaProvider>
              <App />
            </MarcaProvider>
          </AuthProvider>
        </HashRouter>
      </ThemeProvider>
    </Provider>
  </React.StrictMode>
)
