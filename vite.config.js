import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', 'VITE_')
  const required = ['VITE_SUPABASE_URL', 'VITE_SUPABASE_ANON_KEY']
  const missing = required.filter(name => !env[name]?.trim())
  if (missing.length) {
    throw new Error(`Missing ${missing.join(', ')}. Set these variables in .env or the hosting project's build environment and rebuild.`)
  }

  return { plugins: [react()] }
})
