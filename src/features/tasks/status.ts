import type { TaskStatus } from '../../domain/types.ts'

/** 보드의 열 순서이자 상태 메뉴의 순서 */
export const statuses: readonly { value: TaskStatus; label: string }[] = [
  { value: 'todo', label: '시작 전' },
  { value: 'doing', label: '진행 중' },
  { value: 'done', label: '완료' },
]
