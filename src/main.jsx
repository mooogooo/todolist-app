import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import Login from './components/Login'
import { supabase, recovering } from './supabaseClient'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {recovering
      ? <Login auth={supabase.auth} recovery />
      : <App supabaseClient={supabase} />}
  </StrictMode>,
)