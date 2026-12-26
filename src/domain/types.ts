export type TaskStatus = 'todo' | 'doing' | 'done'

/** 모든 날짜는 사용자의 현지 날짜를 나타내는 `YYYY-MM-DD` 문자열이다. */
export type DateString = string

export interface YearGoal {
  id: string
  title: string
  year: number
}

export interface WeeklyPlan {
  id: string
  title: string
  /** 월요일 */
  start_date: DateString
  /** 일요일 */
  end_date: DateString
  year_goal_id: string | null
}

export interface Task {
  id: string
  title: string
  date: DateString
  status: TaskStatus
  weekly_plan_id: string | null
}

export interface AppData {
  version: 1
  yearGoals: YearGoal[]
  weeklyPlans: WeeklyPlan[]
  tasks: Task[]
}

export const emptyData: AppData = {
  version: 1,
  yearGoals: [],
  weeklyPlans: [],
  tasks: [],
}
