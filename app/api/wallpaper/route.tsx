/**
 * Route API pour la génération du fond d'écran météo
 * Multi-sport: fishing, mtb, ski, golf, hiking
 * Multi-lang: fr, en, de, es, it
 * Ratio d'échelle: 330×716px → 1290×2796px (×3.9)
 */

import { ImageResponse } from '@vercel/og'
import { getWeatherData } from '../../../lib/weather'
import { getSolunarData } from '../../../lib/solunar'
import { calculateActivity, getGoldenHours } from '../../../lib/activity'
import { sports, isValidSport, type SportType, type SportColors } from '../../../lib/sports'
import { t, isValidLang, type Lang } from '../../../lib/i18n'
import {
  getWeatherEmoji,
  formatTime,
  formatHourFromISO,
  getPressureTrendArrow,
  getNextPeriod,
  formatSolunarPeriod,
  getWindDirectionLabel,
  getMoonPhaseName,
  getTrailCondition,
} from '../../../lib/helpers'

export const runtime = 'edge'

// Dimensions (iPhone 15 Pro Max)
const WIDTH = 1290
const HEIGHT = 2796

// Safe zones en pourcentage
const SAFE_ZONE_TOP = Math.round(HEIGHT * 0.25) // 25% = 699px
const SAFE_ZONE_BOTTOM = Math.round(HEIGHT * 0.05) // 5% = 140px

// Ratio d'échelle (330px → 1290px)
const SCALE = 3.9

