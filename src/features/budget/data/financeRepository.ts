import type { DateKey } from '../../../lib/date'
import { createPersistentStore, useStore } from '../../../lib/persistentStore'
import { createId } from '../../../lib/record'
import {
  BUSINESS,
  EMPTY_FINANCE,
  isFinance,
  PERSONAL,
  upgradeFinance,
  type Finance,
  type FixedCost,
  type FixedCostInput,
  type Pending,
  type Transaction,
  type TransactionInput,
} from './finance'
import {
  applySnapshot,
  putFixedCost,
  putTransaction,
  recordDueFixedCosts,
  removeFixedCost,
  removeTransaction,
} from './financeRules'
import type { Snapshot } from './wire'

/**
 * 家計簿の読み書き窓口。変更はまず端末に保存し、未送信として印を付ける。
 * シートとの通信は financeSync.ts が行う。書き込み系の関数は、保存できたら true を返す。
 */
export const FINANCE_KEY = 'finance'

const store = createPersistentStore<Finance>(FINANCE_KEY, EMPTY_FINANCE, isFinance, upgradeFinance)

export const useFinance = () => useStore(store)
export const latestFinance = () => store.latest()

export const addTransaction = (input: TransactionInput) =>
  store.update((finance) =>
    putTransaction(finance, { ...input, id: createId(), source: '手入力', confirmed: true }, createId()),
  )

export const patchTransaction = (id: string, patch: Partial<Transaction>) =>
  store.update((finance) => {
    const current = finance.transactions.find((item) => item.id === id)
    return current ? putTransaction(finance, { ...current, ...patch }, createId()) : finance
  })

export const deleteTransaction = (id: string) => store.update((finance) => removeTransaction(finance, id, createId()))

const TO_BUSINESS: Record<string, string> = { 通信費: '通信費', 交通費: '旅費交通費' }
const TO_PERSONAL: Record<string, string> = { 通信費: '通信費', 旅費交通費: '交通費', 消耗品費: '日用品' }

/** 個人とPlateMark経費を入れ替える。カテゴリも移った先の近いものへ直す */
export const switchDivision = ({ id, division, category }: Transaction) =>
  patchTransaction(
    id,
    division === BUSINESS
      ? { division: PERSONAL, category: TO_PERSONAL[category] ?? 'その他' }
      : { division: BUSINESS, category: TO_BUSINESS[category] ?? '消耗品費' },
  )

export const setBaseBalance = (baseBalance: number) =>
  store.update((finance) => ({ ...finance, baseBalance, pending: { ...finance.pending, baseBalance: createId() } }))

export const addFixedCost = (input: FixedCostInput) =>
  store.update((finance) => putFixedCost(finance, { ...input, id: createId() }, createId()))

export const patchFixedCost = (id: string, patch: Partial<FixedCost>) =>
  store.update((finance) => {
    const current = finance.fixedCosts.find((cost) => cost.id === id)
    return current ? putFixedCost(finance, { ...current, ...patch }, createId()) : finance
  })

export const deleteFixedCost = (id: string) => store.update((finance) => removeFixedCost(finance, id, createId()))

export const hasDueFixedCosts = (finance: Finance, today: DateKey) => recordDueFixedCosts(finance, today, '') !== finance

export const recordDue = (today: DateKey) => store.update((finance) => recordDueFixedCosts(finance, today, createId()))

/** シートの内容を取り込み、その直後のレートで引落日を迎えた固定費を記帳する */
export const receiveSnapshot = (snapshot: Snapshot, today: DateKey, sent?: Pending) =>
  store.update((finance) => recordDueFixedCosts(applySnapshot(finance, snapshot, sent), today, createId()))
