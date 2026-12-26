import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react()],
  test: {
    // e2e/ 는 Playwright가 실행한다
    include: ['src/**/*.test.{ts,tsx}'],
  },
})
