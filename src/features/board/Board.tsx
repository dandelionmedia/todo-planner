import { useId, useState } from 'react'
import { addDays, formatDate, isDateString, today } from '../../domain/dates.ts'
import { createTask } from '../../domain/operations.ts'
import type { Task } from '../../domain/types.ts'
import type { Store } from '../../state/store.ts'
import { statuses } from '../tasks/status.ts'
import TaskCard from '../tasks/TaskCard.tsx'
import TaskForm from '../tasks/TaskForm.tsx'

function Board({ tasks, run }: { tasks: Task[]; run: Store['run'] }) {
  const id = useId()
  const [date, setDate] = useState(() => today())
  const visible = tasks.filter((task) => task.date === date)

  return (
    <>
      <TaskForm
        label="할 일 추가"
        submitLabel="추가"
        defaultDate={date}
        onSubmit={async (values) => {
          const result = await run(
            createTask(crypto.randomUUID(), { ...values, weekly_plan_id: null }),
          )
          // 다른 날짜로 추가해도 방금 만든 할 일이 보이게 한다
          if (result.ok) setDate(values.date)
          return result
        }}
      />

      <div className="board-header">
        <h2>{formatDate(date)}</h2>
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
      </div>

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
                    <TaskCard key={task.id} task={task} run={run} />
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
