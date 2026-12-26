import type { Task } from './types.ts'

/** 주간 계획에 연결된 할 일 중 `done`의 비율(%). 연결된 할 일이 없으면 0 */
export function weeklyProgress(tasks: readonly Task[], weeklyPlanId: string): number {
  const linked = tasks.filter((task) => task.weekly_plan_id === weeklyPlanId)
  if (linked.length === 0) return 0
  const done = linked.filter((task) => task.status === 'done').length
  return Math.round((done / linked.length) * 100)
}
