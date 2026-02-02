import { sports, type SportType } from './sports'

export interface HourlyForecast {
  time: string
  temperature: number
  precipitation: number
  precipitationProbability: number
  weatherCode: number
  windSpeed: number
  windGusts: number
  windDirection: number
  // Optional sport-specific
  snowfall?: number
  visibility?: number
  uvIndex?: number
  soilMoisture?: number
  pressure?: number
  freezingLevel?: number
}

export interface CurrentWeather {
  temperature: number
  feelsLike: number
  humidity: number
  pressure: number
  cloudCover: number
  precipitation: number
  windSpeed: number
  windDirection: number
  windGusts: number
  weatherCode: number
  // Optional sport-specific
  uvIndex?: number
  visibility?: number
  snowDepth?: number
}

export interface WeatherData {
  current: CurrentWeather
  hourly: HourlyForecast[]
  pressureTrend: 'rising' | 'falling' | 'stable'
  // Sport-specific aggregates
  rain24h?: number
  snowfall24h?: number
  avgSoilMoisture?: number
}

/**
 * Fetch weather data from Open-Meteo API
 */
export async function getWeatherData(
  lat: number,
  lon: number,
  sport: SportType = 'fishing'
): Promise<WeatherData> {
  const config = sports[sport]

  // Build API URL with sport-specific parameters
  const currentParams = config.weatherParams.current.join(',')
  const hourlyParams = config.weatherParams.hourly.join(',')

  const url = new URL('https://api.open-meteo.com/v1/forecast')
  url.searchParams.set('latitude', lat.toString())
  url.searchParams.set('longitude', lon.toString())
  url.searchParams.set('current', currentParams)
  url.searchParams.set('hourly', hourlyParams)
  url.searchParams.set('timezone', 'auto')
  url.searchParams.set('forecast_days', '2')

  // Add past days for 24h rain/snow calculation
  if (sport === 'mtb' || sport === 'ski') {
    url.searchParams.set('past_days', '1')
  }

  const response = await fetch(url.toString())

  if (!response.ok) {
    throw new Error(`Weather API error: ${response.status}`)
  }

  const data = await response.json()

  // Parse current weather
  const current = parseCurrentWeather(data.current, data.current_units)

  // Parse hourly forecast (next 12 hours)
  const now = new Date()
  const hourly = parseHourlyForecast(data.hourly, now, sport)

  // Calculate pressure trend from hourly data
  const pressureTrend = calculatePressureTrend(data.hourly)

  // Calculate sport-specific aggregates
  const aggregates = calculateAggregates(data.hourly, now, sport)

  return {
    current,
    hourly,
    pressureTrend,
    ...aggregates,
  }
}

function parseCurrentWeather(
  current: Record<string, number>,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _units: Record<string, string>
): CurrentWeather {
  return {
    temperature: current.temperature_2m ?? 0,
    feelsLike: current.apparent_temperature ?? current.temperature_2m ?? 0,
    humidity: current.relative_humidity_2m ?? 0,
    pressure: current.pressure_msl ?? 1013,
    cloudCover: current.cloud_cover ?? 0,
    precipitation: current.precipitation ?? 0,
    windSpeed: current.wind_speed_10m ?? 0,
    windDirection: current.wind_direction_10m ?? 0,
    windGusts: current.wind_gusts_10m ?? 0,
    weatherCode: current.weather_code ?? 0,
    uvIndex: current.uv_index,
    visibility: current.visibility,
    snowDepth: current.snow_depth,
  }
}