// Helpers pour conversion
const px = (value: number) => Math.round(value * SCALE)

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)

  const lat = parseFloat(searchParams.get('lat') || '0')
  const lon = parseFloat(searchParams.get('lon') || '0')
  const name = searchParams.get('name') || 'Position'
  const region = searchParams.get('region') || ''

  // Sport parameter (default: fishing)
  const sportParam = searchParams.get('sport') || 'fishing'
  const sport: SportType = isValidSport(sportParam) ? sportParam : 'fishing'

  // Language parameter (default: fr)
  const langParam = searchParams.get('lang') || 'fr'
  const lang: Lang = isValidLang(langParam) ? langParam : 'fr'

  if (lat === 0 && lon === 0) {
    return new Response('Paramètres lat et lon requis', { status: 400 })
  }

  try {
    const baseUrl = new URL(request.url).origin
    const sportConfig = sports[sport]
    const colors = sportConfig.colors

    const [fontRegular, fontMedium, fontBold, fontExtraBold] = await Promise.all([
      fetch(`${baseUrl}/fonts/JetBrainsMono-Regular.ttf`).then((res) => {
        if (!res.ok) throw new Error(`Font Regular: ${res.status}`)
        return res.arrayBuffer()
      }),
      fetch(`${baseUrl}/fonts/JetBrainsMono-Medium.ttf`).then((res) => {
        if (!res.ok) throw new Error(`Font Medium: ${res.status}`)
        return res.arrayBuffer()
      }),
      fetch(`${baseUrl}/fonts/JetBrainsMono-Bold.ttf`).then((res) => {
        if (!res.ok) throw new Error(`Font Bold: ${res.status}`)
        return res.arrayBuffer()
      }),
      fetch(`${baseUrl}/fonts/JetBrainsMono-ExtraBold.ttf`).then((res) => {
        if (!res.ok) throw new Error(`Font ExtraBold: ${res.status}`)
        return res.arrayBuffer()
      }),
    ])

    // Récupération des données
    const weather = await getWeatherData(lat, lon, sport)
    const now = new Date()

    // Solunar data only for fishing
    const solunar = sportConfig.useSolunar ? getSolunarData(lat, lon, now) : null

    // Calcul de l'indice d'activité
    const activity = calculateActivity(sport, weather, solunar, now, lang)

    // Golden hours (for fishing, mtb, hiking)
    const goldenHours =
      solunar || sport === 'mtb' || sport === 'hiking'
        ? getGoldenHours(
            solunar?.sun.rise || new Date(now.setHours(6, 30)),
            solunar?.sun.set || new Date(now.setHours(20, 0))
          )
        : null

    // Solunar display data (fishing only)
    let majorDisplay = { time: '', countdown: '' }
    let minorDisplay = { time: '', countdown: '' }
    let moonIllumination = 0
    let moonGradientStop = 50

    if (solunar) {
      const nextMajor = getNextPeriod(solunar.major, now)
      const nextMinor = getNextPeriod(solunar.minor, now)
      majorDisplay = formatSolunarPeriod(
        nextMajor?.period || null,
        now,
        nextMajor?.status || null,
        lang
      )
      minorDisplay = formatSolunarPeriod(
        nextMinor?.period || null,
        now,
        nextMinor?.status || null,
        lang
      )
      moonIllumination = solunar.moon.illumination
      moonGradientStop = 100 - moonIllumination
    }

    return new ImageResponse(
      (
        <div
          style={{
            width: WIDTH,
            height: HEIGHT,
            display: 'flex',
            flexDirection: 'column',
            fontFamily: 'JetBrains Mono',
            background: colors.backgroundGradient,
          }}
        >
          {/* Safe zone top - 25% */}
          <div style={{ height: SAFE_ZONE_TOP, display: 'flex', flexShrink: 0 }} />

          {/* Content */}
          <div
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              padding: `0 ${px(20)}px`,
              paddingBottom: px(24),
              gap: px(16),
            }}
          >
            {/* Location + Activity */}
            <LocationSection
              name={name}
              region={region}
              activity={activity}
              colors={colors}
            />

            {/* Section Prévisions */}
            <ForecastSection
              weather={weather}
              colors={colors}
              lang={lang}
            />

            {/* Sport-specific section */}
            {sport === 'fishing' && (
              <PressureSection weather={weather} colors={colors} lang={lang} />
            )}
            {sport === 'mtb' && (
              <TrailSection weather={weather} colors={colors} lang={lang} />
            )}
            {sport === 'ski' && (
              <SnowSection weather={weather} colors={colors} lang={lang} />
            )}
            {sport === 'golf' && (
              <ConditionsSection weather={weather} colors={colors} lang={lang} />
            )}
            {sport === 'hiking' && (
              <OutdoorSection weather={weather} colors={colors} lang={lang} />
            )}

            {/* Solunar (fishing only) */}
            {sport === 'fishing' && solunar && (
              <SolunarSection
                solunar={solunar}
                majorDisplay={majorDisplay}
                minorDisplay={minorDisplay}
                moonIllumination={moonIllumination}
                moonGradientStop={moonGradientStop}
                colors={colors}
                lang={lang}
              />
            )}

            {/* Section Soleil */}
            {solunar && goldenHours && (
              <SunSection
                solunar={solunar}
                goldenHours={goldenHours}
                colors={colors}
                lang={lang}
                showGolden={sport === 'fishing' || sport === 'mtb' || sport === 'hiking'}
              />
            )}
          </div>

          {/* Safe zone bottom - 5% */}
          <div style={{ height: SAFE_ZONE_BOTTOM, display: 'flex', flexShrink: 0 }} />
        </div>
      ),
      {
        width: WIDTH,
        height: HEIGHT,
        fonts: [
          { name: 'JetBrains Mono', data: fontRegular, style: 'normal', weight: 400 },
          { name: 'JetBrains Mono', data: fontMedium, style: 'normal', weight: 500 },
          { name: 'JetBrains Mono', data: fontBold, style: 'normal', weight: 700 },
          { name: 'JetBrains Mono', data: fontExtraBold, style: 'normal', weight: 800 },
        ],
      }
    )
  } catch (error) {
    console.error('Erreur génération wallpaper:', error)
    return new Response(
      `Erreur lors de la génération: ${error instanceof Error ? error.message : 'inconnue'}`,
      { status: 500 }
    )
  }
}

// ============================================================================
// SECTION COMPONENTS
// ============================================================================

interface LocationSectionProps {
  name: string
  region: string
  activity: {
    score: number
    label: string
    mainFactor: string
    color: string
  }
  colors: SportColors
}

