import { expect, test } from 'vitest'
import { createTask, updateTask } from '../domain/operations.ts'
import type { AppData } from '../domain/types.ts'
import { createLocalStorage, STORAGE_KEY } from '../storage/storage.ts'
import { createStore } from './store.ts'

/** localStorage를 흉내 낸다. `failSaves`에 넣은 순번의 저장은 실패한다. */
function createBrowser(initial?: string) {
  const items = new Map<string, string>()
  if (initial !== undefined) items.set(STORAGE_KEY, initial)
  const events = new EventTarget()
  const failSaves = new Set<number>()
  let saves = 0
  const storage = {
    getItem: (key: string) => items.get(key) ?? null,
    setItem(key: string, value: string) {
      saves += 1
      if (failSaves.has(saves)) throw new Error('QuotaExceededError')
      items.set(key, value)
    },
  }
  return {
    failSaves,
    openTab: () => createStore(createLocalStorage(storage, events)),
    raw: () => items.get(STORAGE_KEY),
    saved: () => JSON.parse(items.get(STORAGE_KEY) ?? 'null') as AppData | null,
    notifyOtherTabs: () =>
      events.dispatchEvent(Object.assign(new Event('storage'), { key: STORAGE_KEY })),
  }
}

const addTask = (id: string) =>
  createTask(id, { title: `할 일 ${id}`, date: '2026-12-22', weekly_plan_id: null })

const ids = (data: AppData | null) => data?.tasks.map((task) => task.id)

test('저장한 데이터를 다시 열어도 유지한다', async () => {
  const browser = createBrowser()
  expect(await browser.openTab().run(addTask('a'))).toEqual({ ok: true })

  const reopened = browser.openTab()
  expect(reopened.getState().status).toBe('loading')
  await reopened.reload()
  expect(reopened.getState()).toMatchObject({ status: 'ready', error: null })
  expect(ids(reopened.getState().data)).toEqual(['a'])
})

test('저장에 실패하면 화면에 먼저 반영한 변경을 되돌리고 오류를 알린다', async () => {
  const browser = createBrowser()
  const store = browser.openTab()
  await store.run(addTask('a'))
  browser.failSaves.add(2)

  const seen: string[] = []
  store.subscribe(() => seen.push(store.getState().data.tasks[0].status))
  const result = await store.run(updateTask('a', { status: 'done' }))

  expect(result).toMatchObject({ ok: false, error: { code: 'save-failed' } })
  expect(seen).toEqual(['done', 'todo'])
  expect(store.getState().error?.code).toBe('save-failed')
  expect(browser.saved()?.tasks[0].status).toBe('todo')
})

test('연속한 두 변경 중 첫 번째 저장만 실패하면 두 번째는 저장된다', async () => {
  const browser = createBrowser()
  browser.failSaves.add(1)
  const store = browser.openTab()

  const [first, second] = await Promise.all([store.run(addTask('a')), store.run(addTask('b'))])

  expect([first.ok, second.ok]).toEqual([false, true])
  expect(ids(store.getState().data)).toEqual(['b'])
  expect(ids(browser.saved())).toEqual(['b'])
})

test('규칙을 어긴 변경은 저장하지 않고 결과로 알린다', async () => {
  const browser = createBrowser()
  const store = browser.openTab()
  const result = await store.run(updateTask('없음', { status: 'done' }))
  expect(result).toMatchObject({ ok: false, error: { code: 'not-found' } })
  expect(store.getState().error).toBeNull()
  expect(browser.raw()).toBeUndefined()
})

test.each([
  ['JSON이 아님', '{"version":1,'],
  ['필드가 잘못됨', '{"version":1,"yearGoals":[],"weeklyPlans":[],"tasks":[{"id":"a"}]}'],
  ['모르는 버전', '{"version":99,"yearGoals":[],"weeklyPlans":[],"tasks":[]}'],
])('손상된 데이터(%s)는 변경을 시도해도 덮어쓰지 않는다', async (_name, raw) => {
  const browser = createBrowser(raw)
  const store = browser.openTab()
  const result = await store.run(addTask('a'))
  expect(result).toMatchObject({ ok: false, error: { code: 'corrupt-data' } })
  expect(store.getState().error?.code).toBe('corrupt-data')
  expect(browser.raw()).toBe(raw)
})

test('두 탭에서 번갈아 바꿔도 서로의 변경을 덮어쓰지 않는다', async () => {
  const browser = createBrowser()
  const first = browser.openTab()
  const second = browser.openTab()
  await Promise.all([first.reload(), second.reload()])

  await first.run(addTask('a'))
  await second.run(addTask('b'))
  expect(ids(browser.saved())).toEqual(['a', 'b'])
})

test('다른 탭의 변경 알림을 받으면 화면 데이터를 갱신하고, 정리한 뒤에는 받지 않는다', async () => {
  const browser = createBrowser()
  const first = browser.openTab()
  const second = browser.openTab()
  await first.run(addTask('a'))
  const updated = new Promise<void>((resolve) => {
    second.subscribe(() => {
      if (second.getState().data.tasks.length === 1) resolve()
    })
  })
  browser.notifyOtherTabs()
  await updated
  expect(ids(second.getState().data)).toEqual(['a'])

  second.dispose()
  await first.run(addTask('b'))
  browser.notifyOtherTabs()
  await first.reload()
  expect(ids(second.getState().data)).toEqual(['a'])
})
