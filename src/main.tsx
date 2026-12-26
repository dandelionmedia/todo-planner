import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { createStore } from './state/store.ts'
import { createLocalStorage } from './storage/storage.ts'

// 브라우저 설정으로 localStorage가 막혀 있으면 접근만 해도 오류가 난다.
// 읽고 쓸 때 접근해야 앱이 멈추지 않고 오류를 표시할 수 있다.
const browserStorage = {
  getItem: (key: string) => window.localStorage.getItem(key),
  setItem: (key: string, value: string) => window.localStorage.setItem(key, value),
}

const store = createStore(createLocalStorage(browserStorage, window))

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App store={store} />
  </StrictMode>,
)
