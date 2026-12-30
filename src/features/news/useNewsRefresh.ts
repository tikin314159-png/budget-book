import { isGasConfigured, useGasSettings } from '../../lib/gas/gasSettings'
import { useRefreshWhileVisible } from '../../lib/useRefreshWhileVisible'
import { refreshNews } from './data/newsRepository'

const REFRESH_MS = 60 * 60 * 1000

/** どのタブを開いていても、ニュースを定期的に取り直す（ホーム画面のお知らせにも使うため） */
export function useNewsRefresh(): void {
  const settings = useGasSettings()
  useRefreshWhileVisible(isGasConfigured(settings) ? `${settings.url} ${settings.token}` : null, REFRESH_MS, () => {
    void refreshNews(false)
  })
}