function LocationSection({ name, region, activity, colors }: LocationSectionProps) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: px(8) }}>
      {/* Location */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: px(2) }}>
        <span
          style={{
            fontSize: px(16),
            fontWeight: 800,
            color: colors.text,
            textTransform: 'uppercase',
            letterSpacing: px(0.24),
          }}
        >
          {name}
        </span>
        {region && (
          <span
            style={{
              fontSize: px(12),
              fontWeight: 400,
              color: colors.textSecondary,
              letterSpacing: px(0.39),
            }}
          >
            {region}
          </span>
        )}
      </div>

      {/* Activity Index */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: px(4), marginTop: px(6) }}>
        {/* Stars + Label */}
        <div style={{ display: 'flex', alignItems: 'center', gap: px(8) }}>
          {/* Stars */}
          <div style={{ display: 'flex', gap: px(2) }}>
            {[1, 2, 3, 4, 5].map((i) => (
              <span
                key={i}
                style={{
                  fontSize: px(10),
                  color: i <= activity.score ? colors.accentSecondary : colors.starEmpty,
                }}
              >
                ★
              </span>
            ))}
          </div>
          {/* Label */}
          <span
            style={{
              fontSize: px(12),
              fontWeight: 800,
              color: activity.color,
              textTransform: 'uppercase',
            }}
          >
            {activity.label}
          </span>
        </div>
        {/* Main Factor */}
        <span
          style={{
            fontSize: px(9),
            fontWeight: 400,
            color: colors.textMuted,
          }}
        >
          {activity.mainFactor}
        </span>
      </div>
    </div>
  )
}

interface ForecastSectionProps {
  weather: Awaited<ReturnType<typeof getWeatherData>>
  colors: SportColors
  lang: Lang
}

function ForecastSection({ weather, colors, lang }: ForecastSectionProps) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: px(6),
          marginBottom: px(10),
        }}
      >
        <span
          style={{
            fontSize: px(14),
            fontWeight: 800,
            color: colors.text,
            textTransform: 'uppercase',
            letterSpacing: px(1.1),
          }}
        >
          {t(lang, 'section.forecast')}
        </span>
        <div style={{ flex: 1, height: 1, background: colors.divider, display: 'flex' }} />
      </div>

      {/* Forecast cards */}
      <div style={{ display: 'flex', gap: px(7), justifyContent: 'center' }}>
        {weather.hourly.slice(0, 3).map((hour, index) => (
          <div
            key={index}
            style={{
              width: px(92),
              background: colors.cardBg,
              border: `1px solid ${colors.cardBorder}`,
              borderRadius: px(20),
              padding: `${px(8)}px ${px(7)}px`,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: px(4),
            }}
          >
            {/* Heure */}
            <span style={{ fontSize: px(11), fontWeight: 700, color: colors.textMuted }}>
              {formatHourFromISO(hour.time)}
            </span>

            {/* Icône + Température */}
            <div style={{ display: 'flex', alignItems: 'center', gap: px(3) }}>
              <span style={{ fontSize: px(12) }}>{getWeatherEmoji(hour.weatherCode)}</span>
              <span style={{ fontSize: px(13), fontWeight: 800, color: colors.text }}>
                {Math.round(hour.temperature)}°
              </span>
            </div>

            {/* Vent + Rafales + Direction */}
            <div style={{ display: 'flex', alignItems: 'center', gap: px(2) }}>
              <span style={{ fontSize: px(10), fontWeight: 700, color: colors.accent }}>
                {Math.round(hour.windSpeed)}
              </span>
              <span style={{ fontSize: px(9), color: colors.textDim }}>
                ({Math.round(hour.windGusts)})
              </span>
              <span style={{ fontSize: px(9), fontWeight: 600, color: colors.textMuted }}>
                {getWindDirectionLabel(hour.windDirection)}
              </span>
            </div>

            {/* Précipitations */}
            <div
              style={{
                display: 'flex',
                width: '100%',
                paddingTop: px(3),
                borderTop: `1px solid ${colors.dividerLight}`,
                justifyContent: 'center',
              }}
            >
              <span
                style={{
                  fontSize: px(10),
                  fontWeight: 500,
                  color: hour.precipitation > 0 ? colors.accent : colors.textMuted,
                }}
              >
                {hour.precipitation > 0 ? `${hour.precipitation.toFixed(1)}mm` : '0mm'}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

interface PressureSectionProps {
  weather: Awaited<ReturnType<typeof getWeatherData>>
  colors: SportColors
  lang: Lang
}

function PressureSection({ weather, colors, lang }: PressureSectionProps) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: px(6),
          marginBottom: px(10),
        }}
      >
        <span
          style={{
            fontSize: px(14),
            fontWeight: 800,
            color: colors.text,
            textTransform: 'uppercase',
            letterSpacing: px(1.1),
          }}
        >
          {t(lang, 'section.pressure')}
        </span>
        <div style={{ flex: 1, height: 1, background: colors.divider, display: 'flex' }} />
      </div>

      {/* Grid - 3 colonnes */}
      <div style={{ display: 'flex', gap: px(11), justifyContent: 'center' }}>
        {/* Pression */}
        <div
          style={{
            width: px(90),
            display: 'flex',
            flexDirection: 'column',
            gap: px(4),
            alignItems: 'center',
          }}
        >
          <span
            style={{
              fontSize: px(10),
              fontWeight: 400,
              color: colors.textSecondary,
              textTransform: 'uppercase',
              letterSpacing: px(0.5),
            }}
          >
            {t(lang, 'label.pressure')}
          </span>
          <div style={{ display: 'flex', alignItems: 'baseline' }}>
            <span style={{ fontSize: px(12), fontWeight: 800, color: colors.text }}>
              {Math.round(weather.current.pressure)}
            </span>
            <span style={{ fontSize: px(8), fontWeight: 400, color: colors.textMuted, marginLeft: 2 }}>
              {t(lang, 'unit.hPa')}
            </span>
            <span style={{ fontSize: px(10), fontWeight: 700, color: colors.accent, marginLeft: 4 }}>
              {getPressureTrendArrow(weather.pressureTrend)}
            </span>
          </div>
        </div>

        {/* Nuages */}
        <div
          style={{
            width: px(90),
            display: 'flex',
            flexDirection: 'column',
            gap: px(4),
            alignItems: 'center',
          }}
        >
          <span
            style={{
              fontSize: px(10),
              fontWeight: 400,
              color: colors.textSecondary,
              textTransform: 'uppercase',
              letterSpacing: px(0.5),
            }}
          >
            {t(lang, 'label.clouds')}
          </span>
          <div style={{ display: 'flex', alignItems: 'baseline' }}>
            <span style={{ fontSize: px(12), fontWeight: 800, color: colors.text }}>
              {weather.current.cloudCover}
            </span>
            <span style={{ fontSize: px(8), fontWeight: 400, color: colors.textMuted, marginLeft: 2 }}>
              {t(lang, 'unit.percent')}
            </span>
          </div>
        </div>

        {/* Précip */}
        <div
          style={{
            width: px(90),
            display: 'flex',
            flexDirection: 'column',
            gap: px(4),
            alignItems: 'center',
          }}
        >
          <span
            style={{
              fontSize: px(10),
              fontWeight: 400,
              color: colors.textSecondary,
              textTransform: 'uppercase',
              letterSpacing: px(0.5),
            }}
          >
            {t(lang, 'label.precip')}
          </span>
          <div style={{ display: 'flex', alignItems: 'baseline' }}>
            <span style={{ fontSize: px(12), fontWeight: 800, color: colors.text }}>
              {weather.current.precipitation > 0 ? weather.current.precipitation.toFixed(1) : '0'}
            </span>
            <span style={{ fontSize: px(8), fontWeight: 400, color: colors.textMuted, marginLeft: 2 }}>
              {t(lang, 'unit.mm')}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}

