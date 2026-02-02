import type { SportType } from './sports'
import type { WeatherData } from './weather'
import type { SolunarData } from './solunar'
import type { Lang } from './i18n'
import { t } from './i18n'
import { getGoldenHours, getNextPeriod } from './helpers'

export interface ActivityResult {
  score: number // 0-5
  label: string // Translated label
  labelKey: string // i18n key
  factorKey: string // i18n key for main factor
  mainFactor: string // Translated main factor
  color: string // Color for the label
}

// Activity level colors
const activityColors: Record<number, string> = {
  0: '#ef4444', // red
  1: '#f97316', // orange
  2: '#eab308', // yellow
  3: '#84cc16', // lime
  4: '#22c55e', // green
  5: '#10b981', // emerald
}

const activityLabels: Record<number, string> = {
  0: 'activity.bad',
  1: 'activity.poor',
  2: 'activity.fair',
  3: 'activity.good',
  4: 'activity.veryGood',
  5: 'activity.excellent',
}

/**
 * Main activity calculation router
 */
export function calculateActivity(
  sport: SportType,
  weather: WeatherData,
  solunar: SolunarData | null,
  now: Date,
  lang: Lang
): ActivityResult {
  let result: { score: number; factorKey: string }

  switch (sport) {
    case 'fishing':
      result = calculateFishingActivity(weather, solunar!, now)
      break
    case 'mtb':
      result = calculateMtbActivity(weather)
      break
    case 'ski':
      result = calculateSkiActivity(weather)
      break
    case 'golf':
      result = calculateGolfActivity(weather)
      break
    case 'hiking':
      result = calculateHikingActivity(weather)
      break
    default:
      result = { score: 3, factorKey: 'factor.neutral' }
  }

  // Clamp score between 0 and 5
  const score = Math.max(0, Math.min(5, result.score))
  const labelKey = activityLabels[score]

  return {
    score,
    label: t(lang, labelKey),
    labelKey,
    factorKey: result.factorKey,
    mainFactor: t(lang, result.factorKey),
    color: activityColors[score],
  }
}

/**
 * Fishing activity calculation
 * Based on: pressure trend, solunar periods, golden hours, wind, clouds
 */
function calculateFishingActivity(
  weather: WeatherData,
  solunar: SolunarData,
  now: Date
): { score: number; factorKey: string } {
  let score = 2 // Start neutral
  const factors: string[] = []

  // Pressure trend (+2 stable/rising, -1 falling rapidly)
  if (weather.pressureTrend === 'stable') {
    score += 1
    factors.push('factor.stablePressure')
  } else if (weather.pressureTrend === 'rising') {
    score += 2
    factors.push('factor.risingPressure')
  } else if (weather.pressureTrend === 'falling') {
    score -= 1
    factors.push('factor.fallingPressure')
  }

  // Solunar periods (+2 during major, +1 during minor or close to major)
  const nextMajor = getNextPeriod(solunar.major, now)
  const nextMinor = getNextPeriod(solunar.minor, now)

  if (nextMajor?.status === 'ongoing') {
    score += 2
    factors.push('factor.majorPeriod')
  } else if (nextMinor?.status === 'ongoing') {
    score += 1
    factors.push('factor.minorPeriod')
  } else if (nextMajor?.period) {
    const timeToMajor = nextMajor.period.start.getTime() - now.getTime()
    if (timeToMajor < 60 * 60 * 1000) {
      // Within 1 hour
      score += 1
      factors.push('factor.majorSoon')
    }
  }

  // Golden hours (+1)
  const goldenHours = getGoldenHours(solunar.sun.rise, solunar.sun.set)
  if (
    (now >= goldenHours.morningStart && now <= goldenHours.morningEnd) ||
    (now >= goldenHours.eveningStart && now <= goldenHours.eveningEnd)
  ) {
    score += 1
    if (now.getHours() < 12) {
      factors.push('factor.goldenMorning')
    } else {
      factors.push('factor.goldenEvening')
    }
  }

  // Wind (+1 moderate 8-20 km/h, -1 strong >30 km/h)
  if (weather.current.windSpeed >= 8 && weather.current.windSpeed <= 20) {
    score += 1
    factors.push('factor.favorableWind')
  } else if (weather.current.windSpeed > 30) {
    score -= 1
    factors.push('factor.strongWind')
  }

  // Cloud cover (+1 overcast - fish are more active)
  if (weather.current.cloudCover > 70) {
    score += 1
    factors.push('factor.overcast')
  }

  return {
    score,
    factorKey: factors[0] || 'factor.neutral',
  }
}

/**
 * MTB activity calculation
 * Based on: trail conditions (soil moisture, rain 24h), temperature, wind
 */
function calculateMtbActivity(weather: WeatherData): { score: number; factorKey: string } {
  let score = 3 // Start neutral-good
  const factors: string[] = []

  // Trail conditions based on rain 24h
  const rain24h = weather.rain24h ?? 0
  if (rain24h > 10) {
    score -= 2
    factors.push('factor.wetTrail')
  } else if (rain24h > 5) {
    score -= 1
    factors.push('factor.recentRain')
  } else if (rain24h < 2) {
    score += 1
    factors.push('factor.dryTrail')
  }

  // Temperature (ideal: 10-20°C)
  const temp = weather.current.temperature
  if (temp >= 10 && temp <= 20) {
    score += 1
    factors.push('factor.idealTemp')
  } else if (temp < 5) {
    score -= 1
    factors.push('factor.tooCold')
  } else if (temp > 28) {
    score -= 1
    factors.push('factor.tooHot')
  }

  // Wind (+1 calm, -1 strong)
  if (weather.current.windSpeed < 15) {
    score += 1
    factors.push('factor.calmWind')
  } else if (weather.current.windSpeed > 30) {
    score -= 1
    factors.push('factor.strongWind')
  }

  // Current precipitation (-2)
  if (weather.current.precipitation > 0) {
    score -= 2
    factors.push('factor.rain')
  }

  return {
    score,
    factorKey: factors[0] || 'factor.neutral',
  }
}

