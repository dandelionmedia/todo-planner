import { useId, useState } from 'react'
import { formatPeriod, weekOf } from '../../domain/dates.ts'
import { createWeeklyPlan } from '../../domain/operations.ts'
import type { DateString, Task, WeeklyPlan } from '../../domain/types.ts'
import type { Store } from '../../state/store.ts'
import WeeklyPlanCard from './WeeklyPlanCard.tsx'
import WeeklyPlanForm from './WeeklyPlanForm.tsx'

interface Props {
  /** 이 날짜가 속한 주의 계획을 보여 준다 */
  date: DateString
  plans: WeeklyPlan[]
  tasks: Task[]
  run: Store['run']
  onShowTasks: (planId: string) => void
  onCreated: (date: DateString) => void
}

function WeeklyPlans({ date, plans, tasks, run, onShowTasks, onCreated }: Props) {
  const id = useId()
  const [adding, setAdding] = useState(false)
  const week = weekOf(date)
  const visible = plans.filter((plan) => plan.start_date === week.start_date)

  return (
    <section className="weekly-plans" aria-labelledby={id}>
      <div className="section-header">
        <div>
          <h2 id={id}>주간 계획</h2>
          <p className="hint">{formatPeriod(week)}</p>
        </div>
        {!adding && (
          <button type="button" onClick={() => setAdding(true)}>
            주간 계획 추가
          </button>
        )}
      </div>
      {adding && (
        <WeeklyPlanForm
          label="주간 계획 추가"
          submitLabel="추가"
          defaultDate={date}
          onCancel={() => setAdding(false)}
          onSubmit={async (values) => {
            const result = await run(
              createWeeklyPlan(crypto.randomUUID(), { ...values, year_goal_id: null }),
            )
            if (result.ok) {
              setAdding(false)
              onCreated(values.date)
            }
            return result
          }}
        />
      )}
      {visible.length === 0 ? (
        <p className="empty">이 주의 계획이 없습니다.</p>
      ) : (
        <ul className="plan-list">
          {visible.map((plan) => (
            <WeeklyPlanCard
              key={plan.id}
              plan={plan}
              tasks={tasks}
              run={run}
              onShowTasks={() => onShowTasks(plan.id)}
            />
          ))}
        </ul>
      )}
    </section>
  )
}

export default WeeklyPlans
