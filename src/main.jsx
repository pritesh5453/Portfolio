import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

const Admin = lazy(() => import('./components/Admin.jsx'))
const adminPage = window.location.pathname.replace(/\/+$/, '') === '/admin'
if (adminPage) document.title = 'Portfolio admin | Pritesh Pawar'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {adminPage ? <Suspense fallback={null}><Admin /></Suspense> : <App />}
  </StrictMode>,
)
