import { isDateKey, type DateKey } from '../../../lib/date'

export const METHODS = ['PayPay', 'JCB', 'd払い', 'SMTBネット銀行', '現金'] as const

export const PERSONAL = '個人'
export const BUSINESS = 'PlateMark経費'
export const SALES = 'PlateMark売上'
export const PERSONAL_INCOME = '個人収入'

/** 屋号変更前の区分名（REFUGIA経費・REFUGIA売上）を今の名前に直す。それ以外はそのまま返す */
export const normalizeDivision = (division: string): string => division.replace(/^REFUGIA\s*(?=経費|売上)/i, 'PlateMark')

export type TransactionType = 'expense' | 'income'

export const DIVISIONS: Record<TransactionType, readonly string[]> = {
  expense: [PERSONAL, BUSINESS],
  income: [SALES, PERSONAL_INCOME],
}

const CATEGORIES: Record<string, readonly string[]> = {
  [PERSONAL]: ['食費', '日用品', '交通費', '交際費', '趣味', '医療費', '通信費', '衣類', 'その他'],
  [BUSINESS]: [
    '仕入高',
    '消耗品費',
    '荷造運賃',
    '旅費交通費',
    '通信費',
    '支払手数料',
    '広告宣伝費',
    '水道光熱費',
    '雑費',
  ],
  [SALES]: ['売上高'],
  [PERSONAL_INCOME]: ['その他'],
}

export const categoriesOf = (division: string): readonly string[] => CATEGORIES[division] ?? CATEGORIES[PERSONAL]

/** 区分・決済手段・カテゴリは、シート側に独自の値があっても失わないよう string のまま扱う */
export interface Transaction {
  id: string
  date: DateKey
  type: TransactionType
  division: string
  method: string
  amount: number
  merchant: string
  category: string
  /** 記録元（手入力・固定費・シート側の取込など） */
  source: string
  confirmed: boolean
  memo: string
}

export type TransactionInput = Omit<Transaction, 'id' | 'source' | 'confirmed'>

export interface FixedCost {
  id: string
  name: string
  division: string
  method: string
  /** 円建ての月額。ドル建てでは直近の円換算額 */
  amountJpy: number
  billingDay: number
  category: string
  enabled: boolean
  memo: string
  /** 事業按分率（%）。記録用で、集計には使わない */
  businessRatio: number
  currency: 'JPY' | 'USD'
  usdAmount: number | null
  lastRate: number | null
  lastRateDate: DateKey | null
}

export type FixedCostInput = Omit<FixedCost, 'id'>

export interface UsdJpy {
  rate: number
  date: DateKey | null
}

/** シートで使われている種別・状態の表記。受信した表記を覚えておき、送るときも同じ表記にする */
export interface Vocabulary {
  expense: string
  income: string
  confirmed: string
  unconfirmed: string
}

/** 未送信の変更。値は変更ごとに変わる印で、送信中に再び変更されたことを見分ける */
export interface Pending {
  /** 一覧に残っていれば追加・変更、残っていなければ削除 */
  transactions: Record<string, string>
  fixedCosts: Record<string, string>
  baseBalance: string | null
}

export interface Finance {
  transactions: Transaction[]
  fixedCosts: FixedCost[]
  baseBalance: number | null
  usdJpy: UsdJpy | null
  /** 固定費ごとの、最後に自動記帳を済ませた月（YYYY-MM） */
  posted: Record<string, string>
  pending: Pending
  syncedAt: string | null
  vocabulary: Vocabulary
}

export const EMPTY_FINANCE: Finance = {
  transactions: [],
  fixedCosts: [],
  baseBalance: null,
  usdJpy: null,
  posted: {},
  pending: { transactions: {}, fixedCosts: {}, baseBalance: null },
  syncedAt: null,
  vocabulary: { expense: '支出', income: '収入', confirmed: '確認済', unconfirmed: '未確認' },
}

export const hasPending = ({ pending }: Finance): boolean =>
  pending.baseBalance !== null ||
  Object.keys(pending.transactions).length > 0 ||
  Object.keys(pending.fixedCosts).length > 0

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
const isText = (value: unknown) => typeof value === 'string'
const isNumber = (value: unknown) => typeof value === 'number' && Number.isFinite(value)
const isStringMap = (value: unknown) => isObject(value) && Object.values(value).every(isText)
const orNull = (value: unknown, check: (value: unknown) => boolean) => value === null || check(value)

const isTransaction = (value: unknown) =>
  isObject(value) &&
  [value.id, value.division, value.method, value.merchant, value.category, value.source, value.memo].every(isText) &&
  isDateKey(value.date) &&
  (value.type === 'expense' || value.type === 'income') &&
  isNumber(value.amount) &&
  typeof value.confirmed === 'boolean'

const isFixedCost = (value: unknown) =>
  isObject(value) &&
  [value.id, value.name, value.division, value.method, value.category, value.memo].every(isText) &&
  [value.amountJpy, value.billingDay, value.businessRatio].every(isNumber) &&
  typeof value.enabled === 'boolean' &&
  (value.currency === 'JPY' || value.currency === 'USD') &&
  orNull(value.usdAmount, isNumber) &&
  orNull(value.lastRate, isNumber) &&
  orNull(value.lastRateDate, isDateKey)

const upgradeDivisions = (items: unknown): unknown =>
  Array.isArray(items)
    ? items.map((item) =>
        isObject(item) && typeof item.division === 'string'
          ? { ...item, division: normalizeDivision(item.division) }
          : item,
      )
    : items

/** 屋号変更前に保存したデータの区分名を直す。形式の検証は isFinance が行う */
export const upgradeFinance = (value: unknown): unknown =>
  isObject(value)
    ? {
        ...value,
        transactions: upgradeDivisions(value.transactions),
        fixedCosts: upgradeDivisions(value.fixedCosts),
      }
    : value

export function isFinance(value: unknown): value is Finance {
  if (!isObject(value)) return false
  const { pending, usdJpy, vocabulary } = value
  return (
    Array.isArray(value.transactions) &&
    value.transactions.every(isTransaction) &&
    Array.isArray(value.fixedCosts) &&
    value.fixedCosts.every(isFixedCost) &&
    orNull(value.baseBalance, isNumber) &&
    (usdJpy === null || (isObject(usdJpy) && isNumber(usdJpy.rate) && orNull(usdJpy.date, isDateKey))) &&
    isStringMap(value.posted) &&
    isObject(pending) &&
    isStringMap(pending.transactions) &&
    isStringMap(pending.fixedCosts) &&
    orNull(pending.baseBalance, isText) &&
    orNull(value.syncedAt, isText) &&
    isObject(vocabulary) &&
    [vocabulary.expense, vocabulary.income, vocabulary.confirmed, vocabulary.unconfirmed].every(isText)
  )
}
