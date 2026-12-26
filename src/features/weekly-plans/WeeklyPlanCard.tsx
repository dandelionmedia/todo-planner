import { useState } from 'react'
import ConfirmDialog from '../../components/ConfirmDialog.tsx'
import { formatPeriod } from '../../domain/dates.ts'
import { deleteWeeklyPlan, updateWeeklyPlan } from '../../domain/operations.ts'
import { weeklyProgress } from '../../domain/progress.ts'
import type { Task, WeeklyPlan } from '../../domain/types.ts'
import type { Store } from '../../state/store.ts'
import WeeklyPlanForm from './WeeklyPlanForm.tsx'

interface Props {
  plan: WeeklyPlan
  tasks: Task[]
  run: Store['run']
  onShowTasks: () => void
}

function WeeklyPlanCard({ plan, tasks, run, onShowTasks }: Props) {
  const [mode, setMode] = useState<'view' | 'edit' | 'delete'>('view')
  const close = () => setMode('view')

  if (mode === 'edit') {
    return (
      <li className="card">
        <WeeklyPlanForm
          label={`${plan.title} 수정`}
          submitLabel="저장"
          initialTitle={plan.title}
          defaultDate={plan.start_date}
          onCancel={close}
          onSubmit={async (values) => {
            const result = await run(updateWeeklyPlan(plan.id, values))
            if (result.ok) close()
            return result
          }}
        />
      </li>
    )
  }

  const linked = tasks.filter((task) => task.weekly_plan_id === plan.id)
  const done = linked.filter((task) => task.status === 'done').length
  const progress = weeklyProgress(tasks, plan.id)

  return (
    <li className="card">
      <p className="card-title">{plan.title}</p>
      <p className="card-meta">{formatPeriod(plan)}</p>
      <div className="progress">
        <progress aria-label={`${plan.title} 진행률`} value={progress} max={100} />
        <strong>{progress}%</strong>
        <span className="card-meta">
          {linked.length === 0 ? '연결된 할 일 없음' : `${linked.length}개 중 ${done}개 완료`}
        </span>
      </div>
      <div className="card-controls">
        <button type="button" aria-label={`${plan.title} 할 일 보기`} onClick={onShowTasks}>
          할 일 보기
        </button>
        <button type="button" aria-label={`${plan.title} 수정`} onClick={() => setMode('edit')}>
          수정
        </button>
        <button type="button" aria-label={`${plan.title} 삭제`} onClick={() => setMode('delete')}>
          삭제
        </button>
      </div>
      {mode === 'delete' && (
        <ConfirmDialog
          title="주간 계획을 삭제할까요?"
          message={
            linked.length === 0
              ? `‘${plan.title}’ 계획을 삭제하면 되돌릴 수 없습니다.`
              : `‘${plan.title}’ 계획을 삭제하면 되돌릴 수 없습니다. 연결된 할 일 ${linked.length}개는 삭제되지 않고 연결만 해제됩니다.`
          }
          confirmLabel="삭제"
          onCancel={close}
          onConfirm={() => {
            close()
            void run(deleteWeeklyPlan(plan.id))
          }}
        />
      )}
    </li>
  )
}

export default WeeklyPlanCard
