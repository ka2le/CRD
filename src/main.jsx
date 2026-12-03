import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { startAppUpdates } from './pwaUpdates.js'

// APK updates replace the bundled game atomically; a web service worker would
// otherwise keep an older bundle alive across Android updates.
if (import.meta.env.PROD && import.meta.env.VITE_ANDROID_WRAPPER !== 'true') startAppUpdates()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
