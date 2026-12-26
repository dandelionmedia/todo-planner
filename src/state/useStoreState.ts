import { useSyncExternalStore } from 'react'
import type { Store, StoreState } from './store.ts'

export function useStoreState(store: Store): StoreState {
  return useSyncExternalStore(store.subscribe, store.getState, store.getState)
}
