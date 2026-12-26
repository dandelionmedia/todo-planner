interface Props {
  message: string
  onRetry?: () => void
}

function ErrorNotice({ message, onRetry }: Props) {
  return (
    <div className="error-notice" role="alert">
      <p>{message}</p>
      {onRetry && (
        <button type="button" onClick={onRetry}>
          다시 읽기
        </button>
      )}
    </div>
  )
}

export default ErrorNotice
