import { isDateString, isInPeriod, overlapsYear, weekOf } from './dates.ts'
import type { AppData, DateString, Task, TaskStatus, WeeklyPlan, YearGoal } from './types.ts'

export type RuleErrorCode =
  | 'empty-title'
  | 'invalid-date'
  | 'invalid-year'
  | 'not-found'
  | 'task-outside-plan'
  | 'plan-excludes-tasks'
  | 'plan-outside-goal-year'
  | 'goal-excludes-plans'

export interface RuleError {
  code: RuleErrorCode
  message: string
}

export type OperationResult = { ok: true; data: AppData } | { ok: false; error: RuleError }

/** 현재 데이터를 받아 새 데이터나 규칙 위반을 돌려준다. 받은 데이터는 바꾸지 않는다. */
export type Operation = (data: AppData) => OperationResult

const succeed = (data: AppData): OperationResult => ({ ok: true, data })
const fail = (error: RuleError): OperationResult => ({ ok: false, error })

const notFound = (name: string): RuleError => ({
  code: 'not-found',
  message: `${name} 찾을 수 없습니다.`,
})

const emptyTitle: RuleError = { code: 'empty-title', message: '제목을 입력해 주세요.' }
const invalidDate: RuleError = { code: 'invalid-date', message: '올바른 날짜를 입력해 주세요.' }

function replaceById<T extends { id: string }>(items: T[], next: T): T[] {
  return items.map((item) => (item.id === next.id ? next : item))
}

// 할 일

export interface TaskInput {
  title: string
  date: DateString
  weekly_plan_id: string | null
}

function checkTask(data: AppData, task: Task): RuleError | null {
  if (task.title === '') return emptyTitle
  if (!isDateString(task.date)) return invalidDate
  if (task.weekly_plan_id === null) return null

  const plan = data.weeklyPlans.find((item) => item.id === task.weekly_plan_id)
  if (!plan) return notFound('연결할 주간 계획을')
  if (!isInPeriod(task.date, plan)) {
    return {
      code: 'task-outside-plan',
      message: `할 일 날짜가 주간 계획 기간(${plan.start_date}~${plan.end_date})을 벗어납니다.`,
    }
  }
  return null
}

export function createTask(id: string, input: TaskInput): Operation {
  return (data) => {
    const task: Task = { id, ...input, title: input.title.trim(), status: 'todo' }
    const error = checkTask(data, task)
    return error ? fail(error) : succeed({ ...data, tasks: [...data.tasks, task] })
  }
}

export function updateTask(
  id: string,
  changes: Partial<TaskInput & { status: TaskStatus }>,
): Operation {
  return (data) => {
    const current = data.tasks.find((item) => item.id === id)
    if (!current) return fail(notFound('할 일을'))
    const merged = { ...current, ...changes }
    const task: Task = { ...merged, title: merged.title.trim() }
    const error = checkTask(data, task)
    return error ? fail(error) : succeed({ ...data, tasks: replaceById(data.tasks, task) })
  }
}

export function deleteTask(id: string): Operation {
  return (data) => {
    if (!data.tasks.some((item) => item.id === id)) return fail(notFound('할 일을'))
    return succeed({ ...data, tasks: data.tasks.filter((item) => item.id !== id) })
  }
}

// 주간 계획

export interface WeeklyPlanInput {
  title: string
  /** 원하는 주에 속한 아무 날짜. 월요일~일요일로 맞춰 저장한다. */
  date: DateString
  year_goal_id: string | null
}

function checkWeeklyPlan(data: AppData, plan: WeeklyPlan): RuleError | null {
  if (plan.title === '') return emptyTitle

  if (plan.year_goal_id !== null) {
    const goal = data.yearGoals.find((item) => item.id === plan.year_goal_id)
    if (!goal) return notFound('연결할 1년 목표를')
    if (!overlapsYear(plan, goal.year)) {
      return {
        code: 'plan-outside-goal-year',
        message: `주간 계획이 1년 목표의 연도(${goal.year}년)와 겹치지 않습니다.`,
      }
    }
  }

  const outside = data.tasks.filter(
    (task) => task.weekly_plan_id === plan.id && !isInPeriod(task.date, plan),
  ).length
  if (outside > 0) {
    return {
      code: 'plan-excludes-tasks',
      message: `연결된 할 일 ${outside}개가 새 기간을 벗어납니다.`,
    }
  }
  return null
}

