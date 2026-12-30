export const yen = (amount: number) => `¥${amount.toLocaleString('ja-JP')}`

/** 入力欄の文字を数値にする。全角数字と桁区切りも受け付け、数値でなければ null */
export function parseAmount(text: string): number | null {
  const cleaned = text.normalize('NFKC').replace(/[,¥\s]/g, '')
  return /^-?\d+(\.\d+)?$/.test(cleaned) ? Number(cleaned) : null
}
