import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

const API = 'http://localhost:3333'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: { target: 'es2022' }, // permite cargar la configuración antes de mostrar la app (top-level await)
  server: {
    host: true, // permite abrirla desde el celular en la misma red
    port: 5173,
    proxy: { '/api': API, '/uploads': API },
  },
})
