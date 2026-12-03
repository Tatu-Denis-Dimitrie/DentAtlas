import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter'
import '@fontsource-variable/sora'
import './styles/tokens.css'
import './styles/base.css'
import App from './App.tsx'
import { initUrlSync } from './state/store'
import { prefetchCoreData } from './api/hooks'

prefetchCoreData()
initUrlSync()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
