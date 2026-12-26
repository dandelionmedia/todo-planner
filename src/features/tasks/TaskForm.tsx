import { useId, useState } from 'react'
import ItemForm from '../../components/ItemForm.tsx'
import { isInPeriod } from '../../domain/dates.ts'
import type { TaskInput } from '../../domain/operations.ts'
import type { DateString, WeeklyPlan } from '../../domain/types.ts'
import type { RunResult } from '../../state/store.ts'

interface Props {
  label: string
  submitLabel: string
  plans: WeeklyPlan[]
  initialTitle?: string
  /** 사용자가 직접 고르기 전까지 아래 두 값을 따라간다. */
  defaultDate: DateString
  defaultPlanId: string | null
  onSubmit: (values: TaskInput) => Promise<RunResult>
  onCancel?: () => void
}

function TaskForm({ plans, defaultDate, defaultPlanId, onSubmit, ...formProps }: Props) {
  const id = useId()
  const [pickedDate, setPickedDate] = useState<DateString | null>(null)
  // null은 "연결 안 함"을 고른 것이고, undefined는 아직 고르지 않은 것이다
  const [pickedPlanId, setPickedPlanId] = useState<string | null | undefined>(undefined)

  const date = pickedDate ?? defaultDate
  const selected = plans.find(
    (plan) => plan.id === (pickedPlanId === undefined ? defaultPlanId : pickedPlanId),
  )
  // 날짜를 바꿔 기간을 벗어난 계획도 선택된 채로 남긴다. 연결을 몰래 해제하지 않고 저장할 때 알린다.
  const options = plans.filter((plan) => plan === selected || isInPeriod(date, plan))

  return (
    <ItemForm
      {...formProps}
      onSubmit={async (title) => {
        const result = await onSubmit({ title, date, weekly_plan_id: selected?.id ?? null })
        if (result.ok) {
          setPickedDate(null)
          setPickedPlanId(undefined)
        }
        return result
      }}
    >
      {(invalid) => (
        <>
          <div className="field">
            <label htmlFor={`${id}-date`}>날짜</label>
            <input
              id={`${id}-date`}
              type="date"
              value={date}
              onChange={(event) => setPickedDate(event.target.value)}
              {...invalid('invalid-date', 'task-outside-plan')}
            />
          </div>
          <div className="field">
            <label htmlFor={`${id}-plan`}>주간 계획</label>
            <select
              id={`${id}-plan`}
              value={selected?.id ?? ''}
              onChange={(event) => setPickedPlanId(event.target.value || null)}
              {...invalid('task-outside-plan')}
            >
              <option value="">연결 안 함</option>
              {options.map((plan) => (
                <option key={plan.id} value={plan.id}>
                  {plan.title}
                  {isInPeriod(date, plan) ? '' : ' (기간 벗어남)'}
                </option>
              ))}
            </select>
          </div>
        </>
      )}
    </ItemForm>
  )
}

export default TaskForm
