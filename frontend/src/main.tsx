import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './index.css'

/**
 * With VITE_USE_MOCKS=true the app runs entirely on Mock Service Worker
 * handlers (src/mocks) that follow the Laravel API contract, so the
 * frontend can be demoed without the backend.
 */
async function enableMocking() {
  if (import.meta.env.VITE_USE_MOCKS !== 'true') return
  const { worker } = await import('./mocks/browser')
  await worker.start({ onUnhandledRequest: 'bypass', quiet: true })
  console.info('[HealthUP] Mock API enabled (VITE_USE_MOCKS=true)')
}

enableMocking().then(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
})
