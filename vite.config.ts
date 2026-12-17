import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// GitHub Pages(https://comes-plan.github.io/HR/)용 경로. build / preview는 /HR/, 로컬 개발(npm run dev)은 /
export default defineConfig(({ command, isPreview }) => ({
  base: command === 'build' || isPreview ? '/HR/' : '/',
  plugins: [react(), tailwindcss()],
  server: { port: 5173, open: true },
}))
