import { renderToString } from 'react-dom/server'
import { expect, test } from 'vitest'
import App from './App.tsx'

test('앱 제목을 렌더링한다', () => {
  expect(renderToString(<App />)).toContain('할 일 관리')
})
