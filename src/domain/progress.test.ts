import { expect, test } from 'vitest'
import { weeklyProgress } from './progress.ts'
import type { Task, TaskStatus } from './types.ts'

const tasks = (statuses: TaskStatus[], weekly_plan_id: string | null = 'w1'): Task[] =>
  statuses.map((status, index) => ({
    id: `${weekly_plan_id}-${index}`,
    title: '할 일',
    date: '2026-12-22',
    status,
    weekly_plan_id,
  }))

test.each<[string, TaskStatus[], number]>([
  ['할 일이 없으면 0%', [], 0],
  ['3개 중 1개 완료는 33%', ['done', 'todo', 'todo'], 33],
  ['3개 중 2개 완료는 67%', ['done', 'done', 'todo'], 67],
  ['모두 완료하면 100%', ['done', 'done'], 100],
  ['doing은 완료로 세지 않는다', ['doing', 'doing', 'done', 'todo'], 25],
])('%s', (_name, statuses, expected) => {
  expect(weeklyProgress(tasks(statuses), 'w1')).toBe(expected)
})

test('다른 계획에 연결됐거나 연결이 없는 할 일은 세지 않는다', () => {
  const all = [...tasks(['done', 'todo']), ...tasks(['done'], 'w2'), ...tasks(['done'], null)]
  expect(weeklyProgress(all, 'w1')).toBe(50)
})