interface TrailSectionProps {
  weather: Awaited<ReturnType<typeof getWeatherData>>
  colors: SportColors
  lang: Lang
}

function TrailSection({ weather, colors, lang }: TrailSectionProps) {
  const rain24h = weather.rain24h ?? 0
  const soilMoisture = weather.avgSoilMoisture ?? 0.2
  const trailCondition = getTrailCondition(soilMoisture, rain24h, lang)

  return (
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: px(6),
          marginBottom: px(10),
        }}
      >
        <span
          style={{
            fontSize: px(14),
            fontWeight: 800,
            color: colors.text,
            textTransform: 'uppercase',
            letterSpacing: px(1.1),
          }}
        >
          {t(lang, 'section.trail')}
        </span>
        <div style={{ flex: 1, height: 1, background: colors.divider, display: 'flex' }} />
      </div>

      {/* Grid - 3 colonnes */}
      <div style={{ display: 'flex', gap: px(11), justifyContent: 'center' }}>
        {/* Sol */}
        <div
          style={{
            width: px(90),
            display: 'flex',
            flexDirection: 'column',
            gap: px(4),
            alignItems: 'center',
          }}
        >
          <span
            style={{
              fontSize: px(10),
              fontWeight: 400,
              color: colors.textSecondary,
              textTransform: 'uppercase',
              letterSpacing: px(0.5),
            }}
          >
            {t(lang, 'label.soilMoisture')}
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: px(3) }}>
            <span style={{ fontSize: px(12), fontWeight: 800, color: colors.text }}>
              {trailCondition.label}
            </span>
            <span style={{ fontSize: px(10), color: trailCondition.isGood ? colors.accent : colors.accentSecondary }}>
              {trailCondition.isGood ? '✓' : '!'}
            </span>
          </div>
        </div>

        {/* Pluie 24h */}
        <div
          style={{
            width: px(90),
            display: 'flex',
            flexDirection: 'column',
            gap: px(4),
            alignItems: 'center',
          }}
        >
          <span
            style={{
              fontSize: px(10),
              fontWeight: 400,
              color: colors.textSecondary,
              textTransform: 'uppercase',
              letterSpacing: px(0.5),
            }}
          >
            {t(lang, 'label.rain24h')}
          </span>
          <div style={{ display: 'flex', alignItems: 'baseline' }}>
            <span style={{ fontSize: px(12), fontWeight: 800, color: colors.text }}>
              {rain24h.toFixed(1)}
            </span>
            <span style={{ fontSize: px(8), fontWeight: 400, color: colors.textMuted, marginLeft: 2 }}>
              {t(lang, 'unit.mm')}
            </span>
          </div>
        </div>

        {/* Humidité */}
        <div
          style={{
            width: px(90),
            display: 'flex',
            flexDirection: 'column',
            gap: px(4),
            alignItems: 'center',
          }}
        >
          <span
            style={{
              fontSize: px(10),
              fontWeight: 400,
              color: colors.textSecondary,
              textTransform: 'uppercase',
              letterSpacing: px(0.5),
            }}
          >
            {t(lang, 'label.humidity')}
          </span>
          <div style={{ display: 'flex', alignItems: 'baseline' }}>
            <span style={{ fontSize: px(12), fontWeight: 800, color: colors.text }}>
              {weather.current.humidity}
            </span>
            <span style={{ fontSize: px(8), fontWeight: 400, color: colors.textMuted, marginLeft: 2 }}>
              {t(lang, 'unit.percent')}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}

