import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

// 한국 시각 오전 0시 30분. UTC로는 아직 26일이라 날짜 처리가 틀리면 바로 드러난다.
const NOW = '2026-12-27T00:30:00+09:00'

test.use({ timezoneId: 'Asia/Seoul', locale: 'ko-KR' })

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(NOW)
  await page.goto('./')
})

const column = (page: Page, name: string) => page.getByRole('region', { name })
const addForm = (page: Page) => page.getByRole('form', { name: '할 일 추가' })
const statusOf = (page: Page, title: string) => page.getByLabel(`${title} 상태`)

async function addTask(page: Page, title: string, date?: string) {
  await addForm(page).getByLabel('제목').fill(title)
  if (date) await addForm(page).getByLabel('날짜').fill(date)
  await addForm(page).getByRole('button', { name: '추가' }).click()
}

test('오늘 할 일을 만들면 시작 전 열에 나타나고 새로고침해도 남는다', async ({ page }) => {
  await expect(page.getByRole('heading', { name: '12월 27일 일요일' })).toBeVisible()
  await addTask(page, '책 읽기')
  await expect(column(page, '시작 전').getByText('책 읽기')).toBeVisible()
  await expect(addForm(page).getByLabel('제목')).toHaveValue('')

  await page.reload()
  await expect(column(page, '시작 전').getByText('책 읽기')).toBeVisible()
})

test('제목이 비어 있으면 저장하지 않고 이유를 표시한다', async ({ page }) => {
  await addTask(page, '   ')
  await expect(page.getByRole('alert')).toHaveText('제목을 입력해 주세요.')
  await expect(page.getByRole('listitem')).toHaveCount(0)
  expect(await page.evaluate(() => localStorage.getItem('todo-planner'))).toBeNull()
})

test('메뉴로 모든 상태 사이를 양방향으로 바꾼다', async ({ page }) => {
  await addTask(page, '책 읽기')
  // 시작 전에서 출발해 여섯 방향을 모두 지난다
  for (const label of ['진행 중', '시작 전', '완료', '진행 중', '완료', '시작 전']) {
    await statusOf(page, '책 읽기').selectOption(label)
    await expect(column(page, label).getByText('책 읽기')).toBeVisible()
    await expect(page.getByRole('listitem')).toHaveCount(1)
  }
  await statusOf(page, '책 읽기').selectOption('완료')
  await page.reload()
  await expect(column(page, '완료').getByText('책 읽기')).toBeVisible()
})

test('삭제를 취소하면 남고 확인하면 사라진다', async ({ page }) => {
  await addTask(page, '책 읽기')
  const remove = page.getByRole('button', { name: '책 읽기 삭제' })
  const dialog = page.getByRole('dialog')

  await remove.click()
  await dialog.getByRole('button', { name: '취소' }).click()
  await expect(dialog).toBeHidden()
  await remove.click()
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(page.getByRole('listitem')).toHaveCount(1)

  await remove.click()
  await dialog.getByRole('button', { name: '삭제' }).click()
  await expect(page.getByRole('listitem')).toHaveCount(0)
  await page.reload()
  await expect(column(page, '시작 전')).toBeVisible()
  await expect(page.getByRole('listitem')).toHaveCount(0)
})

test('고른 날짜의 할 일만 보인다', async ({ page }) => {
  await addTask(page, '오늘 할 일')
  await addTask(page, '새해 할 일', '2027-01-01')
  // 다른 날짜로 추가하면 보드가 그 날짜로 옮겨 간다
  await expect(page.getByRole('heading', { name: '1월 1일 금요일' })).toBeVisible()
  await expect(page.getByRole('listitem')).toHaveText([/새해 할 일/])

  await page.getByRole('button', { name: '이전 날' }).click()
  await expect(page.getByRole('listitem')).toHaveCount(0)
  await page.getByRole('button', { name: '오늘', exact: true }).click()
  await expect(page.getByRole('listitem')).toHaveText([/오늘 할 일/])
  await page.getByLabel('보드 날짜').fill('2027-01-01')
  await expect(page.getByRole('listitem')).toHaveText([/새해 할 일/])
})

test('제목과 날짜를 수정하고, 취소하면 그대로 둔다', async ({ page }) => {
  await addTask(page, '책 읽기')
  await page.getByRole('button', { name: '책 읽기 수정' }).click()
  const form = page.getByRole('form', { name: '책 읽기 수정' })
  await form.getByLabel('제목').fill('버릴 내용')
  await form.getByRole('button', { name: '취소' }).click()
  await expect(page.getByRole('listitem')).toHaveText([/책 읽기/])

  await page.getByRole('button', { name: '책 읽기 수정' }).click()
  await form.getByLabel('제목').fill('책 반납')
  await form.getByLabel('날짜').fill('2026-12-28')
  await form.getByRole('button', { name: '저장' }).click()
  await expect(page.getByRole('listitem')).toHaveCount(0)
  await page.getByRole('button', { name: '다음 날' }).click()
  await expect(page.getByRole('listitem')).toHaveText([/책 반납/])
})

test('저장에 실패하면 이전 상태로 되돌리고 입력한 내용은 남긴다', async ({ page }) => {
  await addTask(page, '책 읽기')
  await page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('full', 'QuotaExceededError')
    }
  })
  await statusOf(page, '책 읽기').selectOption('완료')
  await expect(page.getByRole('alert')).toHaveText('저장하지 못해 변경을 되돌렸습니다.')
  await expect(column(page, '시작 전').getByText('책 읽기')).toBeVisible()
  await expect(statusOf(page, '책 읽기')).toHaveValue('todo')

  await addTask(page, '저장 안 될 일')
  await expect(page.getByRole('listitem')).toHaveCount(1)
  await expect(addForm(page).getByLabel('제목')).toHaveValue('저장 안 될 일')
})

test('저장된 데이터가 손상되면 알리고, 원본을 그대로 둔다', async ({ page }) => {
  await page.evaluate(() => localStorage.setItem('todo-planner', '{손상'))
  await page.reload()
  await expect(page.getByRole('alert')).toContainText('손상되어 읽을 수 없습니다')
  await expect(addForm(page)).toHaveCount(0)
  await page.getByRole('button', { name: '다시 읽기' }).click()
  await expect(page.getByRole('alert')).toBeVisible()
  expect(await page.evaluate(() => localStorage.getItem('todo-planner'))).toBe('{손상')
})

test('두 탭에서 바꾼 내용이 서로 반영된다', async ({ page, context }) => {
  const other = await context.newPage()
  await other.clock.setFixedTime(NOW)
  await other.goto('./')
  await addTask(page, '첫 번째 탭')
  await expect(other.getByRole('listitem')).toHaveText([/첫 번째 탭/])
  await addTask(other, '두 번째 탭')
  await expect(page.getByRole('listitem')).toHaveText([/첫 번째 탭/, /두 번째 탭/])
})
