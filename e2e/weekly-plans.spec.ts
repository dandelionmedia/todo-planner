import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { addForm, addTask, column, korea, openApp, statusOf } from './helpers.ts'

test.use(korea)
test.beforeEach(({ page }) => openApp(page))

const plans = (page: Page) => page.getByRole('region', { name: '주간 계획' })
const planCard = (page: Page, title: string) =>
  plans(page).getByRole('listitem').filter({ hasText: title })

async function addPlan(page: Page, title: string, date?: string) {
  await plans(page).getByRole('button', { name: '주간 계획 추가' }).click()
  const form = page.getByRole('form', { name: '주간 계획 추가' })
  await form.getByLabel('제목').fill(title)
  if (date) await form.getByLabel('주에 속한 날짜').fill(date)
  await form.getByRole('button', { name: '추가' }).click()
  await expect(form).toBeHidden()
}

test('할 일의 생성, 상태, 삭제, 연결 변경마다 새로고침 없이 진행률이 바뀐다', async ({ page }) => {
  await addPlan(page, '운동 계획')
  const card = planCard(page, '운동 계획')
  await expect(card).toContainText('2026년 12월 21일~12월 27일')
  await expect(card).toContainText('0%')
  await expect(card).toContainText('연결된 할 일 없음')

  await addTask(page, '달리기', { plan: '운동 계획' })
  await statusOf(page, '달리기').selectOption('진행 중')
  await expect(card).toContainText('1개 중 0개 완료')
  await expect(card.getByRole('progressbar')).toHaveAttribute('value', '0')
  await statusOf(page, '달리기').selectOption('완료')
  await expect(card).toContainText('100%')

  // 생성
  await addTask(page, '수영', { plan: '운동 계획' })
  await expect(card).toContainText('50%')
  await addTask(page, '등산', { plan: '운동 계획' })
  await expect(card).toContainText('33%')

  // 삭제
  await page.getByRole('button', { name: '수영 삭제' }).click()
  await page.getByRole('dialog').getByRole('button', { name: '삭제' }).click()
  await expect(card).toContainText('50%')

  // 연결 변경
  const edit = page.getByRole('form', { name: '등산 수정' })
  await page.getByRole('button', { name: '등산 수정' }).click()
  await edit.getByLabel('주간 계획').selectOption('연결 안 함')
  await edit.getByRole('button', { name: '저장' }).click()
  await expect(card).toContainText('100%')
  await page.getByRole('button', { name: '등산 수정' }).click()
  await edit.getByLabel('주간 계획').selectOption('운동 계획')
  await edit.getByRole('button', { name: '저장' }).click()
  await expect(card).toContainText('50%')

  await page.reload()
  await expect(card).toContainText('2개 중 1개 완료')
})

test('연결된 할 일이 벗어나는 기간으로 옮기면 개수를 알리고 저장을 막는다', async ({ page }) => {
  await addPlan(page, '운동 계획')
  await addTask(page, '달리기', { plan: '운동 계획' })
  await addTask(page, '수영', { plan: '운동 계획' })

  await page.getByRole('button', { name: '운동 계획 수정' }).click()
  const form = page.getByRole('form', { name: '운동 계획 수정' })
  await form.getByLabel('주에 속한 날짜').fill('2026-12-30')
  await expect(form).toContainText('2026년 12월 28일~2027년 1월 3일')
  await form.getByRole('button', { name: '저장' }).click()
  await expect(form.getByRole('alert')).toHaveText('연결된 할 일 2개가 새 기간을 벗어납니다.')

  await form.getByRole('button', { name: '취소' }).click()
  await expect(planCard(page, '운동 계획')).toContainText('12월 21일~12월 27일')
})

