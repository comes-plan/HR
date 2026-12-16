import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// GitHub Pages(https://comes-plan.github.io/HR/)용 경로. 로컬 개발(npm run dev)은 / 그대로
export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/HR/' : '/',
  plugins: [react(), tailwindcss()],
  server: { port: 5173, open: true },
}))
