import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@kz-rush/site-ui/styles.css'
import './index.scss'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
