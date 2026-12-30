import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudMoon,
  CloudRain,
  CloudSnow,
  CloudSun,
  Moon,
  Sun,
  type LucideIcon,
} from 'lucide-react'
import { useWeather } from './useWeather'

/** WMO 天気コードを日本語とアイコンに変換する */
function describe(code: number, isDay: boolean): { label: string; icon: LucideIcon } {
  if (code === 0) return { label: '快晴', icon: isDay ? Sun : Moon }
  if (code === 1) return { label: '晴れ', icon: isDay ? Sun : Moon }
  if (code === 2) return { label: '晴れ時々曇り', icon: isDay ? CloudSun : CloudMoon }
  if (code === 3) return { label: '曇り', icon: Cloud }
  if (code === 45 || code === 48) return { label: '霧', icon: CloudFog }
  if (code >= 51 && code <= 57) return { label: '霧雨', icon: CloudDrizzle }
  if (code >= 61 && code <= 67) return { label: '雨', icon: CloudRain }
  if (code >= 71 && code <= 77) return { label: '雪', icon: CloudSnow }
  if (code >= 80 && code <= 82) return { label: 'にわか雨', icon: CloudRain }
  if (code === 85 || code === 86) return { label: 'にわか雪', icon: CloudSnow }
  if (code >= 95) return { label: '雷雨', icon: CloudLightning }
  return { label: '不明', icon: Cloud }
}

export function WeatherPanel() {
  const { weather, failed, refresh } = useWeather()

  if (!weather) {
    return failed ? (
      <button type="button" onClick={refresh} className="py-1 text-left text-xs text-muted underline">
        天気を取得できません（タップで再取得）
      </button>
    ) : (
      <p className="py-1 text-xs text-muted">天気を確認しています…</p>
    )
  }

  const { label, icon: Icon } = describe(weather.weatherCode, weather.isDay)
  return (
    <div className="text-xs">
      <p className="text-[10px] text-muted">福岡・小郡</p>
      <p className="flex items-center gap-1.5 whitespace-nowrap">
        <Icon size={18} strokeWidth={1.5} className="text-sakura" aria-hidden />
        <span>{label}</span>
        <span className="text-base leading-none">{Math.round(weather.temperature)}℃</span>
      </p>
      <p className="whitespace-nowrap text-muted">降水確率 {weather.precipitationChance ?? '--'}%（6時間内）</p>
    </div>
  )
}