test('할 일 날짜가 계획을 벗어나면 연결을 유지한 채 저장을 막는다', async ({ page }) => {
  await addPlan(page, '운동 계획')
  await addTask(page, '달리기', { plan: '운동 계획' })

  await page.getByRole('button', { name: '달리기 수정' }).click()
  const form = page.getByRole('form', { name: '달리기 수정' })
  await form.getByLabel('날짜').fill('2026-12-28')
  await expect(form.getByLabel('주간 계획').locator('option:checked')).toHaveText(
    '운동 계획 (기간 벗어남)',
  )
  await form.getByRole('button', { name: '저장' }).click()
  await expect(form.getByRole('alert')).toContainText('주간 계획 기간')

  // 연결을 직접 해제하면 옮길 수 있다
  await form.getByLabel('주간 계획').selectOption('연결 안 함')
  await form.getByRole('button', { name: '저장' }).click()
  await expect(form).toBeHidden()
  await expect(planCard(page, '운동 계획')).toContainText('연결된 할 일 없음')
})

test('같은 주에 여러 계획을 만들고, 날짜에 맞는 계획만 고를 수 있다', async ({ page }) => {
  await addPlan(page, '운동 계획')
  await addPlan(page, '독서 계획')
  await expect(plans(page).getByRole('listitem')).toHaveCount(2)

  // 다른 주에 만들면 그 주로 옮겨 가서 보여 준다
  await addPlan(page, '새해 계획', '2027-01-01')
  await expect(plans(page).getByRole('listitem')).toHaveText([/새해 계획/])

  const options = addForm(page).getByLabel('주간 계획').locator('option')
  await expect(options).toHaveText(['연결 안 함', '새해 계획'])
  await page.getByRole('button', { name: '오늘', exact: true }).click()
  await expect(options).toHaveText(['연결 안 함', '운동 계획', '독서 계획'])
})

test('계획을 삭제하면 연결 해제를 안내하고 할 일은 남긴다', async ({ page }) => {
  await addPlan(page, '운동 계획')
  await addTask(page, '달리기', { plan: '운동 계획' })
  await expect(column(page, '시작 전')).toContainText('주간 계획: 운동 계획')

  await page.getByRole('button', { name: '운동 계획 삭제' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toContainText('할 일 1개는 삭제되지 않고 연결만 해제됩니다')
  await dialog.getByRole('button', { name: '삭제' }).click()

  await expect(plans(page).getByRole('listitem')).toHaveCount(0)
  await page.reload()
  await expect(column(page, '시작 전').getByRole('listitem')).toHaveText([/달리기/])
  await expect(column(page, '시작 전')).not.toContainText('주간 계획:')
})

test('주간 계획별로 보면 여러 날짜의 할 일이 함께 보인다', async ({ page }) => {
  await expect(page.getByLabel('주간 계획별')).toBeDisabled()
  await addPlan(page, '운동 계획')
  await addTask(page, '일요일 달리기', { plan: '운동 계획' })
  await addTask(page, '월요일 수영', { date: '2026-12-21', plan: '운동 계획' })
  await addTask(page, '연결 없는 일')
  const todo = column(page, '시작 전').getByRole('listitem')
  await expect(todo).toHaveText([/월요일 수영/, /연결 없는 일/])

  await page.getByRole('button', { name: '운동 계획 할 일 보기' }).click()
  await expect(page.getByLabel('주간 계획별')).toBeChecked()
  await expect(todo).toHaveText([/월요일 수영.*12월 21일 월요일/, /일요일 달리기.*12월 27일 일요일/])

  // 이 보기에서 추가하면 보고 있는 계획에 바로 연결된다
  await addTask(page, '등산')
  await expect(todo).toHaveCount(3)
  await expect(planCard(page, '운동 계획')).toContainText('3개 중 0개 완료')

  await page.getByLabel('날짜별').check()
  await expect(todo).toHaveCount(3)
  await page.getByLabel('주간 계획별').check()
  await expect(page.getByLabel('보드 주간 계획').locator('option:checked')).toContainText('운동 계획')

  // 보고 있던 계획을 지우면 날짜별 보기로 돌아간다
  await page.getByRole('button', { name: '운동 계획 삭제' }).click()
  await page.getByRole('dialog').getByRole('button', { name: '삭제' }).click()
  await expect(page.getByLabel('날짜별')).toBeChecked()
})
