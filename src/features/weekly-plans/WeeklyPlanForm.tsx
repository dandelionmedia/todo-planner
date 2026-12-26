import { useId, useState } from 'react'
import ItemForm from '../../components/ItemForm.tsx'
import { formatPeriod, isDateString, weekOf } from '../../domain/dates.ts'
import type { DateString } from '../../domain/types.ts'
import type { RunResult } from '../../state/store.ts'

interface Props {
  label: string
  submitLabel: string
  initialTitle?: string
  defaultDate: DateString
  onSubmit: (values: { title: string; date: DateString }) => Promise<RunResult>
  onCancel: () => void
}

function WeeklyPlanForm({ defaultDate, onSubmit, ...formProps }: Props) {
  const id = useId()
  const [date, setDate] = useState(defaultDate)

  return (
    <ItemForm {...formProps} onSubmit={(title) => onSubmit({ title, date })}>
      {(invalid) => (
        <div className="field">
          <label htmlFor={`${id}-date`}>주에 속한 날짜</label>
          <input
            id={`${id}-date`}
            type="date"
            value={date}
            onChange={(event) => setDate(event.target.value)}
            {...invalid('invalid-date', 'plan-excludes-tasks', 'plan-outside-goal-year')}
          />
          {isDateString(date) && <p className="hint">{formatPeriod(weekOf(date))}</p>}
        </div>
      )}
    </ItemForm>
  )
}

export default WeeklyPlanForm
