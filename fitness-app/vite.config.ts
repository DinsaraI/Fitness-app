import { defineConfig, loadEnv } from 'vite'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'

export default defineConfig(({ mode, command }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_SUPABASE_')
  const url = env.VITE_SUPABASE_URL
  const key = env.VITE_SUPABASE_PUBLISHABLE_KEY
  if ((url || key) && (!/^https:\/\/[a-z0-9]+\.supabase\.co\/?$|^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(url ?? '')
    || !/^sb_publishable_[\w-]+$/.test(key ?? ''))) {
    throw new Error('Use a Supabase project URL and a browser publishable key together.')
  }
  return {
    base: command === 'build' ? '/Fitness-app/' : '/',
    plugins: [
      react(),
      babel({ presets: [reactCompilerPreset()] }),
    ],
    build: {
      rolldownOptions: { output: {
        codeSplitting: { groups: [{ name: 'supabase', test: /node_modules[\\/]@supabase/ }] },
      } },
    },
  }
})
