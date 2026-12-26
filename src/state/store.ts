import type { Operation, RuleError } from '../domain/operations.ts'
import { emptyData } from '../domain/types.ts'
import type { AppData } from '../domain/types.ts'
import { CorruptDataError } from '../storage/storage.ts'
import type { AppStorage } from '../storage/storage.ts'

export interface StorageError {
  code: 'corrupt-data' | 'load-failed' | 'save-failed'
  message: string
}

/** 저장소 오류는 화면 전체에 알리고, 규칙 위반은 입력한 자리에 표시한다. */
export function isStorageError(error: RuleError | StorageError): error is StorageError {
  return (
    error.code === 'corrupt-data' || error.code === 'load-failed' || error.code === 'save-failed'
  )
}

export interface StoreState {
  /** 첫 읽기가 끝나기 전에는 `loading` */
  status: 'loading' | 'ready'
  data: AppData
  /** 저장소 오류. 규칙 위반은 `run`의 결과로만 돌려준다. */
  error: StorageError | null
}

export type RunResult = { ok: true } | { ok: false; error: RuleError | StorageError }

export interface Store {
  getState(): StoreState
  subscribe(listener: () => void): () => void
  /** 변경을 요청한 순서대로 하나씩 처리한다. */
  run(operation: Operation): Promise<RunResult>
  /** 저장소에서 다시 읽는다. */
  reload(): Promise<void>
  dispose(): void
}

function toLoadError(error: unknown): StorageError {
  return error instanceof CorruptDataError
    ? {
        code: 'corrupt-data',
        message: '저장된 데이터가 손상되어 읽을 수 없습니다. 원본은 그대로 두었습니다.',
      }
    : { code: 'load-failed', message: '저장된 데이터를 읽지 못했습니다.' }
}

export function createStore(storage: AppStorage): Store {
  let state: StoreState = { status: 'loading', data: emptyData, error: null }
  const listeners = new Set<() => void>()
  let queue: Promise<unknown> = Promise.resolve()

  function setState(next: StoreState) {
    state = next
    for (const listener of listeners) listener()
  }

  // 앞의 작업이 끝나야 다음 작업을 시작한다. 그래서 실패한 변경을 되돌려도 뒤의 변경이 지워지지 않는다.
  function enqueue<T>(job: () => Promise<T>): Promise<T> {
    const result = queue.then(job)
    queue = result.catch(() => undefined)
    return result
  }

  /** 읽지 못하면 화면의 데이터는 유지하고 오류만 알린다. */
  async function load(): Promise<{ ok: true; data: AppData } | { ok: false; error: StorageError }> {
    try {
      return { ok: true, data: await storage.load() }
    } catch (cause) {
      const error = toLoadError(cause)
      setState({ ...state, status: 'ready', error })
      return { ok: false, error }
    }
  }

  const reload = () =>
    enqueue(async () => {
      const loaded = await load()
      if (loaded.ok) setState({ status: 'ready', data: loaded.data, error: null })
    })

  const unsubscribeStorage = storage.subscribe(() => void reload())
  void reload()

  return {
    getState: () => state,
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    run: (operation) =>
      enqueue(async (): Promise<RunResult> => {
        // 다른 탭의 변경을 덮어쓰지 않도록 항상 최신 데이터에서 시작한다.
        // 읽지 못하면 저장하지 않으므로 손상된 원본이 남는다.
        const loaded = await load()
        if (!loaded.ok) return loaded
        const previous = loaded.data

        const result = operation(previous)
        if (!result.ok) {
          setState({ status: 'ready', data: previous, error: null })
          return result
        }

        setState({ status: 'ready', data: result.data, error: null })
        try {
          await storage.save(result.data)
          return { ok: true }
        } catch {
          const error: StorageError = {
            code: 'save-failed',
            message: '저장하지 못해 변경을 되돌렸습니다.',
          }
          setState({ status: 'ready', data: previous, error })
          return { ok: false, error }
        }
      }),
    reload,
    dispose() {
      unsubscribeStorage()
      listeners.clear()
    },
  }
}
