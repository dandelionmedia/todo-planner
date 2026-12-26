import { useId, useState } from 'react'
import {
  addDays,
  formatDate,
  formatPeriod,
  isDateString,
  isInPeriod,
  today,
  weekOf,
} from '../../domain/dates.ts'
import { createTask } from '../../domain/operations.ts'
import type { AppData } from '../../domain/types.ts'
import type { Store } from '../../state/store.ts'
import { statuses } from '../tasks/status.ts'
import TaskCard from '../tasks/TaskCard.tsx'
import TaskForm from '../tasks/TaskForm.tsx'
import WeeklyPlans from '../weekly-plans/WeeklyPlans.tsx'

function Board({ data, run }: { data: AppData; run: Store['run'] }) {
  const id = useId()
  const [date, setDate] = useState(() => today())
  const [planId, setPlanId] = useState<string | null>(null)

  const plans = data.weeklyPlans
  const plansByRecent = plans.toSorted((a, b) => b.start_date.localeCompare(a.start_date))
  // 보고 있던 계획이 삭제되면 날짜별 보기로 돌아간다
  const plan = plans.find((item) => item.id === planId) ?? null

  const visible = plan
    ? data.tasks
        .filter((task) => task.weekly_plan_id === plan.id)
        .toSorted((a, b) => a.date.localeCompare(b.date))
    : data.tasks.filter((task) => task.date === date)

  // 주간 계획별 보기에서 새 할 일의 날짜는 그 계획의 기간 안에서 고른다
  const formDate = !plan || isInPeriod(date, plan) ? date : plan.start_date

  function showDate(next: string) {
    setPlanId(null)
    setDate(next)
  }

  function showPlans() {
    const inThisWeek = plans.find((item) => isInPeriod(date, item))
    setPlanId((inThisWeek ?? plansByRecent[0]).id)
  }

  return (
    <>
      <div className="section-header">
        <h2>{plan ? plan.title : formatDate(date)}</h2>
        <fieldset className="view-switch">
          <legend className="visually-hidden">보기 방식</legend>
          <label>
            <input
              type="radio"
              name={`${id}-view`}
              checked={!plan}
              onChange={() => setPlanId(null)}
            />
            날짜별
          </label>
          <label>
            <input
              type="radio"
              name={`${id}-view`}
              checked={plan !== null}
              disabled={plans.length === 0}
              onChange={showPlans}
            />
            주간 계획별
          </label>
        </fieldset>
        {plan ? (
          <select
            className="plan-select"
            aria-label="보드 주간 계획"
            value={plan.id}
            onChange={(event) => setPlanId(event.target.value)}
          >
            {plansByRecent.map((item) => (
              <option key={item.id} value={item.id}>
                {item.title} ({formatPeriod(item)})
              </option>
            ))}
          </select>
        ) : (
          <div className="date-nav">
            <button type="button" aria-label="이전 날" onClick={() => setDate(addDays(date, -1))}>
              ‹
            </button>
            <input
              type="date"
              aria-label="보드 날짜"
              value={date}
              onChange={(event) => {
                // 날짜를 지우면 빈 값이 온다
                if (isDateString(event.target.value)) setDate(event.target.value)
              }}
            />
            <button type="button" aria-label="다음 날" onClick={() => setDate(addDays(date, 1))}>
              ›
            </button>
            <button type="button" onClick={() => setDate(today())}>
              오늘
            </button>
          </div>
        )}
      </div>

      <WeeklyPlans
        date={formDate}
        plans={plans}
        tasks={data.tasks}
        run={run}
        onShowTasks={setPlanId}
        onCreated={(created) => {
          // 다른 주에 만들어도 방금 만든 계획이 보이게 한다
          if (weekOf(created).start_date !== weekOf(formDate).start_date) showDate(created)
        }}
      />

      <TaskForm
        label="할 일 추가"
        submitLabel="추가"
        plans={plans}
        defaultDate={formDate}
        defaultPlanId={plan?.id ?? null}
        onSubmit={async (values) => {
          const result = await run(createTask(crypto.randomUUID(), values))
          // 보고 있는 곳과 다른 곳에 추가해도 방금 만든 할 일이 보이게 한다
          if (result.ok && (!plan || values.weekly_plan_id !== plan.id)) showDate(values.date)
          return result
        }}
      />

      <div className="board">
        {statuses.map(({ value, label }) => {
          const column = visible.filter((task) => task.status === value)
          return (
            <section key={value} className={`column ${value}`} aria-labelledby={`${id}-${value}`}>
              <h3 id={`${id}-${value}`}>
                {label} <span className="count">{column.length}</span>
              </h3>
              {column.length === 0 ? (
                <p className="empty">할 일이 없습니다.</p>
              ) : (
                <ul>
                  {column.map((task) => (
                    <TaskCard
                      key={task.id}
                      task={task}
                      plans={plans}
                      showDate={plan !== null}
                      run={run}
                    />
                  ))}
                </ul>
              )}
            </section>
          )
        })}
      </div>
    </>
  )
}

export default Board
