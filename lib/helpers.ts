import type { Lang } from './i18n'
import { t } from './i18n'

/**
 * Get weather emoji from WMO weather code
 */
export function getWeatherEmoji(weatherCode: number): string {
  // WMO Weather interpretation codes
  // https://open-meteo.com/en/docs
  const weatherMap: Record<number, string> = {
    0: '☀️',   // Clear sky
    1: '🌤️',  // Mainly clear
    2: '⛅',   // Partly cloudy
    3: '☁️',   // Overcast
    45: '🌫️', // Fog
    48: '🌫️', // Depositing rime fog
    51: '🌧️', // Drizzle: Light
    53: '🌧️', // Drizzle: Moderate
    55: '🌧️', // Drizzle: Dense
    56: '🌧️', // Freezing Drizzle: Light
    57: '🌧️', // Freezing Drizzle: Dense
    61: '🌧️', // Rain: Slight
    63: '🌧️', // Rain: Moderate
    65: '🌧️', // Rain: Heavy
    66: '🌧️', // Freezing Rain: Light
    67: '🌧️', // Freezing Rain: Heavy
    71: '🌨️', // Snow fall: Slight
    73: '🌨️', // Snow fall: Moderate
    75: '🌨️', // Snow fall: Heavy
    77: '🌨️', // Snow grains
    80: '🌧️', // Rain showers: Slight
    81: '🌧️', // Rain showers: Moderate
    82: '🌧️', // Rain showers: Violent
    85: '🌨️', // Snow showers: Slight
    86: '🌨️', // Snow showers: Heavy
    95: '⛈️', // Thunderstorm: Slight or moderate
    96: '⛈️', // Thunderstorm with slight hail
    99: '⛈️', // Thunderstorm with heavy hail
  }
  return weatherMap[weatherCode] || '🌤️'
}

/**
 * Format a Date to time string (HH:MM)
 */
export function formatTime(date: Date): string {
  return date.toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
}

/**
 * Format hour from ISO string (e.g., "2024-01-15T14:00" -> "14h")
 */
export function formatHourFromISO(isoString: string): string {
  const date = new Date(isoString)
  return `${date.getHours()}h`
}

/**
 * Get pressure trend arrow
 */
export function getPressureTrendArrow(trend: string): string {
  switch (trend) {
    case 'rising':
      return '↗'
    case 'falling':
      return '↘'
    case 'stable':
    default:
      return '→'
  }
}

/**
 * Get wind direction label from degrees
 */
export function getWindDirectionLabel(degrees: number): string {
  const directions = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO']
  const index = Math.round(degrees / 45) % 8
  return directions[index]
}

/**
 * Solunar period interface
 */
export interface SolunarPeriod {
  start: Date
  end: Date
}

export interface SolunarPeriodWithStatus {
  period: SolunarPeriod
  status: 'ongoing' | 'upcoming' | null
}

/**
 * Get next solunar period from a list
 */
export function getNextPeriod(
  periods: SolunarPeriod[],
  now: Date
): SolunarPeriodWithStatus | null {
  for (const period of periods) {
    // Currently in this period
    if (now >= period.start && now <= period.end) {
      return { period, status: 'ongoing' }
    }
    // This period is upcoming
    if (now < period.start) {
      return { period, status: 'upcoming' }
    }
  }
  return null
}

/**
 * Format solunar period for display
 */
export function formatSolunarPeriod(
  period: SolunarPeriod | null,
  now: Date,
  status: 'ongoing' | 'upcoming' | null,
  lang: Lang
): { time: string; countdown: string } {
  if (!period) {
    return { time: '--:--', countdown: '' }
  }

  const time = formatTime(period.start)

  if (status === 'ongoing') {
    return { time, countdown: t(lang, 'time.ongoing') }
  }

  // Calculate countdown
  const diffMs = period.start.getTime() - now.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  const hours = Math.floor(diffMins / 60)
  const mins = diffMins % 60

  let countdown: string
  if (hours > 0) {
    countdown = `${t(lang, 'time.in')} ${hours}${t(lang, 'time.hours')}${mins.toString().padStart(2, '0')}`
  } else {
    countdown = `${t(lang, 'time.in')} ${mins}${t(lang, 'time.minutes')}`
  }

  return { time, countdown }
}

/**
 * Golden hours calculation
 */
export interface GoldenHours {
  morningStart: Date
  morningEnd: Date
  eveningStart: Date
  eveningEnd: Date
}

export function getGoldenHours(sunrise: Date, sunset: Date): GoldenHours {
  // Morning golden hour: ~30 min before sunrise to ~1h after
  const morningStart = new Date(sunrise.getTime() - 30 * 60 * 1000)
  const morningEnd = new Date(sunrise.getTime() + 60 * 60 * 1000)

  // Evening golden hour: ~1h before sunset to ~30 min after
  const eveningStart = new Date(sunset.getTime() - 60 * 60 * 1000)
  const eveningEnd = new Date(sunset.getTime() + 30 * 60 * 1000)

  return {
    morningStart,
    morningEnd,
    eveningStart,
    eveningEnd,
  }
}

/**
 * Get moon phase name from illumination percentage
 */
export function getMoonPhaseName(illumination: number, isWaxing: boolean, lang: Lang): string {
  if (illumination < 3) {
    return t(lang, 'moon.new')
  } else if (illumination < 25) {
    return isWaxing ? t(lang, 'moon.waxingCrescent') : t(lang, 'moon.waningCrescent')
  } else if (illumination < 50) {
    return isWaxing ? t(lang, 'moon.firstQuarter') : t(lang, 'moon.lastQuarter')
  } else if (illumination < 75) {
    return isWaxing ? t(lang, 'moon.waxingGibbous') : t(lang, 'moon.waningGibbous')
  } else if (illumination < 97) {
    return isWaxing ? t(lang, 'moon.waxingGibbous') : t(lang, 'moon.waningGibbous')
  } else {
    return t(lang, 'moon.full')
  }
}

/**
 * Get trail condition label based on soil moisture and rain
 */
export function getTrailCondition(
  soilMoisture: number,
  rain24h: number,
  lang: Lang
): { label: string; isGood: boolean } {
  if (rain24h > 10 || soilMoisture > 0.6) {
    return { label: t(lang, 'trail.muddy'), isGood: false }
  } else if (rain24h > 5 || soilMoisture > 0.4) {
    return { label: t(lang, 'trail.wet'), isGood: false }
  } else if (rain24h > 2 || soilMoisture > 0.25) {
    return { label: t(lang, 'trail.damp'), isGood: true }
  } else {
    return { label: t(lang, 'trail.dry'), isGood: true }
  }
}