export function createWeeklyPlan(id: string, input: WeeklyPlanInput): Operation {
  return (data) => {
    if (!isDateString(input.date)) return fail(invalidDate)
    const plan: WeeklyPlan = {
      id,
      title: input.title.trim(),
      ...weekOf(input.date),
      year_goal_id: input.year_goal_id,
    }
    const error = checkWeeklyPlan(data, plan)
    return error ? fail(error) : succeed({ ...data, weeklyPlans: [...data.weeklyPlans, plan] })
  }
}

export function updateWeeklyPlan(id: string, changes: Partial<WeeklyPlanInput>): Operation {
  return (data) => {
    const current = data.weeklyPlans.find((item) => item.id === id)
    if (!current) return fail(notFound('주간 계획을'))
    const { date = current.start_date, title = current.title, year_goal_id = current.year_goal_id } =
      changes
    if (!isDateString(date)) return fail(invalidDate)
    const plan: WeeklyPlan = { id, title: title.trim(), ...weekOf(date), year_goal_id }
    const error = checkWeeklyPlan(data, plan)
    return error
      ? fail(error)
      : succeed({ ...data, weeklyPlans: replaceById(data.weeklyPlans, plan) })
  }
}

/** 연결된 할 일은 남기고 연결만 해제한다. */
export function deleteWeeklyPlan(id: string): Operation {
  return (data) => {
    if (!data.weeklyPlans.some((item) => item.id === id)) return fail(notFound('주간 계획을'))
    return succeed({
      ...data,
      weeklyPlans: data.weeklyPlans.filter((item) => item.id !== id),
      tasks: data.tasks.map((task) =>
        task.weekly_plan_id === id ? { ...task, weekly_plan_id: null } : task,
      ),
    })
  }
}

// 1년 목표

export interface YearGoalInput {
  title: string
  year: number
}

export function isYear(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1000 && value <= 9999
}

function checkYearGoal(data: AppData, goal: YearGoal): RuleError | null {
  if (goal.title === '') return emptyTitle
  if (!isYear(goal.year)) {
    return { code: 'invalid-year', message: '연도를 네 자리 숫자로 입력해 주세요.' }
  }
  const outside = data.weeklyPlans.filter(
    (plan) => plan.year_goal_id === goal.id && !overlapsYear(plan, goal.year),
  ).length
  if (outside > 0) {
    return {
      code: 'goal-excludes-plans',
      message: `연결된 주간 계획 ${outside}개가 ${goal.year}년과 겹치지 않습니다.`,
    }
  }
  return null
}

export function createYearGoal(id: string, input: YearGoalInput): Operation {
  return (data) => {
    const goal: YearGoal = { id, title: input.title.trim(), year: input.year }
    const error = checkYearGoal(data, goal)
    return error ? fail(error) : succeed({ ...data, yearGoals: [...data.yearGoals, goal] })
  }
}

export function updateYearGoal(id: string, changes: Partial<YearGoalInput>): Operation {
  return (data) => {
    const current = data.yearGoals.find((item) => item.id === id)
    if (!current) return fail(notFound('1년 목표를'))
    const { title = current.title, year = current.year } = changes
    const goal: YearGoal = { id, title: title.trim(), year }
    const error = checkYearGoal(data, goal)
    return error ? fail(error) : succeed({ ...data, yearGoals: replaceById(data.yearGoals, goal) })
  }
}

/** 연결된 주간 계획은 남기고 연결만 해제한다. */
export function deleteYearGoal(id: string): Operation {
  return (data) => {
    if (!data.yearGoals.some((item) => item.id === id)) return fail(notFound('1년 목표를'))
    return succeed({
      ...data,
      yearGoals: data.yearGoals.filter((item) => item.id !== id),
      weeklyPlans: data.weeklyPlans.map((plan) =>
        plan.year_goal_id === id ? { ...plan, year_goal_id: null } : plan,
      ),
    })
  }
}
