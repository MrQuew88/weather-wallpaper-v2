export type SportType = 'fishing' | 'mtb' | 'ski' | 'golf' | 'hiking'

export type SectionType =
  | 'activity'
  | 'forecast'
  | 'pressure'    // Fishing: pressure, clouds, precip
  | 'trail'       // MTB: soil moisture, rain 24h
  | 'snow'        // Ski: fresh snow, depth, freezing level
  | 'conditions'  // Golf: wind, rain probability
  | 'outdoor'     // Hiking: UV, visibility, feels like
  | 'solunar'     // Fishing only
  | 'sun'

export interface SportColors {
  background: string
  backgroundGradient: string
  accent: string
  accentSecondary: string
  text: string
  textSecondary: string
  textMuted: string
  textDim: string
  cardBg: string
  cardBorder: string
  divider: string
  dividerLight: string
  // Special colors
  starEmpty: string
  moonDark: string
  moonLight: string
}

export interface SportConfig {
  id: SportType
  sections: SectionType[]
  colors: SportColors
  weatherParams: {
    current: string[]
    hourly: string[]
  }
  useSolunar: boolean
}

export const sports: Record<SportType, SportConfig> = {
  fishing: {
    id: 'fishing',
    sections: ['activity', 'forecast', 'pressure', 'solunar', 'sun'],
    colors: {
      background: '#0d1b2a',
      backgroundGradient: 'linear-gradient(180deg, rgb(13, 27, 42) 0%, rgb(10, 22, 40) 30%, rgb(15, 29, 47) 70%, rgb(13, 25, 38) 100%)',
      accent: '#7dd3fc',
      accentSecondary: '#fbbf24',
      text: '#fcfcfc',
      textSecondary: '#d0d0d0',
      textMuted: '#94a3b8',
      textDim: '#64748b',
      cardBg: 'rgba(255, 255, 255, 0.02)',
      cardBorder: 'rgba(255, 255, 255, 0.04)',
      divider: 'rgba(148, 163, 184, 0.1)',
      dividerLight: 'rgba(148, 163, 184, 0.08)',
      starEmpty: '#374151',
      moonDark: '#1e293b',
      moonLight: '#e2e8f0',
    },
    weatherParams: {
      current: [
        'temperature_2m',
        'apparent_temperature',
        'relative_humidity_2m',
        'pressure_msl',
        'cloud_cover',
        'precipitation',
        'wind_speed_10m',
        'wind_direction_10m',
        'wind_gusts_10m',
      ],
      hourly: [
        'temperature_2m',
        'precipitation',
        'weather_code',
        'wind_speed_10m',
        'wind_gusts_10m',
        'wind_direction_10m',
        'pressure_msl',
      ],
    },
    useSolunar: true,
  },

  mtb: {
    id: 'mtb',
    sections: ['activity', 'forecast', 'trail', 'sun'],
    colors: {
      background: '#1a1a1a',
      backgroundGradient: 'linear-gradient(180deg, rgb(26, 26, 26) 0%, rgb(15, 15, 15) 30%, rgb(31, 31, 31) 70%, rgb(20, 20, 20) 100%)',
      accent: '#84cc16',
      accentSecondary: '#a3e635',
      text: '#fcfcfc',
      textSecondary: '#d0d0d0',
      textMuted: '#94a3b8',
      textDim: '#64748b',
      cardBg: 'rgba(255, 255, 255, 0.02)',
      cardBorder: 'rgba(255, 255, 255, 0.04)',
      divider: 'rgba(148, 163, 184, 0.1)',
      dividerLight: 'rgba(148, 163, 184, 0.08)',
      starEmpty: '#374151',
      moonDark: '#1e293b',
      moonLight: '#e2e8f0',
    },
    weatherParams: {
      current: [
        'temperature_2m',
        'apparent_temperature',
        'precipitation',
        'wind_speed_10m',
        'wind_direction_10m',
        'wind_gusts_10m',
        'relative_humidity_2m',
      ],
      hourly: [
        'temperature_2m',
        'precipitation',
        'precipitation_probability',
        'weather_code',
        'wind_speed_10m',
        'wind_gusts_10m',
        'wind_direction_10m',
        'rain',
        'soil_moisture_0_to_1cm',
      ],
    },
    useSolunar: false,
  },

  ski: {
    id: 'ski',
    sections: ['activity', 'forecast', 'snow', 'sun'],
    colors: {
      background: '#f8fafc',
      backgroundGradient: 'linear-gradient(180deg, rgb(248, 250, 252) 0%, rgb(226, 232, 240) 30%, rgb(241, 245, 249) 70%, rgb(248, 250, 252) 100%)',
      accent: '#0ea5e9',
      accentSecondary: '#0284c7',
      text: '#0f172a',
      textSecondary: '#475569',
      textMuted: '#64748b',
      textDim: '#94a3b8',
      cardBg: 'rgba(0, 0, 0, 0.02)',
      cardBorder: 'rgba(0, 0, 0, 0.04)',
      divider: 'rgba(15, 23, 42, 0.1)',
      dividerLight: 'rgba(15, 23, 42, 0.08)',
      starEmpty: '#cbd5e1',
      moonDark: '#334155',
      moonLight: '#f1f5f9',
    },
    weatherParams: {
      current: [
        'temperature_2m',
        'apparent_temperature',
        'weather_code',
        'wind_speed_10m',
        'wind_direction_10m',
        'wind_gusts_10m',
        'snow_depth',
      ],
      hourly: [
        'temperature_2m',
        'snowfall',
        'weather_code',
        'wind_speed_10m',
        'wind_gusts_10m',
        'wind_direction_10m',
        'visibility',
        'freezing_level_height',
      ],
    },
    useSolunar: false,
  },

  golf: {
    id: 'golf',
    sections: ['activity', 'forecast', 'conditions', 'sun'],
    colors: {
      background: '#f5f5f0',
      backgroundGradient: 'linear-gradient(180deg, #f5f5f0 0%, #e8e8e0 30%, #f0f0e8 70%, #f5f5f0 100%)',
      accent: '#166534',
      accentSecondary: '#15803d',
      text: '#1a1a1a',
      textSecondary: '#4a4a4a',
      textMuted: '#737373',
      textDim: '#a3a3a3',
      cardBg: 'rgba(0, 0, 0, 0.02)',
      cardBorder: 'rgba(0, 0, 0, 0.04)',
      divider: 'rgba(26, 26, 26, 0.1)',
      dividerLight: 'rgba(26, 26, 26, 0.08)',
      starEmpty: '#d4d4d4',
      moonDark: '#525252',
      moonLight: '#fafaf9',
    },
    weatherParams: {
      current: [
        'temperature_2m',
        'apparent_temperature',
        'weather_code',
        'wind_speed_10m',
        'wind_direction_10m',
        'wind_gusts_10m',
        'precipitation',
      ],
      hourly: [
        'temperature_2m',
        'precipitation_probability',
        'weather_code',
        'wind_speed_10m',
        'wind_gusts_10m',
        'wind_direction_10m',
        'precipitation',
      ],
    },
    useSolunar: false,
  },

  hiking: {
    id: 'hiking',
    sections: ['activity', 'forecast', 'outdoor', 'sun'],
    colors: {
      background: '#292524',
      backgroundGradient: 'linear-gradient(180deg, rgb(41, 37, 36) 0%, rgb(28, 25, 23) 30%, rgb(68, 64, 60) 70%, rgb(41, 37, 36) 100%)',
      accent: '#fb923c',
      accentSecondary: '#fbbf24',
      text: '#fcfcfc',
      textSecondary: '#d0d0d0',
      textMuted: '#a8a29e',
      textDim: '#78716c',
      cardBg: 'rgba(255, 255, 255, 0.02)',
      cardBorder: 'rgba(255, 255, 255, 0.04)',
      divider: 'rgba(168, 162, 158, 0.1)',
      dividerLight: 'rgba(168, 162, 158, 0.08)',
      starEmpty: '#57534e',
      moonDark: '#44403c',
      moonLight: '#e7e5e4',
    },
    weatherParams: {
      current: [
        'temperature_2m',
        'apparent_temperature',
        'weather_code',
        'wind_speed_10m',
        'wind_direction_10m',
        'wind_gusts_10m',
        'uv_index',
      ],
      hourly: [
        'temperature_2m',
        'precipitation_probability',
        'weather_code',
        'wind_speed_10m',
        'wind_gusts_10m',
        'wind_direction_10m',
        'uv_index',
        'visibility',
      ],
    },
    useSolunar: false,
  },
}

export function isValidSport(sport: string): sport is SportType {
  return ['fishing', 'mtb', 'ski', 'golf', 'hiking'].includes(sport)
}

export function getSportConfig(sport: SportType): SportConfig {
  return sports[sport]
}
