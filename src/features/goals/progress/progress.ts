/** KPIとタスクに共通する「測り方」と進み具合 */
export const PROGRESS_TYPES = ['check', 'count', 'number'] as const
export type ProgressType = (typeof PROGRESS_TYPES)[number]

export interface Progress {
  type: ProgressType
  /** チェック型は 0（未完了）か 1 以上（完了） */
  current: number
  /** チェック型は常に 1 */
  target: number
  /** 回・円など。チェック型は空文字 */
  unit: string
}

export const isAchieved = ({ current, target }: Progress) => current >= target

/** 複数の進み具合の平均（0〜100の整数）。達成していないものを100%と見せないよう切り捨てる */
export function averagePercent(items: readonly Progress[]): number {
  if (items.length === 0) return 0
  const total = items.reduce((sum, { current, target }) => sum + Math.min(1, Math.max(0, current / target)), 0)
  return Math.floor((total / items.length) * 100 + 1e-9)
}

/** 全角数字・桁区切りも受け付ける。数値として読めなければ null */
export function parseAmount(text: string): number | null {
  const normalized = text.normalize('NFKC').replace(/[,\s]/g, '')
  if (!/^-?\d+(\.\d*)?$/.test(normalized)) return null
  const amount = Number(normalized)
  return Number.isFinite(amount) ? amount : null
}

export const formatAmount = (amount: number) => amount.toLocaleString('ja-JP', { maximumFractionDigits: 10 })

export function formatProgress(progress: Progress): string {
  if (progress.type === 'check') return isAchieved(progress) ? '完了' : '未完了'
  return `${formatAmount(progress.current)} / ${formatAmount(progress.target)}${progress.unit}`
}

/** 入力内容から進み具合を作る。目標や現在値が正しくなければ null */
export function buildProgress(
  type: ProgressType,
  current: number | null,
  targetText: string,
  unit: string,
): Progress | null {
  if (current === null) return null
  if (type === 'check') return { type, current, target: 1, unit: '' }
  const target = parseAmount(targetText)
  if (target === null || target <= 0) return null
  if (type === 'count' && (!Number.isInteger(target) || current < 0)) return null
  return { type, current, target, unit: unit.trim() }
}

export function isProgress(value: Progress): boolean {
  return (
    PROGRESS_TYPES.includes(value.type) &&
    Number.isFinite(value.current) &&
    Number.isFinite(value.target) &&
    value.target > 0 &&
    typeof value.unit === 'string'
  )
}
