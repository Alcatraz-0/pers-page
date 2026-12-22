// Permissionless NOAA solar-elevation sky engine — pure ESM, zero geolocation calls.
// Respects Permissions-Policy: geolocation=() by mapping IANA timezone to approximate city centroid.

const TZ_COORDS = {
  'America/Los_Angeles': [37.77, -122.42],
  'America/Vancouver':   [49.28, -123.12],
  'America/Denver':      [39.74, -104.99],
  'America/Phoenix':     [33.45, -112.07],
  'America/Chicago':     [41.88, -87.63],
  'America/New_York':    [40.71, -74.01],
  'America/Toronto':     [43.65, -79.38],
  'America/Mexico_City': [19.43, -99.13],
  'America/Sao_Paulo':   [-23.55, -46.63],
  'America/Argentina/Buenos_Aires': [-34.60, -58.38],
  'Europe/London':       [51.51, -0.13],
  'Europe/Dublin':       [53.35, -6.26],
  'Europe/Paris':        [48.86, 2.35],
  'Europe/Berlin':       [52.52, 13.41],
  'Europe/Amsterdam':    [52.37, 4.90],
  'Europe/Madrid':       [40.42, -3.70],
  'Europe/Rome':         [41.90, 12.50],
  'Europe/Zurich':       [47.37, 8.54],
  'Europe/Stockholm':    [59.33, 18.07],
  'Europe/Warsaw':       [52.23, 21.01],
  'Europe/Athens':       [37.98, 23.73],
  'Europe/Istanbul':     [41.01, 28.98],
  'Africa/Cairo':        [30.04, 31.24],
  'Africa/Johannesburg': [-26.20, 28.05],
  'Asia/Dubai':          [25.20, 55.27],
  'Asia/Kolkata':        [28.61, 77.21],
  'Asia/Calcutta':       [28.61, 77.21],
  'Asia/Singapore':      [1.35, 103.82],
  'Asia/Hong_Kong':      [22.32, 114.17],
  'Asia/Shanghai':       [31.23, 121.47],
  'Asia/Seoul':          [37.57, 126.98],
  'Asia/Tokyo':          [35.68, 139.69],
  'Australia/Sydney':    [-33.87, 151.21],
  'Australia/Melbourne': [-37.81, 144.96],
  'Pacific/Auckland':    [-36.85, 174.76],
  'Pacific/Honolulu':    [21.31, -157.86],
  'UTC':                 [51.48, 0.00],
}

const RAD = Math.PI / 180
const DEG = 180 / Math.PI

export function computeSolarElevation(date = new Date(), lat = 37.77, lon = -122.42) {
  const start = Date.UTC(date.getUTCFullYear(), 0, 0)
  const dayOfYear = Math.floor((date.getTime() - start) / 86_400_000)
  const utcHours = date.getUTCHours() + date.getUTCMinutes() / 60 + date.getUTCSeconds() / 3600

  // Fractional year gamma (radians)
  const gamma = (2 * Math.PI / 365) * (dayOfYear - 1 + (utcHours - 12) / 24)
  // Equation of time (minutes)
  const eqTime = 229.18 * (
    0.000075
    + 0.001868 * Math.cos(gamma)
    - 0.032077 * Math.sin(gamma)
    - 0.014615 * Math.cos(2 * gamma)
    - 0.040849 * Math.sin(2 * gamma)
  )
  // Solar declination angle (radians)
  const decl = (
    0.006918
    - 0.399912 * Math.cos(gamma)
    + 0.070257 * Math.sin(gamma)
    - 0.006758 * Math.cos(2 * gamma)
    + 0.000907 * Math.sin(2 * gamma)
    - 0.002697 * Math.cos(3 * gamma)
    + 0.001480 * Math.sin(3 * gamma)
  )

  const trueSolarMin = ((utcHours * 60 + eqTime + 4 * lon) % 1440 + 1440) % 1440
  const hourAngleDeg = trueSolarMin / 4 - 180
  const latRad = Math.max(-89.9, Math.min(89.9, lat)) * RAD
  const sinElev = Math.max(-1, Math.min(1,
    Math.sin(latRad) * Math.sin(decl)
    + Math.cos(latRad) * Math.cos(decl) * Math.cos(hourAngleDeg * RAD)
  ))
  return {
    elevationDeg: Math.asin(sinElev) * DEG,
    isAfternoon: hourAngleDeg > 0,
  }
}

export function skyIdFromSolar(date = new Date(), tzOverride = null) {
  let tz = tzOverride
  if (!tz) {
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone } catch { tz = null }
  }
  const coords = tz && Object.hasOwn(TZ_COORDS, tz) ? TZ_COORDS[tz] : null
  if (!coords) {
    // Graceful local-hour fallback for unlisted timezones
    const h = date.getHours()
    if (h < 5) return 'night'
    if (h < 7) return 'dawn'
    if (h < 16) return 'day'
    if (h < 18) return 'afternoon'
    if (h < 20) return 'sunset'
    if (h < 22) return 'evening'
    return 'night'
  }
  const { elevationDeg, isAfternoon } = computeSolarElevation(date, coords[0], coords[1])
  if (elevationDeg <= -12) return 'night'
  if (elevationDeg <= 0) return isAfternoon ? 'evening' : 'dawn'
  if (elevationDeg <= 12) return isAfternoon ? 'sunset' : 'dawn'
  if (elevationDeg <= 28 && isAfternoon) return 'afternoon'
  return 'day'
}

export const WEATHER_MODES = [
  { id: 'auto',      label: 'AUTO' },
  { id: 'snow',      label: 'SNOW' },
  { id: 'aurora',    label: 'AURORA' },
  { id: 'petals',    label: 'PETALS' },
  { id: 'fireflies', label: 'FIREFLIES' },
  { id: 'storm-rain',label: 'RAIN' },
  { id: 'clear',     label: 'CLEAR' },
]
