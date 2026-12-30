import { useCallback, useEffect, useState } from 'react'
import { loadData, saveData } from '../../../lib/storage'
import { fetchWeather, type Weather } from './weatherApi'

const STORAGE_KEY = 'weather'
const REFRESH_MS = 30 * 60 * 1000
/** これより古い天気は「現在の天気」として表示しない */
const EXPIRE_MS = 3 * 60 * 60 * 1000
const CHECK_MS = 60 * 1000

const ageOf = (weather: Weather) => Date.now() - weather.fetchedAt

function loadCache(): Weather | null {
  const cached = loadData<Weather | null>(STORAGE_KEY, null)
  return cached && ageOf(cached) < EXPIRE_MS ? cached : null
}

export function useWeather() {
  const [weather, setWeather] = useState(loadCache)
  const [failed, setFailed] = useState(false)

  const refresh = useCallback(async () => {
    setFailed(false)
    try {
      const latest = await fetchWeather()
      saveData(STORAGE_KEY, latest)
      setWeather(latest)
    } catch (error) {
      console.warn('天気を取得できませんでした', error)
      setWeather(loadCache())
      setFailed(true)
    }
  }, [])

  useEffect(() => {
    let lastAttempt = 0
    const refreshIfStale = () => {
      if (document.hidden || Date.now() - lastAttempt < REFRESH_MS) return
      const cached = loadCache()
      if (cached && ageOf(cached) < REFRESH_MS) return
      lastAttempt = Date.now()
      void refresh()
    }
    refreshIfStale()
    // スマホで画面を開き直したときにもすぐ更新する
    const timer = window.setInterval(refreshIfStale, CHECK_MS)
    document.addEventListener('visibilitychange', refreshIfStale)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', refreshIfStale)
    }
  }, [refresh])

  return { weather, failed, refresh }
}
