import { describe, expect, test } from 'vitest'
import {
  createTask,
  createWeeklyPlan,
  createYearGoal,
  deleteTask,
  deleteWeeklyPlan,
  deleteYearGoal,
  updateTask,
  updateWeeklyPlan,
  updateYearGoal,
} from './operations.ts'
import type { Operation } from './operations.ts'
import { emptyData } from './types.ts'
import type { AppData, TaskStatus } from './types.ts'

function apply(data: AppData, ...operations: Operation[]): AppData {
  return operations.reduce((current, operation) => {
    const result = operation(current)
    if (!result.ok) throw new Error(result.error.message)
    return result.data
  }, data)
}

function errorOf(data: AppData, operation: Operation) {
  const result = operation(data)
  return result.ok ? null : result.error
}

/** 2026년 목표 g1 ← 12월 21~27일 계획 w1 ← 할 일 t1(22일), t2(24일) */
const linked = apply(
  emptyData,
  createYearGoal('g1', { title: '목표', year: 2026 }),
  createWeeklyPlan('w1', { title: '계획', date: '2026-12-23', year_goal_id: 'g1' }),
  createTask('t1', { title: '할 일 1', date: '2026-12-22', weekly_plan_id: 'w1' }),
  createTask('t2', { title: '할 일 2', date: '2026-12-24', weekly_plan_id: 'w1' }),
)

describe('제목', () => {
  test.each<[string, Operation]>([
    ['할 일 생성', createTask('x', { title: '  ', date: '2026-12-22', weekly_plan_id: null })],
    ['할 일 수정', updateTask('t1', { title: '  ' })],
    ['주간 계획 생성', createWeeklyPlan('x', { title: '  ', date: '2026-12-22', year_goal_id: null })],
    ['주간 계획 수정', updateWeeklyPlan('w1', { title: '  ' })],
    ['1년 목표 생성', createYearGoal('x', { title: '  ', year: 2026 })],
    ['1년 목표 수정', updateYearGoal('g1', { title: '  ' })],
  ])('%s: 공백만 있으면 거부한다', (_name, operation) => {
    expect(errorOf(linked, operation)?.code).toBe('empty-title')
  })

  test('앞뒤 공백을 제거해 저장한다', () => {
    const data = apply(linked, updateTask('t1', { title: '  새 제목 ' }))
    expect(data.tasks[0].title).toBe('새 제목')
  })
})

describe('할 일', () => {
  test('기본 상태는 todo다', () => {
    expect(linked.tasks[0].status).toBe('todo')
  })

  test('모든 상태 사이를 양방향으로 바꿀 수 있다', () => {
    const statuses: TaskStatus[] = ['todo', 'doing', 'done']
    for (const from of statuses) {
      for (const to of statuses) {
        const data = apply(linked, updateTask('t1', { status: from }), updateTask('t1', { status: to }))
        expect(data.tasks[0].status).toBe(to)
      }
    }
  })

  test('주간 계획 기간을 벗어나는 날짜는 생성과 수정에서 모두 거부한다', () => {
    const input = { title: '할 일', date: '2026-12-28', weekly_plan_id: 'w1' }
    expect(errorOf(linked, createTask('x', input))?.code).toBe('task-outside-plan')
    expect(errorOf(linked, updateTask('t1', { date: '2026-12-28' }))?.code).toBe('task-outside-plan')
  })

  test('연결을 함께 해제하면 기간 밖으로 옮길 수 있다', () => {
    const data = apply(linked, updateTask('t1', { date: '2026-12-28', weekly_plan_id: null }))
    expect(data.tasks[0]).toMatchObject({ date: '2026-12-28', weekly_plan_id: null })
  })

  test('없는 날짜와 없는 주간 계획을 거부한다', () => {
    expect(errorOf(linked, updateTask('t1', { date: '2026-02-30' }))?.code).toBe('invalid-date')
    expect(errorOf(linked, updateTask('t1', { weekly_plan_id: '없음' }))?.code).toBe('not-found')
  })

  test('고른 할 일만 삭제한다', () => {
    expect(apply(linked, deleteTask('t1')).tasks.map((task) => task.id)).toEqual(['t2'])
  })
})

describe('주간 계획', () => {
  test('연결된 할 일이 벗어나는 기간 수정은 개수를 알리며 거부한다', () => {
    const error = errorOf(linked, updateWeeklyPlan('w1', { date: '2026-12-14' }))
    expect(error?.code).toBe('plan-excludes-tasks')
    expect(error?.message).toContain('2개')
  })

  test('제목만 바꾸면 기간과 연결이 유지된다', () => {
    const data = apply(linked, updateWeeklyPlan('w1', { title: '새 계획' }))
    expect(data.weeklyPlans[0]).toEqual({ ...linked.weeklyPlans[0], title: '새 계획' })
  })

  test('1년 목표와의 연결만 해제할 수 있다', () => {
    const data = apply(linked, updateWeeklyPlan('w1', { year_goal_id: null }))
    expect(data.weeklyPlans[0].year_goal_id).toBeNull()
  })

  test('연말연시 주는 양쪽 연도에 연결되고 다른 연도에는 연결되지 않는다', () => {
    const goals = apply(
      emptyData,
      ...[2026, 2027, 2028].map((year) => createYearGoal(`g${year}`, { title: '목표', year })),
    )
    const codeFor = (year: number) =>
      errorOf(
        goals,
        createWeeklyPlan('w', { title: '계획', date: '2026-12-31', year_goal_id: `g${year}` }),
      )?.code
    expect([2026, 2027, 2028].map(codeFor)).toEqual([
      undefined,
      undefined,
      'plan-outside-goal-year',
    ])
  })

  test('같은 주에 여러 개를 만들 수 있다', () => {
    const input = { title: '두 번째 계획', date: '2026-12-21', year_goal_id: null }
    expect(apply(linked, createWeeklyPlan('w2', input)).weeklyPlans).toHaveLength(2)
  })

  test('삭제하면 할 일은 남고 연결만 해제된다', () => {
    const data = apply(linked, deleteWeeklyPlan('w1'))
    expect(data.weeklyPlans).toEqual([])
    expect(data.tasks).toEqual(linked.tasks.map((task) => ({ ...task, weekly_plan_id: null })))
  })
})

describe('1년 목표', () => {
  test('연결된 주간 계획과 겹치지 않는 연도로 바꾸면 거부한다', () => {
    const error = errorOf(linked, updateYearGoal('g1', { year: 2027 }))
    expect(error?.code).toBe('goal-excludes-plans')
    expect(error?.message).toContain('1개')
  })

  test('올바르지 않은 연도를 거부한다', () => {
    for (const year of [Number.NaN, 26, 2026.5]) {
      expect(errorOf(emptyData, createYearGoal('x', { title: '목표', year }))?.code).toBe(
        'invalid-year',
      )
    }
  })

  test('삭제하면 주간 계획은 남고 연결만 해제되며 할 일은 그대로다', () => {
    const data = apply(linked, deleteYearGoal('g1'))
    expect(data.yearGoals).toEqual([])
    expect(data.weeklyPlans).toEqual([{ ...linked.weeklyPlans[0], year_goal_id: null }])
    expect(data.tasks).toEqual(linked.tasks)
  })
})
