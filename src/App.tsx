import ErrorNotice from './components/ErrorNotice.tsx'
import Board from './features/board/Board.tsx'
import type { Store } from './state/store.ts'
import { useStoreState } from './state/useStoreState.ts'

function App({ store }: { store: Store }) {
  const { status, data, error } = useStoreState(store)
  // 읽지 못했을 때 빈 보드를 보여 주면 할 일이 사라진 것처럼 보인다
  const unreadable = error !== null && error.code !== 'save-failed'

  return (
    <main>
      <h1>할 일 관리</h1>
      {error && (
        <ErrorNotice
          message={error.message}
          onRetry={unreadable ? () => void store.reload() : undefined}
        />
      )}
      {status === 'loading' && <p>불러오는 중입니다.</p>}
      {status === 'ready' && !unreadable && <Board tasks={data.tasks} run={store.run} />}
    </main>
  )
}

export default App
