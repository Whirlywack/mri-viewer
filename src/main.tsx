import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import { initializeCornerstone } from './core/init'
import './styles/globals.css'

async function bootstrap() {
  // Initialize Cornerstone3D before rendering
  await initializeCornerstone()

  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  )
}

bootstrap().catch(console.error)
