'use client'

import { useEffect, useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import Link from 'next/link'
import { useApp } from '@/lib/context'
import Header from '@/components/Header'
import { getWeatherData, type WeatherData } from '@/lib/weather'
import { getSolunarData, type SolunarData } from '@/lib/solunar'
import { calculateActivity, type ActivityResult } from '@/lib/activity'
import { sports } from '@/lib/sports'
import { t } from '@/lib/i18n'
import {
  formatTime,
  formatHourFromISO,
  getWeatherEmoji,
  getPressureTrendArrow,
  getWindDirectionLabel,
  getMoonPhaseName,
  getTrailCondition,
  getNextPeriod,
  formatSolunarPeriod,
} from '@/lib/helpers'

export default function SpotDetailPage() {
  const router = useRouter()
  const params = useParams()
  const id = params.id as string

  const { spots, deleteSpot, lang } = useApp()
  const spot = spots.find((s) => s.id === id)

  const [weather, setWeather] = useState<WeatherData | null>(null)
  const [solunar, setSolunar] = useState<SolunarData | null>(null)
  const [activity, setActivity] = useState<ActivityResult | null>(null)
  const [loading, setLoading] = useState(true)
  const [isDeleting, setIsDeleting] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)

  const sportConfig = spot ? sports[spot.sport] : null

  useEffect(() => {
    if (!spot) return

    const fetchData = async () => {
      setLoading(true)
      try {
        const now = new Date()
        const weatherData = await getWeatherData(spot.lat, spot.lon, spot.sport)
        setWeather(weatherData)

        let solunarData: SolunarData | null = null
        if (sportConfig?.useSolunar) {
          solunarData = getSolunarData(spot.lat, spot.lon, now)
          setSolunar(solunarData)
        }

        const activityResult = calculateActivity(
          spot.sport,
          weatherData,
          solunarData,
          now,
          lang
        )
        setActivity(activityResult)
      } catch (error) {
        console.error('Error fetching data:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [spot, sportConfig?.useSolunar, lang])

  const handleDelete = async () => {
    if (!spot) return
    setIsDeleting(true)
    const success = await deleteSpot(spot.id)
    if (success) {
      router.push('/')
    } else {
      setIsDeleting(false)
      setShowDeleteConfirm(false)
    }
  }

  const handleExportWallpaper = () => {
    if (!spot) return
    const wallpaperUrl = `/api/wallpaper?lat=${spot.lat}&lon=${spot.lon}&name=${encodeURIComponent(spot.name)}&region=${encodeURIComponent(spot.region || '')}&sport=${spot.sport}&lang=${lang}`
    window.open(wallpaperUrl, '_blank')
  }

  if (!spot) {
    return (
      <div className="min-h-screen">
        <Header />
        <main className="max-w-lg mx-auto p-4">
          <div className="text-center py-20">
            <div className="text-5xl mb-4">🔍</div>
            <h2 className="text-lg font-medium text-white mb-2">
              Spot introuvable
            </h2>
            <Link href="/" className="text-[#7dd3fc] hover:underline">
              Retour à l&apos;accueil
            </Link>
          </div>
        </main>
      </div>
    )
  }

  const sportEmoji = {
    fishing: '🎣',
    mtb: '🚵',
    ski: '⛷️',
    golf: '⛳',
    hiking: '🥾',
  }[spot.sport]

  return (
    <div className="min-h-screen">
      <Header />

      <main className="max-w-lg mx-auto p-4">
        {/* Back button */}
        <button
          onClick={() => router.back()}
          className="flex items-center gap-2 text-gray-400 hover:text-white mb-6 transition-colors"
        >
          ← Retour
        </button>

        {/* Spot header */}
        <div className="mb-6">
          <div className="flex items-center gap-3 mb-2">
            <span className="text-3xl">{sportEmoji}</span>
            <div>
              <h1 className="text-2xl font-bold text-white">{spot.name}</h1>
              {spot.region && (
                <p className="text-gray-400 text-sm">{spot.region}</p>
              )}
            </div>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="w-8 h-8 border-2 border-[#7dd3fc] border-t-transparent rounded-full animate-spin" />
          </div>
        ) : weather && activity ? (
          <div className="space-y-4">
            {/* Activity Index */}
            <div className="p-4 bg-white/5 border border-white/10 rounded-xl">
              <div className="text-xs uppercase tracking-wider text-gray-500 mb-3">
                {t(lang, 'section.activity')}
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <div
                    className="text-2xl font-bold"
                    style={{ color: activity.color }}
                  >
                    {activity.label}
                  </div>
                  <div className="text-sm text-gray-400 mt-1">
                    {activity.mainFactor}
                  </div>
                </div>

                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <span
                      key={star}
                      className={`text-xl ${
                        star <= activity.score
                          ? 'text-yellow-400'
                          : 'text-gray-600'
                      }`}
                    >
                      ★
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Current Weather */}
            <div className="p-4 bg-white/5 border border-white/10 rounded-xl">
              <div className="text-xs uppercase tracking-wider text-gray-500 mb-3">
                {t(lang, 'weather.now')}
              </div>

              <div className="flex items-center gap-4">
                <span className="text-4xl">
                  {getWeatherEmoji(weather.current.weatherCode)}
                </span>
                <div>
                  <div className="text-3xl font-bold text-white">
                    {Math.round(weather.current.temperature)}°
                  </div>
                  <div className="text-sm text-gray-400">
                    {t(lang, 'weather.feelsLike')}{' '}
                    {Math.round(weather.current.feelsLike)}°
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4 mt-4 pt-4 border-t border-white/5">
                <div className="text-center">
                  <div className="text-gray-500 text-xs mb-1">
                    {t(lang, 'weather.wind')}
                  </div>
                  <div className="text-white font-medium">
                    {Math.round(weather.current.windSpeed)} km/h
                  </div>
                  <div className="text-gray-500 text-xs">
                    {getWindDirectionLabel(weather.current.windDirection)}
                  </div>
                </div>
                <div className="text-center">
                  <div className="text-gray-500 text-xs mb-1">
                    {t(lang, 'weather.humidity')}
                  </div>
                  <div className="text-white font-medium">
                    {weather.current.humidity}%
                  </div>
                </div>
                <div className="text-center">
                  <div className="text-gray-500 text-xs mb-1">
                    {t(lang, 'weather.clouds')}
                  </div>
                  <div className="text-white font-medium">
                    {weather.current.cloudCover}%
                  </div>
                </div>
              </div>
            </div>

            {/* Hourly Forecast */}
            <div className="p-4 bg-white/5 border border-white/10 rounded-xl">
              <div className="text-xs uppercase tracking-wider text-gray-500 mb-3">
                {t(lang, 'section.forecast')}
              </div>

              <div className="flex gap-3 overflow-x-auto pb-2">
                {weather.hourly.slice(0, 8).map((hour, index) => (
                  <div
                    key={index}
                    className="flex flex-col items-center min-w-[50px]"
                  >
                    <div className="text-gray-500 text-xs">
                      {formatHourFromISO(hour.time)}
                    </div>
                    <div className="text-xl my-1">
                      {getWeatherEmoji(hour.weatherCode)}
                    </div>
                    <div className="text-white text-sm font-medium">
                      {Math.round(hour.temperature)}°
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Sport-specific section: Pressure (Fishing) */}
            {spot.sport === 'fishing' && (
              <div className="p-4 bg-white/5 border border-white/10 rounded-xl">
                <div className="text-xs uppercase tracking-wider text-gray-500 mb-3">
                  {t(lang, 'section.pressure')}
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div className="text-center">
                    <div className="text-gray-500 text-xs mb-1">
                      {t(lang, 'weather.pressure')}
                    </div>
                    <div className="text-white font-medium">
                      {Math.round(weather.current.pressure)} hPa
                    </div>
                    <div className="text-[#7dd3fc] text-sm">
                      {getPressureTrendArrow(weather.pressureTrend)}
                    </div>
                  </div>
                  <div className="text-center">
                    <div className="text-gray-500 text-xs mb-1">
                      {t(lang, 'weather.clouds')}
                    </div>
                    <div className="text-white font-medium">
                      {weather.current.cloudCover}%
                    </div>
                  </div>
                  <div className="text-center">
                    <div className="text-gray-500 text-xs mb-1">
                      {t(lang, 'weather.precipitation')}
                    </div>
                    <div className="text-white font-medium">
                      {weather.current.precipitation} mm
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Sport-specific section: Trail (MTB) */}
            {spot.sport === 'mtb' && (
              <div className="p-4 bg-white/5 border border-white/10 rounded-xl">
                <div className="text-xs uppercase tracking-wider text-gray-500 mb-3">
                  {t(lang, 'section.trail')}
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div className="text-center">
                    <div className="text-gray-500 text-xs mb-1">
                      {t(lang, 'trail.condition')}
                    </div>
                    {(() => {
                      const condition = getTrailCondition(
                        weather.avgSoilMoisture || 0,
                        weather.rain24h || 0,
                        lang
                      )
                      return (
                        <div
                          className={`font-medium ${
                            condition.isGood ? 'text-green-400' : 'text-orange-400'
                          }`}
                        >
                          {condition.label}
                        </div>
                      )
                    })()}
                  </div>
                  <div className="text-center">
                    <div className="text-gray-500 text-xs mb-1">
                      {t(lang, 'weather.rain24h')}
                    </div>
                    <div className="text-white font-medium">
                      {weather.rain24h?.toFixed(1) || 0} mm
                    </div>
                  </div>
                  <div className="text-center">
                    <div className="text-gray-500 text-xs mb-1">
                      {t(lang, 'weather.humidity')}
                    </div>
                    <div className="text-white font-medium">
                      {weather.current.humidity}%
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Sport-specific section: Snow (Ski) */}
            {spot.sport === 'ski' && (
              <div className="p-4 bg-white/5 border border-white/10 rounded-xl">
                <div className="text-xs uppercase tracking-wider text-gray-500 mb-3">
                  {t(lang, 'section.snow')}
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div className="text-center">
                    <div className="text-gray-500 text-xs mb-1">
                      {t(lang, 'snow.fresh24h')}
                    </div>
                    <div className="text-white font-medium">
                      {weather.snowfall24h?.toFixed(0) || 0} cm
                    </div>
                  </div>
                  <div className="text-center">
                    <div className="text-gray-500 text-xs mb-1">
                      {t(lang, 'snow.depth')}
                    </div>
                    <div className="text-white font-medium">
                      {weather.current.snowDepth?.toFixed(0) || 0} cm
                    </div>
                  </div>
                  <div className="text-center">
                    <div className="text-gray-500 text-xs mb-1">
                      {t(lang, 'snow.visibility')}
                    </div>
                    <div className="text-white font-medium">
                      {((weather.hourly[0]?.visibility || 10000) / 1000).toFixed(0)} km
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Sport-specific section: Conditions (Golf) */}
            {spot.sport === 'golf' && (
              <div className="p-4 bg-white/5 border border-white/10 rounded-xl">
                <div className="text-xs uppercase tracking-wider text-gray-500 mb-3">
                  {t(lang, 'section.conditions')}
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div className="text-center">
                    <div className="text-gray-500 text-xs mb-1">
                      {t(lang, 'weather.wind')}
                    </div>
                    <div className="text-white font-medium">
                      {Math.round(weather.current.windSpeed)} km/h
                    </div>
                  </div>
                  <div className="text-center">
                    <div className="text-gray-500 text-xs mb-1">
                      {t(lang, 'weather.rainProb')}
                    </div>
                    <div className="text-white font-medium">
                      {weather.hourly[0]?.precipitationProbability || 0}%
                    </div>
                  </div>
                  <div className="text-center">
                    <div className="text-gray-500 text-xs mb-1">
                      {t(lang, 'weather.temperature')}
                    </div>
                    <div className="text-white font-medium">
                      {Math.round(weather.current.temperature)}°
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Sport-specific section: Outdoor (Hiking) */}
            {spot.sport === 'hiking' && (
              <div className="p-4 bg-white/5 border border-white/10 rounded-xl">
                <div className="text-xs uppercase tracking-wider text-gray-500 mb-3">
                  {t(lang, 'section.outdoor')}
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div className="text-center">
                    <div className="text-gray-500 text-xs mb-1">
                      {t(lang, 'weather.uv')}
                    </div>
                    <div className="text-white font-medium">
                      {weather.current.uvIndex?.toFixed(0) || weather.hourly[0]?.uvIndex?.toFixed(0) || '–'}
                    </div>
                  </div>
                  <div className="text-center">
                    <div className="text-gray-500 text-xs mb-1">
                      {t(lang, 'weather.visibility')}
                    </div>
                    <div className="text-white font-medium">
                      {((weather.hourly[0]?.visibility || 10000) / 1000).toFixed(0)} km
                    </div>
                  </div>
                  <div className="text-center">
                    <div className="text-gray-500 text-xs mb-1">
                      {t(lang, 'weather.feelsLike')}
                    </div>
                    <div className="text-white font-medium">
                      {Math.round(weather.current.feelsLike)}°
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Solunar (Fishing only) */}
            {spot.sport === 'fishing' && solunar && (
              <div className="p-4 bg-white/5 border border-white/10 rounded-xl">
                <div className="text-xs uppercase tracking-wider text-gray-500 mb-3">
                  {t(lang, 'section.solunar')}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  {/* Major period */}
                  <div>
                    <div className="text-gray-500 text-xs mb-1">
                      {t(lang, 'solunar.major')}
                    </div>
                    {(() => {
                      const next = getNextPeriod(solunar.major, new Date())
                      const formatted = formatSolunarPeriod(
                        next?.period || null,
                        new Date(),
                        next?.status || null,
                        lang
                      )
                      return (
                        <div>
                          <div className="text-white font-medium">
                            {formatted.time}
                          </div>
                          <div className="text-xs text-[#7dd3fc]">
                            {formatted.countdown}
                          </div>
                        </div>
                      )
                    })()}
                  </div>

                  {/* Minor period */}
                  <div>
                    <div className="text-gray-500 text-xs mb-1">
                      {t(lang, 'solunar.minor')}
                    </div>
                    {(() => {
                      const next = getNextPeriod(solunar.minor, new Date())
                      const formatted = formatSolunarPeriod(
                        next?.period || null,
                        new Date(),
                        next?.status || null,
                        lang
                      )
                      return (
                        <div>
                          <div className="text-white font-medium">
                            {formatted.time}
                          </div>
                          <div className="text-xs text-[#7dd3fc]">
                            {formatted.countdown}
                          </div>
                        </div>
                      )
                    })()}
                  </div>
                </div>

                {/* Moon phase */}
                <div className="mt-4 pt-4 border-t border-white/5 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-2xl">🌙</span>
                    <div>
                      <div className="text-white text-sm">
                        {getMoonPhaseName(solunar.moon.illumination, solunar.moon.isWaxing, lang)}
                      </div>
                      <div className="text-gray-500 text-xs">
                        {solunar.moon.illumination}% {t(lang, 'moon.illumination')}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Sun times */}
            {solunar && (
              <div className="p-4 bg-white/5 border border-white/10 rounded-xl">
                <div className="text-xs uppercase tracking-wider text-gray-500 mb-3">
                  {t(lang, 'section.sun')}
                </div>

                <div className="flex justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xl">🌅</span>
                    <div>
                      <div className="text-gray-500 text-xs">
                        {t(lang, 'sun.rise')}
                      </div>
                      <div className="text-white font-medium">
                        {formatTime(solunar.sun.rise)}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xl">🌇</span>
                    <div>
                      <div className="text-gray-500 text-xs">
                        {t(lang, 'sun.set')}
                      </div>
                      <div className="text-white font-medium">
                        {formatTime(solunar.sun.set)}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="space-y-3 pt-4">
              <button
                onClick={handleExportWallpaper}
                className="w-full py-3 bg-[#7dd3fc] text-[#0d1b2a] font-semibold rounded-xl hover:bg-[#67c7f5] transition-colors flex items-center justify-center gap-2"
              >
                📱 {t(lang, 'action.exportWallpaper')}
              </button>

              <div className="flex gap-3">
                <Link
                  href={`/spot/${spot.id}/edit`}
                  className="flex-1 py-3 bg-white/5 border border-white/10 text-white font-medium rounded-xl hover:bg-white/10 transition-colors text-center"
                >
                  {t(lang, 'action.edit')}
                </Link>

                <button
                  onClick={() => setShowDeleteConfirm(true)}
                  className="flex-1 py-3 bg-red-500/10 border border-red-500/20 text-red-400 font-medium rounded-xl hover:bg-red-500/20 transition-colors"
                >
                  {t(lang, 'action.delete')}
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="text-center py-20 text-gray-400">
            {t(lang, 'error.loadingWeather')}
          </div>
        )}
      </main>

      {/* Delete confirmation modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
          <div className="bg-[#1a2535] border border-white/10 rounded-2xl p-6 max-w-sm w-full">
            <h3 className="text-lg font-semibold text-white mb-2">
              {t(lang, 'delete.title')}
            </h3>
            <p className="text-gray-400 mb-6">
              {t(lang, 'delete.confirm')} <span className="text-white">{spot.name}</span> ?
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="flex-1 py-3 bg-white/5 border border-white/10 text-white font-medium rounded-xl hover:bg-white/10 transition-colors"
                disabled={isDeleting}
              >
                {t(lang, 'action.cancel')}
              </button>
              <button
                onClick={handleDelete}
                className="flex-1 py-3 bg-red-500 text-white font-medium rounded-xl hover:bg-red-600 transition-colors disabled:opacity-50"
                disabled={isDeleting}
              >
                {isDeleting ? '...' : t(lang, 'action.delete')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
