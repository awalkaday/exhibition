// simulation-2/src/main.tsx
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { loadGallery } from './lib/data'
import './styles.css'

const start = () => createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// The list and the documentation arrive already written: leave them standing until
// the same page can be drawn without a "Loading…" in between.
if (document.querySelector('meta[name="app-root"]')) loadGallery().then(start, start)
else start()
