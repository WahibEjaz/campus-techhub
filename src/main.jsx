import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { CampusProvider } from './data/campus'
import { ToastProvider } from './components/ui'
import './styles.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <ToastProvider><CampusProvider><App /></CampusProvider></ToastProvider>
    </BrowserRouter>
  </StrictMode>,
)

// After an update an open tab can ask for a file that is gone. Loading the page again brings the new one.
window.addEventListener('vite:preloadError', event => {
  if (sessionStorage.getItem('reloaded') === location.pathname) return
  event.preventDefault()
  sessionStorage.setItem('reloaded', location.pathname)
  location.reload()
})
