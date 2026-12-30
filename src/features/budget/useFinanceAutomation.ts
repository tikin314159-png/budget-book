import { useEffect } from 'react'
import { useToday } from '../../lib/date'
import { isGasConfigured, useGasSettings } from '../../lib/gas/gasSettings'
import { useRefreshWhileVisible } from '../../lib/useRefreshWhileVisible'
import { hasDueFixedCosts, recordDue, useFinance } from './data/financeRepository'
import { syncFinance } from './data/financeSync'

const REFRESH_MS = 30 * 60 * 1000

/**
 * どのタブを開いていても、シートの取り込みと固定費の自動記帳を行う（送信は手動のまま）。
 * GAS設定時の記帳は、別の端末との重複を避けるため、取り込みに成功した直後にだけ行われる。
 */
export function useFinanceAutomation(): void {
  const settings = useGasSettings()
  const configured = isGasConfigured(settings)
  const today = useToday()
  const due = hasDueFixedCosts(useFinance(), today)

  useRefreshWhileVisible(configured ? `${settings.url} ${settings.token}` : null, REFRESH_MS, () => {
    void syncFinance(false)
  })

  useEffect(() => {
    if (!due) return
    if (configured) void syncFinance(false)
    else recordDue(today)
  }, [due, configured, today])
}