interface SnowSectionProps {
  weather: Awaited<ReturnType<typeof getWeatherData>>
  colors: SportColors
  lang: Lang
}

function SnowSection({ weather, colors, lang }: SnowSectionProps) {
  const snowfall24h = weather.snowfall24h ?? 0
  const snowDepth = weather.current.snowDepth ?? 0
  const freezingLevel = weather.hourly[0]?.freezingLevel ?? 0

  return (
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: px(6),
          marginBottom: px(10),
        }}
      >
        <span
          style={{
            fontSize: px(14),
            fontWeight: 800,
            color: colors.text,
            textTransform: 'uppercase',
            letterSpacing: px(1.1),
          }}
        >
          {t(lang, 'section.snow')}
        </span>
        <div style={{ flex: 1, height: 1, background: colors.divider, display: 'flex' }} />
      </div>

      {/* Grid - 3 colonnes */}
      <div style={{ display: 'flex', gap: px(11), justifyContent: 'center' }}>
        {/* Neige fraîche */}
        <div
          style={{
            width: px(90),
            display: 'flex',
            flexDirection: 'column',
            gap: px(4),
            alignItems: 'center',
          }}
        >
          <span
            style={{
              fontSize: px(10),
              fontWeight: 400,
              color: colors.textSecondary,
              textTransform: 'uppercase',
              letterSpacing: px(0.5),
            }}
          >
            {t(lang, 'label.freshSnow')}
          </span>
          <div style={{ display: 'flex', alignItems: 'baseline' }}>
            <span style={{ fontSize: px(12), fontWeight: 800, color: colors.text }}>
              {snowfall24h.toFixed(0)}
            </span>
            <span style={{ fontSize: px(8), fontWeight: 400, color: colors.textMuted, marginLeft: 2 }}>
              {t(lang, 'unit.cm')}
            </span>
          </div>
        </div>

        {/* Cumul */}
        <div
          style={{
            width: px(90),
            display: 'flex',
            flexDirection: 'column',
            gap: px(4),
            alignItems: 'center',
          }}
        >
          <span
            style={{
              fontSize: px(10),
              fontWeight: 400,
              color: colors.textSecondary,
              textTransform: 'uppercase',
              letterSpacing: px(0.5),
            }}
          >
            {t(lang, 'label.snowDepth')}
          </span>
          <div style={{ display: 'flex', alignItems: 'baseline' }}>
            <span style={{ fontSize: px(12), fontWeight: 800, color: colors.text }}>
              {Math.round(snowDepth)}
            </span>
            <span style={{ fontSize: px(8), fontWeight: 400, color: colors.textMuted, marginLeft: 2 }}>
              {t(lang, 'unit.cm')}
            </span>
          </div>
        </div>

        {/* Iso 0° */}
        <div
          style={{
            width: px(90),
            display: 'flex',
            flexDirection: 'column',
            gap: px(4),
            alignItems: 'center',
          }}
        >
          <span
            style={{
              fontSize: px(10),
              fontWeight: 400,
              color: colors.textSecondary,
              textTransform: 'uppercase',
              letterSpacing: px(0.5),
            }}
          >
            {t(lang, 'label.freezingLevel')}
          </span>
          <div style={{ display: 'flex', alignItems: 'baseline' }}>
            <span style={{ fontSize: px(12), fontWeight: 800, color: colors.text }}>
              {Math.round(freezingLevel)}
            </span>
            <span style={{ fontSize: px(8), fontWeight: 400, color: colors.textMuted, marginLeft: 2 }}>
              {t(lang, 'unit.m')}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}

