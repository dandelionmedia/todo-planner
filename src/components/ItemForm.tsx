import { useId, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import type { RuleErrorCode } from '../domain/operations.ts'
import { isStorageError } from '../state/store.ts'
import type { RunResult } from '../state/store.ts'

/** 오류가 해당 입력칸에서 났으면 접근성 속성을 돌려준다. */
export type InvalidProps = (...codes: RuleErrorCode[]) => {
  'aria-invalid': boolean
  'aria-describedby': string | undefined
}

interface Props {
  label: string
  submitLabel: string
  initialTitle?: string
  onSubmit: (title: string) => Promise<RunResult>
  onCancel?: () => void
  /** 제목 다음에 오는 입력칸 */
  children: (invalid: InvalidProps) => ReactNode
}

/** 할 일과 주간 계획 폼이 함께 쓰는 제목, 오류 표시, 버튼 */
function ItemForm({ label, submitLabel, initialTitle = '', onSubmit, onCancel, children }: Props) {
  const id = useId()
  const [title, setTitle] = useState(initialTitle)
  const [error, setError] = useState<{ code: string; message: string } | null>(null)

  const invalid: InvalidProps = (...codes) => {
    const matches = codes.some((code) => code === error?.code)
    return {
      'aria-invalid': matches,
      'aria-describedby': matches ? `${id}-error` : undefined,
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const result = await onSubmit(title)
    if (result.ok) {
      setTitle(initialTitle)
      setError(null)
    } else {
      // 실패하면 입력한 내용을 그대로 둔다. 저장소 오류는 ErrorNotice가 알린다.
      setError(isStorageError(result.error) ? null : result.error)
    }
  }

  return (
    <form
      className="item-form"
      aria-label={label}
      noValidate
      onChange={() => setError(null)}
      onSubmit={handleSubmit}
    >
      <div className="field grow">
        <label htmlFor={`${id}-title`}>제목</label>
        <input
          id={`${id}-title`}
          value={title}
          autoComplete="off"
          onChange={(event) => setTitle(event.target.value)}
          {...invalid('empty-title')}
        />
      </div>
      {children(invalid)}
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
      {error && (
        <p id={`${id}-error`} className="field-error" role="alert">
          {error.message}
        </p>
      )}
    </form>
  )
}

export default ItemForm
