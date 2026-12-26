import { isDateString } from '../domain/dates.ts'
import { isYear } from '../domain/operations.ts'
import { emptyData } from '../domain/types.ts'
import type { AppData } from '../domain/types.ts'

export interface AppStorage {
  /** 저장된 데이터가 없으면 빈 데이터를 돌려주고, 읽을 수 없으면 실패한다. */
  load(): Promise<AppData>
  save(data: AppData): Promise<void>
  /** 다른 탭에서 데이터가 바뀌면 알린다. 돌려준 함수를 부르면 알림을 멈춘다. */
  subscribe(listener: () => void): () => void
}

// 같은 계정의 다른 GitHub Pages 앱과 localStorage를 공유하므로 겹치지 않는 이름을 쓴다
export const STORAGE_KEY = 'todo-planner'

export class CorruptDataError extends Error {
  override name = 'CorruptDataError'
}

type Fields = Record<string, unknown>

const isObject = (value: unknown): value is Fields => typeof value === 'object' && value !== null
const isText = (value: unknown) => typeof value === 'string' && value !== ''
const isLink = (value: unknown) => value === null || isText(value)

const isListOf = (value: unknown, check: (item: Fields) => boolean) =>
  Array.isArray(value) && value.every((item) => isObject(item) && check(item))

function isAppData(value: unknown): value is AppData {
  return (
    isObject(value) &&
    value.version === 1 &&
    isListOf(value.yearGoals, (goal) => isText(goal.id) && isText(goal.title) && isYear(goal.year)) &&
    isListOf(
      value.weeklyPlans,
      (plan) =>
        isText(plan.id) &&
        isText(plan.title) &&
        isDateString(plan.start_date) &&
        isDateString(plan.end_date) &&
        isLink(plan.year_goal_id),
    ) &&
    isListOf(
      value.tasks,
      (task) =>
        isText(task.id) &&
        isText(task.title) &&
        isDateString(task.date) &&
        (task.status === 'todo' || task.status === 'doing' || task.status === 'done') &&
        isLink(task.weekly_plan_id),
    )
  )
}

function parse(text: string): AppData {
  let value: unknown
  try {
    value = JSON.parse(text)
  } catch (cause) {
    throw new CorruptDataError('저장된 데이터가 JSON 형식이 아닙니다.', { cause })
  }
  if (!isAppData(value)) throw new CorruptDataError('저장된 데이터의 형식이 올바르지 않습니다.')
  return value
}

/** 브라우저에서는 `createLocalStorage(window.localStorage, window)`로 만든다. */
export function createLocalStorage(
  storage: Pick<Storage, 'getItem' | 'setItem'>,
  events: Pick<EventTarget, 'addEventListener' | 'removeEventListener'>,
): AppStorage {
  return {
    async load() {
      const text = storage.getItem(STORAGE_KEY)
      return text === null ? emptyData : parse(text)
    },
    async save(data) {
      storage.setItem(STORAGE_KEY, JSON.stringify(data))
    },
    subscribe(listener) {
      const handle = (event: Event) => {
        const { key } = event as StorageEvent
        // key가 null이면 저장소 전체가 비워진 것이다
        if (key === STORAGE_KEY || key === null) listener()
      }
      events.addEventListener('storage', handle)
      return () => events.removeEventListener('storage', handle)
    },
  }
}
