import { useId, useState } from 'react'
import type { FormEvent } from 'react'
import type { DateString } from '../../domain/types.ts'
import type { RunResult } from '../../state/store.ts'

export interface TaskFormValues {
  title: string
  date: DateString
}

interface Props {
  label: string
  submitLabel: string
  initialTitle?: string
  /** 사용자가 날짜를 직접 고르기 전까지 이 값을 따라간다. */
  defaultDate: DateString
  onSubmit: (values: TaskFormValues) => Promise<RunResult>
  onCancel?: () => void
}

function TaskForm({
  label,
  submitLabel,
  initialTitle = '',
  defaultDate,
  onSubmit,
  onCancel,
}: Props) {
  const id = useId()
  const [title, setTitle] = useState(initialTitle)
  const [pickedDate, setPickedDate] = useState<DateString | null>(null)
  const [error, setError] = useState<{ code: string; message: string } | null>(null)
  const date = pickedDate ?? defaultDate

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const result = await onSubmit({ title, date })
    if (result.ok) {
      setTitle(initialTitle)
      setPickedDate(null)
      setError(null)
    } else {
      // 실패하면 입력한 내용을 그대로 둔다
      setError(result.error)
    }
  }

  // 저장소 오류는 화면 위쪽의 ErrorNotice가 알린다
  const titleError = error?.code === 'empty-title'
  const dateError = error?.code === 'invalid-date'
  const showError = error !== null && !error.code.endsWith('-failed') && error.code !== 'corrupt-data'

  return (
    <form className="task-form" aria-label={label} noValidate onSubmit={handleSubmit}>
      <div className="field grow">
        <label htmlFor={`${id}-title`}>제목</label>
        <input
          id={`${id}-title`}
          value={title}
          autoComplete="off"
          aria-invalid={titleError}
          aria-describedby={titleError ? `${id}-error` : undefined}
          onChange={(event) => {
            setTitle(event.target.value)
            setError(null)
          }}
        />
      </div>
      <div className="field">
        <label htmlFor={`${id}-date`}>날짜</label>
        <input
          id={`${id}-date`}
          type="date"
          value={date}
          aria-invalid={dateError}
          aria-describedby={dateError ? `${id}-error` : undefined}
          onChange={(event) => {
            setPickedDate(event.target.value)
            setError(null)
          }}
        />
      </div>
      <div className="actions">
        {onCancel && (
          <button type="button" onClick={onCancel}>
            취소
          </button>
        )}
        <button type="submit" className="primary">
          {submitLabel}
        </button>
      </div>
      {showError && (
        <p id={`${id}-error`} className="field-error" role="alert">
          {error.message}
        </p>
      )}
    </form>
  )
}

export default TaskForm
