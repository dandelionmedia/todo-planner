import type { Page } from '@playwright/test'

// 한국 시각 오전 0시 30분. UTC로는 아직 26일이라 날짜 처리가 틀리면 바로 드러난다.
// 27일은 일요일이고, 이 주는 12월 21일~27일이다.
export const NOW = '2026-12-27T00:30:00+09:00'
export const korea = { timezoneId: 'Asia/Seoul', locale: 'ko-KR' }

export async function openApp(page: Page) {
  await page.clock.setFixedTime(NOW)
  await page.goto('./')
}

export const column = (page: Page, name: string) => page.getByRole('region', { name })
export const addForm = (page: Page) => page.getByRole('form', { name: '할 일 추가' })
export const statusOf = (page: Page, title: string) => page.getByLabel(`${title} 상태`)

export async function addTask(page: Page, title: string, options: { date?: string; plan?: string } = {}) {
  const form = addForm(page)
  await form.getByLabel('제목').fill(title)
  if (options.date) await form.getByLabel('날짜').fill(options.date)
  if (options.plan) await form.getByLabel('주간 계획').selectOption(options.plan)
  await form.getByRole('button', { name: '추가' }).click()
}