interface ConditionsSectionProps {
  weather: Awaited<ReturnType<typeof getWeatherData>>
  colors: SportColors
  lang: Lang
}

function ConditionsSection({ weather, colors, lang }: ConditionsSectionProps) {
  const rainProb = weather.hourly[0]?.precipitationProbability ?? 0

  return (
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: px(6),
          marginBottom: px(10),
        }}
      >
        <span
          style={{
            fontSize: px(14),
            fontWeight: 800,
            color: colors.text,
            textTransform: 'uppercase',
            letterSpacing: px(1.1),
          }}
        >
          {t(lang, 'section.conditions')}
        </span>
        <div style={{ flex: 1, height: 1, background: colors.divider, display: 'flex' }} />
      </div>

      {/* Grid - 3 colonnes */}
      <div style={{ display: 'flex', gap: px(11), justifyContent: 'center' }}>
        {/* Vent */}
        <div
          style={{
            width: px(90),
            display: 'flex',
            flexDirection: 'column',
            gap: px(4),
            alignItems: 'center',
          }}
        >
          <span
            style={{
              fontSize: px(10),
              fontWeight: 400,
              color: colors.textSecondary,
              textTransform: 'uppercase',
              letterSpacing: px(0.5),
            }}
          >
            {t(lang, 'label.wind')}
          </span>
          <div style={{ display: 'flex', alignItems: 'baseline' }}>
            <span style={{ fontSize: px(12), fontWeight: 800, color: colors.text }}>
              {Math.round(weather.current.windSpeed)}
            </span>
            <span style={{ fontSize: px(8), fontWeight: 400, color: colors.textMuted, marginLeft: 2 }}>
              {t(lang, 'unit.kmh')}
            </span>
          </div>
        </div>

        {/* Risque pluie */}
        <div
          style={{
            width: px(90),
            display: 'flex',
            flexDirection: 'column',
            gap: px(4),
            alignItems: 'center',
          }}
        >
          <span
            style={{
              fontSize: px(10),
              fontWeight: 400,
              color: colors.textSecondary,
              textTransform: 'uppercase',
              letterSpacing: px(0.5),
            }}
          >
            {t(lang, 'label.rainChance')}
          </span>
          <div style={{ display: 'flex', alignItems: 'baseline' }}>
            <span style={{ fontSize: px(12), fontWeight: 800, color: colors.text }}>
              {rainProb}
            </span>
            <span style={{ fontSize: px(8), fontWeight: 400, color: colors.textMuted, marginLeft: 2 }}>
              {t(lang, 'unit.percent')}
            </span>
          </div>
        </div>

        {/* Température */}
        <div
          style={{
            width: px(90),
            display: 'flex',
            flexDirection: 'column',
            gap: px(4),
            alignItems: 'center',
          }}
        >
          <span
            style={{
              fontSize: px(10),
              fontWeight: 400,
              color: colors.textSecondary,
              textTransform: 'uppercase',
              letterSpacing: px(0.5),
            }}
          >
            {t(lang, 'label.temp')}
          </span>
          <div style={{ display: 'flex', alignItems: 'baseline' }}>
            <span style={{ fontSize: px(12), fontWeight: 800, color: colors.text }}>
              {Math.round(weather.current.temperature)}
            </span>
            <span style={{ fontSize: px(8), fontWeight: 400, color: colors.textMuted, marginLeft: 2 }}>
              °C
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}

interface OutdoorSectionProps {
  weather: Awaited<ReturnType<typeof getWeatherData>>
  colors: SportColors
  lang: Lang
}

