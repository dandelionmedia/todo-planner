import { expect, test } from '@playwright/test'

test('앱이 브라우저에서 열린다', async ({ page }) => {
  await page.goto('./')
  await expect(page).toHaveTitle('할 일 관리')
  await expect(page.getByRole('heading', { name: '할 일 관리' })).toBeVisible()
})
