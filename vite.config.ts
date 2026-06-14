import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  // Replace 'architects-of-paradoxes' with your actual GitHub repo name
  base: process.env.VITE_BASE_PATH || '/architects-of-paradoxes/',
})
