import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  // GitHub Pages 주소가 https://<계정>.github.io/todo-planner/ 이다
  base: '/todo-planner/',
  plugins: [react()],
  test: {
    // e2e/ 는 Playwright가 실행한다
    include: ['src/**/*.test.{ts,tsx}'],
  },
})