function parseHourlyForecast(
  hourly: Record<string, (number | string)[]>,
  now: Date,
  sport: SportType
): HourlyForecast[] {
  const times = hourly.time as string[]
  const result: HourlyForecast[] = []

  // Find current hour index
  const nowHour = now.toISOString().slice(0, 13)
  let startIndex = times.findIndex((t) => t.startsWith(nowHour))
  if (startIndex === -1) startIndex = 0

  // Get next 12 hours
  for (let i = startIndex; i < Math.min(startIndex + 12, times.length); i++) {
    const forecast: HourlyForecast = {
      time: times[i] as string,
      temperature: (hourly.temperature_2m?.[i] as number) ?? 0,
      precipitation: (hourly.precipitation?.[i] as number) ?? 0,
      precipitationProbability: (hourly.precipitation_probability?.[i] as number) ?? 0,
      weatherCode: (hourly.weather_code?.[i] as number) ?? 0,
      windSpeed: (hourly.wind_speed_10m?.[i] as number) ?? 0,
      windGusts: (hourly.wind_gusts_10m?.[i] as number) ?? 0,
      windDirection: (hourly.wind_direction_10m?.[i] as number) ?? 0,
    }

    // Sport-specific fields
    if (sport === 'ski') {
      forecast.snowfall = (hourly.snowfall?.[i] as number) ?? 0
      forecast.visibility = (hourly.visibility?.[i] as number) ?? 10000
      forecast.freezingLevel = (hourly.freezing_level_height?.[i] as number) ?? 0
    }

    if (sport === 'hiking') {
      forecast.uvIndex = (hourly.uv_index?.[i] as number) ?? 0
      forecast.visibility = (hourly.visibility?.[i] as number) ?? 10000
    }

    if (sport === 'mtb') {
      forecast.soilMoisture = (hourly.soil_moisture_0_to_1cm?.[i] as number) ?? 0
    }

    if (sport === 'fishing') {
      forecast.pressure = (hourly.pressure_msl?.[i] as number) ?? 1013
    }

    result.push(forecast)
  }

  return result
}

function calculatePressureTrend(
  hourly: Record<string, (number | string)[]>
): 'rising' | 'falling' | 'stable' {
  const pressures = hourly.pressure_msl as number[] | undefined

  if (!pressures || pressures.length < 6) {
    return 'stable'
  }

  // Compare pressure from 6 hours ago to now
  const recentIndex = Math.max(0, pressures.length - 1)
  const pastIndex = Math.max(0, recentIndex - 6)

  const diff = pressures[recentIndex] - pressures[pastIndex]

  if (diff > 2) return 'rising'
  if (diff < -2) return 'falling'
  return 'stable'
}

function calculateAggregates(
  hourly: Record<string, (number | string)[]>,
  now: Date,
  sport: SportType
): Partial<WeatherData> {
  const result: Partial<WeatherData> = {}

  // Find index for 24 hours ago
  const times = hourly.time as string[]
  const now24hAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000)
  const now24hAgoStr = now24hAgo.toISOString().slice(0, 13)
  const nowStr = now.toISOString().slice(0, 13)

  const startIndex = times.findIndex((t) => t.startsWith(now24hAgoStr))
  const endIndex = times.findIndex((t) => t.startsWith(nowStr))

  if (sport === 'mtb') {
    // Calculate 24h rain total
    const rain = hourly.rain as number[] | undefined
    const precip = hourly.precipitation as number[] | undefined

    if (rain || precip) {
      const rainData = rain || precip || []
      let total = 0
      for (let i = Math.max(0, startIndex); i <= endIndex && i < rainData.length; i++) {
        total += rainData[i] || 0
      }
      result.rain24h = Math.round(total * 10) / 10
    }

    // Average soil moisture
    const soilMoisture = hourly.soil_moisture_0_to_1cm as number[] | undefined
    if (soilMoisture && soilMoisture.length > 0) {
      const recentMoisture = soilMoisture.slice(-6)
      result.avgSoilMoisture =
        recentMoisture.reduce((a, b) => a + b, 0) / recentMoisture.length
    }
  }

  if (sport === 'ski') {
    // Calculate 24h snowfall total
    const snowfall = hourly.snowfall as number[] | undefined
    if (snowfall) {
      let total = 0
      for (let i = Math.max(0, startIndex); i <= endIndex && i < snowfall.length; i++) {
        total += snowfall[i] || 0
      }
      result.snowfall24h = Math.round(total * 10) / 10
    }
  }

  return result
}
