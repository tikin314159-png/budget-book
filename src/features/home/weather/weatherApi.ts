/** Open-Meteo（APIキー不要）から福岡県小郡市の天気を取得する */
const PARAMS = new URLSearchParams({
  latitude: '33.396',
  longitude: '130.555',
  timezone: 'Asia/Tokyo',
  current: 'temperature_2m,weather_code,is_day',
  hourly: 'precipitation_probability',
  forecast_hours: '6',
})
const TIMEOUT_MS = 10_000

export interface Weather {
  temperature: number
  weatherCode: number
  isDay: boolean
  /** 現在から6時間以内の最大降水確率 (%) */
  precipitationChance: number | null
  fetchedAt: number
}

interface ForecastResponse {
  current: { temperature_2m: number; weather_code: number; is_day: number }
  hourly: { precipitation_probability: (number | null)[] }
}

export async function fetchWeather(): Promise<Weather> {
  const response = await fetch(`https://api.open-meteo.com/v1/forecast?${PARAMS}`, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })
  if (!response.ok) throw new Error(`Open-Meteo: HTTP ${response.status}`)
  const { current, hourly } = (await response.json()) as ForecastResponse
  const chances = hourly.precipitation_probability.filter((value) => value !== null)
  return {
    temperature: current.temperature_2m,
    weatherCode: current.weather_code,
    isDay: current.is_day === 1,
    precipitationChance: chances.length > 0 ? Math.max(...chances) : null,
    fetchedAt: Date.now(),
  }
}
