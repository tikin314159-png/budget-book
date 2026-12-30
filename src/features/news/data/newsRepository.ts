import { errorText, GasError, gasGet } from '../../../lib/gas/gasClient'
import { createPersistentStore, useStore } from '../../../lib/persistentStore'
import { createValueStore } from '../../../lib/valueStore'
import { EMPTY_NEWS, isNews, readNews, type News } from './news'

/** ニュースの取得と、端末内のキャッシュ・既読の窓口 */
export const NEWS_READ_KEY = 'newsRead'
const READ_MAX = 500

export const isReadIds = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((id) => typeof id === 'string')

const store = createPersistentStore<News>('news', EMPTY_NEWS, isNews)
const readStore = createPersistentStore<string[]>(NEWS_READ_KEY, [], isReadIds)
const status = createValueStore<{ loading: boolean; error: string | null }>({ loading: false, error: null })

export const useNews = () => useStore(store)
export const useReadNewsIds = () => useStore(readStore)
export const useNewsStatus = status.use

export const markNewsRead = (id: string) =>
  readStore.update((ids) => (ids.includes(id) ? ids : [id, ...ids].slice(0, READ_MAX)))

let running: Promise<void> | null = null

async function run(force: boolean): Promise<void> {
  status.set({ loading: true, error: null })
  try {
    const news = readNews(await gasGet('news', force ? { force: '1' } : {}))
    if (!store.update(() => news)) {
      throw new GasError('届いたニュースを端末に保存できませんでした。空き容量を確認してください。')
    }
    status.set({ loading: false, error: null })
  } catch (error) {
    status.set({ loading: false, error: errorText(error) })
  }
}

/** force を true にすると、GAS側のキャッシュを使わずに取り直す */
export function refreshNews(force: boolean): Promise<void> {
  running ??= run(force).finally(() => {
    running = null
  })
  return running
}
