import SunCalc from 'suncalc'
import type { SolunarPeriod } from './helpers'

export interface MoonData {
  illumination: number
  phase: number
  isWaxing: boolean
}

export interface SunData {
  rise: Date
  set: Date
}

export interface SolunarData {
  sun: SunData
  moon: MoonData
  major: SolunarPeriod[]
  minor: SolunarPeriod[]
}

/**
 * Calculate solunar data for a given location and date
 * Uses the suncalc library for astronomical calculations
 */
export function getSolunarData(lat: number, lon: number, date: Date): SolunarData {
  // Get sun times
  const sunTimes = SunCalc.getTimes(date, lat, lon)

  // Get moon illumination
  const moonIllum = SunCalc.getMoonIllumination(date)

  // Get moon position for transit calculations
  const moonTimes = SunCalc.getMoonTimes(date, lat, lon)

  // Moon phase: 0 = new, 0.25 = first quarter, 0.5 = full, 0.75 = last quarter
  const isWaxing = moonIllum.phase < 0.5

  // Calculate solunar periods
  // Major periods occur during moonrise and moonset (approximately 2 hours each)
  // Minor periods occur during moon transit (overhead and underfoot) (approximately 1 hour each)
  const major = calculateMajorPeriods(moonTimes, date)
  const minor = calculateMinorPeriods(lat, lon, date)

  return {
    sun: {
      rise: sunTimes.sunrise,
      set: sunTimes.sunset,
    },
    moon: {
      illumination: Math.round(moonIllum.fraction * 100),
      phase: moonIllum.phase,
      isWaxing,
    },
    major,
    minor,
  }
}

/**
 * Calculate major solunar periods (moonrise and moonset)
 * Major periods are approximately 2 hours long
 */
function calculateMajorPeriods(
  moonTimes: { rise?: Date; set?: Date },
  date: Date
): SolunarPeriod[] {
  const periods: SolunarPeriod[] = []
  const duration = 2 * 60 * 60 * 1000 // 2 hours in ms

  if (moonTimes.rise) {
    periods.push({
      start: new Date(moonTimes.rise.getTime() - duration / 2),
      end: new Date(moonTimes.rise.getTime() + duration / 2),
    })
  }

  if (moonTimes.set) {
    periods.push({
      start: new Date(moonTimes.set.getTime() - duration / 2),
      end: new Date(moonTimes.set.getTime() + duration / 2),
    })
  }

  // Sort by start time
  periods.sort((a, b) => a.start.getTime() - b.start.getTime())

  // Filter to only include periods that start today or later
  const dayStart = new Date(date)
  dayStart.setHours(0, 0, 0, 0)

  return periods.filter((p) => p.end >= dayStart)
}

/**
 * Calculate minor solunar periods (moon transit - overhead and underfoot)
 * Minor periods are approximately 1 hour long
 */
function calculateMinorPeriods(lat: number, lon: number, date: Date): SolunarPeriod[] {
  const periods: SolunarPeriod[] = []
  const duration = 1 * 60 * 60 * 1000 // 1 hour in ms

  // Calculate moon transit times
  // Transit occurs when the moon crosses the meridian (highest point)
  // Underfoot transit occurs ~12 hours later

  // Get moon position at different hours to find transit
  const transitTime = findMoonTransit(lat, lon, date)

  if (transitTime) {
    // Moon overhead (transit)
    periods.push({
      start: new Date(transitTime.getTime() - duration / 2),
      end: new Date(transitTime.getTime() + duration / 2),
    })

    // Moon underfoot (~12 hours 25 minutes after transit)
    const underfootTime = new Date(transitTime.getTime() + 12 * 60 * 60 * 1000 + 25 * 60 * 1000)
    periods.push({
      start: new Date(underfootTime.getTime() - duration / 2),
      end: new Date(underfootTime.getTime() + duration / 2),
    })
  }

  // Sort by start time
  periods.sort((a, b) => a.start.getTime() - b.start.getTime())

  // Filter to only include periods that haven't completely passed
  const now = new Date()
  return periods.filter((p) => p.end >= now)
}

/**
 * Find moon transit time (when moon is at highest altitude)
 */
function findMoonTransit(lat: number, lon: number, date: Date): Date | null {
  let maxAltitude = -Infinity
  let transitTime: Date | null = null

  // Check every 15 minutes
  for (let hour = 0; hour < 24; hour++) {
    for (let minute = 0; minute < 60; minute += 15) {
      const checkTime = new Date(date)
      checkTime.setHours(hour, minute, 0, 0)

      const moonPos = SunCalc.getMoonPosition(checkTime, lat, lon)

      if (moonPos.altitude > maxAltitude) {
        maxAltitude = moonPos.altitude
        transitTime = checkTime
      }
    }
  }

  return transitTime
}
