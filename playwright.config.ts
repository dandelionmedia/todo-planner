import { defineConfig, devices } from '@playwright/test'

// 개발 서버(5173)와 겹치지 않도록 별도 포트를 쓴다
const baseURL = 'http://127.0.0.1:5174/todo-planner/'

export default defineConfig({
  testDir: './e2e',
  use: { baseURL, trace: 'retain-on-failure' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'npm run dev -- --host 127.0.0.1 --port 5174 --strictPort',
    url: baseURL,
  },
})