/**
 * Ski activity calculation
 * Based on: fresh snow, visibility, temperature, wind
 */
function calculateSkiActivity(weather: WeatherData): { score: number; factorKey: string } {
  let score = 3 // Start neutral-good
  const factors: string[] = []

  // Fresh snow 24h (+2 if >10cm, +1 if >2cm)
  const snowfall24h = weather.snowfall24h ?? 0
  if (snowfall24h > 10) {
    score += 2
    factors.push('factor.freshSnow')
  } else if (snowfall24h > 2) {
    score += 1
    factors.push('factor.freshSnow')
  }

  // Visibility (from hourly)
  const visibility = weather.hourly[0]?.visibility ?? 10000
  if (visibility > 5000) {
    score += 1
    factors.push('factor.goodVisibility')
  } else if (visibility < 1000) {
    score -= 2
    factors.push('factor.poorVisibility')
  }

  // Temperature (ideal: -10 to 0°C)
  const temp = weather.current.temperature
  if (temp >= -10 && temp <= 0) {
    score += 1
    factors.push('factor.mildTemp')
  } else if (temp < -15) {
    factors.push('factor.veryCold')
  } else if (temp > 5) {
    score -= 1
    factors.push('factor.warmTemp')
  }

  // Wind (-1 if strong)
  if (weather.current.windSpeed < 20) {
    factors.push('factor.calmWind')
  } else if (weather.current.windSpeed > 40) {
    score -= 1
    factors.push('factor.strongWind')
  }

  return {
    score,
    factorKey: factors[0] || 'factor.neutral',
  }
}

/**
 * Golf activity calculation
 * Based on: rain probability, temperature, wind
 */
function calculateGolfActivity(weather: WeatherData): { score: number; factorKey: string } {
  let score = 3 // Start neutral-good
  const factors: string[] = []

  // Precipitation
  if (weather.current.precipitation > 0) {
    score -= 2
    factors.push('factor.rain')
  } else {
    const rainProb = weather.hourly[0]?.precipitationProbability ?? 0
    if (rainProb > 50) {
      score -= 1
      factors.push('factor.rainRisk')
    } else if (rainProb < 20) {
      score += 1
      factors.push('factor.noRain')
    }
  }

  // Temperature (ideal: 15-25°C)
  const temp = weather.current.temperature
  if (temp >= 15 && temp <= 25) {
    score += 2
    factors.push('factor.comfortable')
  } else if (temp >= 10 && temp <= 30) {
    score += 1
  } else if (temp < 10) {
    score -= 1
    factors.push('factor.tooCold')
  }

  // Wind (+1 light, -1 strong)
  if (weather.current.windSpeed < 20) {
    score += 1
    factors.push('factor.lightWind')
  } else if (weather.current.windSpeed > 30) {
    score -= 1
    factors.push('factor.strongWind')
  }

  return {
    score,
    factorKey: factors[0] || 'factor.neutral',
  }
}

/**
 * Hiking activity calculation
 * Based on: precipitation, visibility, temperature, UV, wind
 */
function calculateHikingActivity(weather: WeatherData): { score: number; factorKey: string } {
  let score = 3 // Start neutral-good
  const factors: string[] = []

  // Precipitation
  if (weather.current.precipitation > 0) {
    score -= 2
    factors.push('factor.rain')
  } else {
    const rainProb = weather.hourly[0]?.precipitationProbability ?? 0
    if (rainProb > 60) {
      score -= 1
      factors.push('factor.stormRisk')
    } else if (rainProb < 20) {
      score += 1
      factors.push('factor.clearSky')
    }
  }

  // Visibility
  const visibility = weather.hourly[0]?.visibility ?? 10000
  if (visibility > 10000) {
    score += 1
    factors.push('factor.goodVisibility')
  } else if (visibility < 2000) {
    score -= 1
    factors.push('factor.poorVisibility')
  }

  // Temperature (ideal: 10-22°C)
  const temp = weather.current.temperature
  if (temp >= 10 && temp <= 22) {
    score += 1
    factors.push('factor.idealTemp')
  } else if (temp < 5) {
    score -= 1
    factors.push('factor.tooCold')
  } else if (temp > 30) {
    score -= 1
    factors.push('factor.tooHot')
  }

  // UV Index
  const uvIndex = weather.current.uvIndex ?? weather.hourly[0]?.uvIndex ?? 5
  if (uvIndex <= 5) {
    factors.push('factor.lowUV')
  } else if (uvIndex >= 8) {
    factors.push('factor.highUV')
  }

  // Wind
  if (weather.current.windSpeed < 20) {
    factors.push('factor.calmWind')
  } else if (weather.current.windSpeed > 40) {
    score -= 1
    factors.push('factor.strongWind')
  }

  return {
    score,
    factorKey: factors[0] || 'factor.neutral',
  }
}

/**
 * Legacy function for backwards compatibility
 * Used by the old fishing-only implementation
 */
export function calculatePikeActivity(
  weather: WeatherData,
  solunar: SolunarData,
  now: Date
): ActivityResult {
  return calculateActivity('fishing', weather, solunar, now, 'fr')
}

// Re-export getGoldenHours for backwards compatibility
export { getGoldenHours } from './helpers'
