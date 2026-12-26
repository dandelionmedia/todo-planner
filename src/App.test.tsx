import { renderToString } from 'react-dom/server'
import { expect, test } from 'vitest'
import App from './App.tsx'
import { emptyData } from './domain/types.ts'
import { createStore } from './state/store.ts'

test('데이터를 읽기 전에도 앱 제목을 렌더링한다', () => {
  const store = createStore({
    load: async () => emptyData,
    save: async () => {},
    subscribe: () => () => {},
  })
  expect(renderToString(<App store={store} />)).toContain('할 일 관리')
})
