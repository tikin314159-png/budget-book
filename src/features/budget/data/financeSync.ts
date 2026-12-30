import { toDateKey } from '../../../lib/date'
import { errorText, GasError, gasGet, gasPost, type GasResponse } from '../../../lib/gas/gasClient'
import { createValueStore } from '../../../lib/valueStore'
import { hasPending, type Pending } from './finance'
import { latestFinance, receiveSnapshot } from './financeRepository'
import { readSnapshot, toPayload } from './wire'

/** 家計簿とシートの同期。通信中・失敗の状態もここで持つ */
interface SyncStatus {
  syncing: boolean
  error: string | null
  /** 同期はできたが、伝えておくべきこと */
  notice: string | null
}

const status = createValueStore<SyncStatus>({ syncing: false, error: null, notice: null })
export const useSyncStatus = status.use

let running: { push: boolean; done: Promise<void> } | null = null

/** 端末に取り込み、読み取れなかった明細の数を返す */
function receive(response: GasResponse, sent?: Pending): number {
  const snapshot = readSnapshot(response, latestFinance().vocabulary)
  if (!receiveSnapshot(snapshot, toDateKey(new Date()), sent)) {
    throw new GasError('届いたデータを端末に保存できませんでした。空き容量を確認してください。')
  }
  return snapshot.skipped
}

async function run(push: boolean): Promise<void> {
  status.set({ syncing: true, error: null, notice: null })
  try {
    // 固定費は全件を上書きで送るため、必ず最新を取り込んでから送る
    let skipped = receive(await gasGet('finance'))
    const sending = latestFinance()
    if (push && hasPending(sending)) {
      skipped = receive(await gasPost('syncFinance', { payload: toPayload(sending) }), sending.pending)
    }
    const notice = skipped > 0 ? `シートに、日付か金額を読み取れない明細が${skipped}件あります。` : null
    status.set({ syncing: false, error: null, notice })
  } catch (error) {
    status.set({ syncing: false, error: errorText(error), notice: null })
  }
}

/** push を true にすると、未送信の変更も送る。同時に2つの通信は行わない */
export function syncFinance(push: boolean): Promise<void> {
  if (running) return push && !running.push ? running.done.then(() => syncFinance(true)) : running.done
  const done = run(push).finally(() => {
    running = null
  })
  running = { push, done }
  return done
}
