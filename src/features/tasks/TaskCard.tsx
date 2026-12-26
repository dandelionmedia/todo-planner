import { useState } from 'react'
import ConfirmDialog from '../../components/ConfirmDialog.tsx'
import { formatDate } from '../../domain/dates.ts'
import { deleteTask, updateTask } from '../../domain/operations.ts'
import type { Task, TaskStatus, WeeklyPlan } from '../../domain/types.ts'
import type { Store } from '../../state/store.ts'
import { statuses } from './status.ts'
import TaskForm from './TaskForm.tsx'

interface Props {
  task: Task
  plans: WeeklyPlan[]
  /** 여러 날짜의 할 일이 섞여 있을 때 켠다 */
  showDate: boolean
  run: Store['run']
}

function TaskCard({ task, plans, showDate, run }: Props) {
  const [mode, setMode] = useState<'view' | 'edit' | 'delete'>('view')
  const close = () => setMode('view')
  const plan = plans.find((item) => item.id === task.weekly_plan_id)

  if (mode === 'edit') {
    return (
      <li className="card">
        <TaskForm
          label={`${task.title} 수정`}
          submitLabel="저장"
          plans={plans}
          initialTitle={task.title}
          defaultDate={task.date}
          defaultPlanId={task.weekly_plan_id}
          onCancel={close}
          onSubmit={async (values) => {
            const result = await run(updateTask(task.id, values))
            if (result.ok) close()
            return result
          }}
        />
      </li>
    )
  }

  return (
    <li className="card">
      <p className="card-title">{task.title}</p>
      {showDate && <p className="card-meta">{formatDate(task.date)}</p>}
      {plan && <p className="card-meta">주간 계획: {plan.title}</p>}
      <div className="card-controls">
        <select
          aria-label={`${task.title} 상태`}
          value={task.status}
          onChange={(event) =>
            void run(updateTask(task.id, { status: event.target.value as TaskStatus }))
          }
        >
          {statuses.map(({ value, label }) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <button type="button" aria-label={`${task.title} 수정`} onClick={() => setMode('edit')}>
          수정
        </button>
        <button type="button" aria-label={`${task.title} 삭제`} onClick={() => setMode('delete')}>
          삭제
        </button>
      </div>
      {mode === 'delete' && (
        <ConfirmDialog
          title="할 일을 삭제할까요?"
          message={`‘${task.title}’ 할 일을 삭제하면 되돌릴 수 없습니다.`}
          confirmLabel="삭제"
          onCancel={close}
          onConfirm={() => {
            close()
            void run(deleteTask(task.id))
          }}
        />
      )}
    </li>
  )
}

export default TaskCard
