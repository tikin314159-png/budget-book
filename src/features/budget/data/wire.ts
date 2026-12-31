import { isDateKey, toDateKey, type DateKey } from '../../../lib/date'
import { GasError } from '../../../lib/gas/gasClient'
import {
  normalizeDivision,
  PERSONAL,
  PERSONAL_INCOME,
  SALES,
  type Finance,
  type FixedCost,
  type Transaction,
  type UsdJpy,
  type Vocabulary,
} from './finance'

/** GAS（PortalApi.gs）との間でやり取りする形と、アプリ内の形を変換する */
export interface Snapshot {
  transactions: Transaction[]
  fixedCosts: FixedCost[]
  baseBalance: number | null
  usdJpy: UsdJpy | null
  syncedAt: string
  vocabulary: Vocabulary
  /** 日付や金額が読み取れず、表示から除いた明細の数 */
  skipped: number
}

type Row = Record<string, unknown>

const JA: Vocabulary = { expense: '支出', income: '収入', confirmed: '確認済', unconfirmed: '未確認' }
const EN: Vocabulary = { expense: 'expense', income: 'income', confirmed: 'confirmed', unconfirmed: 'unconfirmed' }

const matches = (raw: string, key: keyof Vocabulary) => raw.toLowerCase() === EN[key] || raw.startsWith(JA[key])

const toText = (value: unknown) => (value === null || value === undefined ? '' : String(value).trim())

function toNumber(value: unknown): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null
  const cleaned = toText(value).replace(/[,¥￥$\s]/g, '')
  return cleaned !== '' && Number.isFinite(Number(cleaned)) ? Number(cleaned) : null
}

/** シートの日付は、文字列のほか日時（ISO形式）で届くこともある */
function toDate(value: unknown): DateKey | null {
  const raw = toText(value)
  if (raw.includes('T')) {
    const date = new Date(raw)
    return Number.isNaN(date.getTime()) ? null : toDateKey(date)
  }
  const match = raw.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/)
  if (!match) return null
  const key = `${match[1]}-${match[2].padStart(2, '0')}-${match[3].padStart(2, '0')}`
  return isDateKey(key) ? key : null
}

const toBoolean = (value: unknown) => ['true', '1', 'on', '有効'].includes(toText(value).toLowerCase())

/** 届いた行で使われている表記を拾う。片方しか届いていなければ、もう片方も同じ言語にそろえる */
function vocabularyOf(raws: readonly string[], keys: readonly (keyof Vocabulary)[], current: Vocabulary) {
  const seen = raws.find((raw) => keys.some((key) => matches(raw, key)))
  const base = seen === undefined ? current : /^[a-z]/i.test(seen) ? EN : JA
  return Object.fromEntries(keys.map((key) => [key, raws.find((raw) => matches(raw, key)) ?? base[key]]))
}

function readTransaction(row: Row): Transaction | null {
  const id = toText(row.id)
  const date = toDate(row.date)
  const amount = toNumber(row.amount)
  if (!id || !date || amount === null) return null
  const type = toText(row.type)
  const division = normalizeDivision(toText(row.division)) || PERSONAL
  const isIncome = matches(type, 'income') || (type === '' && [SALES, PERSONAL_INCOME].includes(division))
  return {
    id,
    date,
    type: isIncome ? 'income' : 'expense',
    division,
    method: toText(row.method),
    amount,
    merchant: toText(row.merchant),
    category: toText(row.category),
    source: toText(row.source),
    confirmed: matches(toText(row.status), 'confirmed'),
    memo: toText(row.memo),
  }
}

function readFixedCost(row: Row): FixedCost {
  const id = toText(row.id)
  const isUsd = toText(row.currency).toUpperCase() === 'USD'
  const amountJpy = toNumber(row.amountJpy)
  const usdAmount = toNumber(row.usdAmount)
  const billingDay = toNumber(row.billingDay)
  // 固定費は一覧ごと送り返すため、読めない行を黙って除くとシートから消えてしまう
  if (!id || (isUsd ? usdAmount : amountJpy) === null || billingDay === null || billingDay < 1 || billingDay > 31) {
    const name = toText(row.name) || id || '名称なし'
    throw new GasError(`シートの固定費「${name}」を読み取れません。シートの内容を確認してください。`)
  }
  return {
    id,
    name: toText(row.name),
    division: normalizeDivision(toText(row.division)) || PERSONAL,
    method: toText(row.method),
    amountJpy: amountJpy ?? 0,
    billingDay: Math.trunc(billingDay),
    category: toText(row.category),
    enabled: toBoolean(row.enabled),
    memo: toText(row.memo),
    businessRatio: toNumber(row.businessRatio) ?? 0,
    currency: isUsd ? 'USD' : 'JPY',
    usdAmount,
    lastRate: toNumber(row.lastRate) || null,
    lastRateDate: toDate(row.lastRateDate),
  }
}

const isBlank = (row: Row) => Object.values(row).every((value) => value === false || toText(value) === '')

function toRows(value: unknown): Row[] {
  if (!Array.isArray(value) || value.some((row) => typeof row !== 'object' || row === null)) {
    throw new GasError('GASから届いた家計簿データの形式が正しくありません。')
  }
  return value.filter((row) => !isBlank(row))
}

export function readSnapshot(body: Row, current: Vocabulary): Snapshot {
  const rows = toRows(body.transactions)
  const transactions = rows.map(readTransaction).filter((item) => item !== null)
  const usdJpy = body.usdJpy as Row | null | undefined
  const rate = toNumber(usdJpy?.rate)
  return {
    transactions,
    fixedCosts: toRows(body.fixedCosts).map(readFixedCost),
    baseBalance: toNumber(body.baseBalance),
    usdJpy: rate !== null && rate > 0 ? { rate, date: toDate(usdJpy?.date) } : null,
    syncedAt: toText(body.syncedAt) || new Date().toISOString(),
    vocabulary: {
      ...current,
      ...vocabularyOf(rows.map((row) => toText(row.type)), ['expense', 'income'], current),
      ...vocabularyOf(rows.map((row) => toText(row.status)), ['confirmed', 'unconfirmed'], current),
    },
    skipped: rows.length - transactions.length,
  }
}

function writeTransaction({ confirmed, type, ...rest }: Transaction, vocabulary: Vocabulary) {
  return { ...rest, type: vocabulary[type], status: confirmed ? vocabulary.confirmed : vocabulary.unconfirmed }
}

/** 未送信の変更を syncFinance の payload にする。固定費は常に全件を送る */
export function toPayload({ transactions, fixedCosts, baseBalance, pending, vocabulary }: Finance) {
  const existing = new Set(transactions.map(({ id }) => id))
  return {
    upserts: transactions
      .filter(({ id }) => Object.hasOwn(pending.transactions, id))
      .map((item) => writeTransaction(item, vocabulary)),
    deletes: Object.keys(pending.transactions).filter((id) => !existing.has(id)),
    fixedCosts,
    baseBalance,
  }
}
