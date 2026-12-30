import type { ProgressType } from './progress'

export const PROGRESS_TYPE_LABELS: Record<ProgressType, string> = {
  check: 'チェック型',
  count: 'カウント型',
  number: '数値型',
}

export const PROGRESS_TYPE_NOTES: Record<ProgressType, string> = {
  check: '0 / 1',
  count: '0 / 3',
  number: '0 / 2000',
}

/** 新しく作るときの目標と単位の初期値 */
export const INITIAL_TARGETS: Record<ProgressType, { target: string; unit: string }> = {
  check: { target: '', unit: '' },
  count: { target: '3', unit: '回' },
  number: { target: '2000', unit: '' },
}
