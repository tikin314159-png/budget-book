import type { Transaction } from './finance'

/** freee「取引インポート」形式の列。並び順も含めて変更しないこと */
export const FREEE_COLUMNS = [
  '収支区分',
  '管理番号',
  '発生日',
  '決済期日',
  '取引先',
  '勘定科目',
  '税区分',
  '金額',
  '税計算区分',
  '税額',
  '備考',
  '品目',
  '部門',
  'メモタグ（複数指定可、カンマ区切り）',
  'セグメント1',
  'セグメント2',
  'セグメント3',
  '決済日',
  '決済口座',
  '決済金額',
] as const

type FreeeRow = Partial<Record<(typeof FREEE_COLUMNS)[number], string>>

const quote = (value: string) => (/[",\r\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value)

/**
 * 決済日・決済口座・決済金額は空欄（未決済）にする。
 * 決済口座は freee に登録した口座名と一致させる必要があるためで、決済手段は備考に残す。
 */
function toRow(item: Transaction): FreeeRow {
  const isIncome = item.type === 'income'
  return {
    収支区分: isIncome ? '収入' : '支出',
    発生日: item.date.replaceAll('-', '/'),
    取引先: item.merchant,
    勘定科目: isIncome ? '売上高' : item.category,
    税区分: isIncome ? '課税売上 10%' : '課税仕入 10%',
    金額: String(item.amount),
    税計算区分: '内税',
    備考: [item.method, item.memo].filter(Boolean).join(' / '),
  }
}

/** Excel でも文字化けしないよう、先頭に BOM を付ける */
export function toFreeeCsv(items: readonly Transaction[]): string {
  const rows = [...items]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map(toRow)
    .map((row) => FREEE_COLUMNS.map((column) => quote(row[column] ?? '')))
  return `\uFEFF${[FREEE_COLUMNS, ...rows].map((cells) => cells.join(',')).join('\r\n')}\r\n`
}