function OutdoorSection({ weather, colors, lang }: OutdoorSectionProps) {
  const uvIndex = weather.current.uvIndex ?? weather.hourly[0]?.uvIndex ?? 0
  const visibility = (weather.hourly[0]?.visibility ?? 10000) / 1000 // Convert to km

  return (
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: px(6),
          marginBottom: px(10),
        }}
      >
        <span
          style={{
            fontSize: px(14),
            fontWeight: 800,
            color: colors.text,
            textTransform: 'uppercase',
            letterSpacing: px(1.1),
          }}
        >
          {t(lang, 'section.outdoor')}
        </span>
        <div style={{ flex: 1, height: 1, background: colors.divider, display: 'flex' }} />
      </div>

      {/* Grid - 3 colonnes */}
      <div style={{ display: 'flex', gap: px(11), justifyContent: 'center' }}>
        {/* UV */}
        <div
          style={{
            width: px(90),
            display: 'flex',
            flexDirection: 'column',
            gap: px(4),
            alignItems: 'center',
          }}
        >
          <span
            style={{
              fontSize: px(10),
              fontWeight: 400,
              color: colors.textSecondary,
              textTransform: 'uppercase',
              letterSpacing: px(0.5),
            }}
          >
            {t(lang, 'label.uv')}
          </span>
          <div style={{ display: 'flex', alignItems: 'baseline' }}>
            <span style={{ fontSize: px(12), fontWeight: 800, color: colors.text }}>
              {Math.round(uvIndex)}
            </span>
          </div>
        </div>

        {/* Visibilité */}
        <div
          style={{
            width: px(90),
            display: 'flex',
            flexDirection: 'column',
            gap: px(4),
            alignItems: 'center',
          }}
        >
          <span
            style={{
              fontSize: px(10),
              fontWeight: 400,
              color: colors.textSecondary,
              textTransform: 'uppercase',
              letterSpacing: px(0.5),
            }}
          >
            {t(lang, 'label.visibility')}
          </span>
          <div style={{ display: 'flex', alignItems: 'baseline' }}>
            <span style={{ fontSize: px(12), fontWeight: 800, color: colors.text }}>
              {visibility.toFixed(0)}
            </span>
            <span style={{ fontSize: px(8), fontWeight: 400, color: colors.textMuted, marginLeft: 2 }}>
              {t(lang, 'unit.km')}
            </span>
          </div>
        </div>

        {/* Ressenti */}
        <div
          style={{
            width: px(90),
            display: 'flex',
            flexDirection: 'column',
            gap: px(4),
            alignItems: 'center',
          }}
        >
          <span
            style={{
              fontSize: px(10),
              fontWeight: 400,
              color: colors.textSecondary,
              textTransform: 'uppercase',
              letterSpacing: px(0.5),
            }}
          >
            {t(lang, 'label.feelsLike')}
          </span>
          <div style={{ display: 'flex', alignItems: 'baseline' }}>
            <span style={{ fontSize: px(12), fontWeight: 800, color: colors.text }}>
              {Math.round(weather.current.feelsLike)}
            </span>
            <span style={{ fontSize: px(8), fontWeight: 400, color: colors.textMuted, marginLeft: 2 }}>
              °C
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}

interface SolunarSectionProps {
  solunar: NonNullable<ReturnType<typeof getSolunarData>>
  majorDisplay: { time: string; countdown: string }
  minorDisplay: { time: string; countdown: string }
  moonIllumination: number
  moonGradientStop: number
  colors: SportColors
  lang: Lang
}

