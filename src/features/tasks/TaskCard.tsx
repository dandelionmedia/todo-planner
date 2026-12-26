import { useState } from 'react'
import ConfirmDialog from '../../components/ConfirmDialog.tsx'
import { deleteTask, updateTask } from '../../domain/operations.ts'
import type { Task, TaskStatus } from '../../domain/types.ts'
import type { Store } from '../../state/store.ts'
import { statuses } from './status.ts'
import TaskForm from './TaskForm.tsx'

function TaskCard({ task, run }: { task: Task; run: Store['run'] }) {
  const [mode, setMode] = useState<'view' | 'edit' | 'delete'>('view')
  const close = () => setMode('view')

  if (mode === 'edit') {
    return (
      <li className="card">
        <TaskForm
          label={`${task.title} 수정`}
          submitLabel="저장"
          initialTitle={task.title}
          defaultDate={task.date}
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
