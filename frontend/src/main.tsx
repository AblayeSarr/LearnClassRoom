import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { AuthProvider } from './contexts/AuthProvider'
import { ToastProvider } from './components/ui'
import './index.css'

const theme = localStorage.getItem('learnclassroom_theme')

if (theme === 'dark' || theme === 'light') {
  document.documentElement.dataset.theme = theme
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthProvider>
      <ToastProvider>
        <App />
      </ToastProvider>
    </AuthProvider>
  </StrictMode>,
)