function SolunarSection({
  solunar,
  majorDisplay,
  minorDisplay,
  moonIllumination,
  moonGradientStop,
  colors,
  lang,
}: SolunarSectionProps) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: px(6),
          marginBottom: px(10),
        }}
      >
        <span
          style={{
            fontSize: px(14),
            fontWeight: 800,
            color: colors.text,
            textTransform: 'uppercase',
            letterSpacing: px(1.1),
          }}
        >
          {t(lang, 'section.solunar')}
        </span>
        <div style={{ flex: 1, height: 1, background: colors.divider, display: 'flex' }} />
      </div>

      {/* Content */}
      <div style={{ display: 'flex', gap: px(16), alignItems: 'center', justifyContent: 'center' }}>
        {/* Moon */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <div
            style={{
              width: px(50),
              height: px(50),
              borderRadius: '50%',
              background: `linear-gradient(90deg, ${colors.moonDark} 0%, ${colors.moonDark} ${moonGradientStop}%, ${colors.moonLight} ${moonGradientStop}%, ${colors.moonLight} 100%)`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <span style={{ fontSize: px(10), fontWeight: 700, color: colors.moonDark }}>
              {moonIllumination}%
            </span>
          </div>
          <span style={{ marginTop: px(4), fontSize: px(7), fontWeight: 500, color: colors.textMuted }}>
            {getMoonPhaseName(moonIllumination, solunar.moon.isWaxing, lang)}
          </span>
        </div>

        {/* Periods */}
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {/* Major */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: px(7),
              padding: `${px(6)}px 0`,
              borderBottom: `1px solid ${colors.dividerLight}`,
            }}
          >
            <span
              style={{
                fontSize: px(10),
                fontWeight: 500,
                color: colors.accentSecondary,
                textTransform: 'uppercase',
                letterSpacing: px(0.5),
              }}
            >
              {t(lang, 'label.major')}
            </span>
            <span style={{ fontSize: px(14), fontWeight: 800, color: colors.text }}>
              {majorDisplay.time}
            </span>
            <span style={{ fontSize: px(10), fontWeight: 400, color: colors.textMuted }}>
              {majorDisplay.countdown}
            </span>
          </div>

          {/* Minor */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: px(7),
              padding: `${px(6)}px 0`,
            }}
          >
            <span
              style={{
                fontSize: px(10),
                fontWeight: 500,
                color: colors.textDim,
                textTransform: 'uppercase',
                letterSpacing: px(0.5),
              }}
            >
              {t(lang, 'label.minor')}
            </span>
            <span style={{ fontSize: px(14), fontWeight: 800, color: colors.text }}>
              {minorDisplay.time}
            </span>
            <span style={{ fontSize: px(10), fontWeight: 400, color: colors.textMuted }}>
              {minorDisplay.countdown}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}

interface SunSectionProps {
  solunar: NonNullable<ReturnType<typeof getSolunarData>>
  goldenHours: ReturnType<typeof getGoldenHours>
  colors: SportColors
  lang: Lang
  showGolden: boolean
}

function SunSection({ solunar, goldenHours, colors, lang, showGolden }: SunSectionProps) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: px(5) }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: px(6) }}>
        <span
          style={{
            fontSize: px(14),
            fontWeight: 800,
            color: colors.text,
            textTransform: 'uppercase',
            letterSpacing: px(1.1),
          }}
        >
          {t(lang, 'section.sun')}
        </span>
        <div style={{ flex: 1, height: 1, background: colors.divider, display: 'flex' }} />
      </div>

      {/* Contenu — 2 colonnes */}
      <div style={{ display: 'flex', justifyContent: 'center', gap: px(20) }}>
        {/* Lever */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: px(2) }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: px(3) }}>
            <span style={{ fontSize: px(12), color: colors.accentSecondary }}>●</span>
            <span
              style={{
                fontSize: px(9),
                fontWeight: 500,
                color: colors.textDim,
                textTransform: 'uppercase',
              }}
            >
              {t(lang, 'label.sunrise')}
            </span>
          </div>
          <span style={{ fontSize: px(13), fontWeight: 700, color: colors.text }}>
            {formatTime(solunar.sun.rise)}
          </span>
          {showGolden && goldenHours && (
            <span style={{ fontSize: px(8), fontWeight: 400, color: colors.textDim }}>
              {t(lang, 'label.golden')} {formatTime(goldenHours.morningStart)}-
              {formatTime(goldenHours.morningEnd)}
            </span>
          )}
        </div>

        {/* Coucher */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: px(2) }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: px(3) }}>
            <span style={{ fontSize: px(12), color: colors.accent }}>●</span>
            <span
              style={{
                fontSize: px(9),
                fontWeight: 500,
                color: colors.textDim,
                textTransform: 'uppercase',
              }}
            >
              {t(lang, 'label.sunset')}
            </span>
          </div>
          <span style={{ fontSize: px(13), fontWeight: 700, color: colors.text }}>
            {formatTime(solunar.sun.set)}
          </span>
          {showGolden && goldenHours && (
            <span style={{ fontSize: px(8), fontWeight: 400, color: colors.textDim }}>
              {t(lang, 'label.golden')} {formatTime(goldenHours.eveningStart)}-
              {formatTime(goldenHours.eveningEnd)}
            </span>
          )}
        </div>
      </div>
    </div>
  )
}
