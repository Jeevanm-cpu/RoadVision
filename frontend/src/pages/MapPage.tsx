
import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { MapContainer, TileLayer, useMap } from 'react-leaflet'
import L from '../lib/leaflet-global'
import 'leaflet.markercluster'
import 'leaflet.heat'
import {
  Activity,
  Crosshair,
  Flame,
  Layers,
  MapPin,
  RefreshCw,
  ScanSearch,
  SlidersHorizontal,
  X,
} from 'lucide-react'
import { useApi } from '../lib/api'
import {
  CLASS_CODES,
  CLASS_COLORS,
  CLASS_NAMES,
  SEVERITIES,
  SEVERITY_COLORS,
  SOURCE_LABELS,
  dateTime,
  pct,
} from '../lib/format'
import type {
  ClassCode,
  LocationSource,
  SeverityLevel,
  StoredDetection,
} from '../lib/types'
import {
  ClassBadge,
  EmptyState,
  ErrorState,
  PageHeader,
  SeverityBadge,
  SourceBadge,
  cx,
} from '../components/ui'

interface FC {
  type: 'FeatureCollection'
  features: {
    geometry: { coordinates: [number, number] }
    properties: StoredDetection
  }[]
}

const SEV_SIZE: Record<SeverityLevel, number> = {
  LOW: 22,
  MEDIUM: 26,
  HIGH: 31,
}

const esc = (s: string) =>
  s.replace(/[&<>"]/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!,
  )

function icon(d: StoredDetection) {
  const s = SEV_SIZE[d.severity]

  return L.divIcon({
    className: '',
    html: `<div class="damage-marker" style="width:${s}px;height:${s}px;background:${CLASS_COLORS[d.class_code]};outline:3px solid ${SEVERITY_COLORS[d.severity]}">${d.class_code.slice(1)}</div>`,
    iconSize: [s, s],
    iconAnchor: [s / 2, s / 2],
  })
}

function popupHtml(d: StoredDetection) {
  const img = d.crop_url
    ? `<img src="${d.crop_url}" style="width:100%;max-height:140px;object-fit:cover;border-radius:6px;margin-bottom:8px"/>`
    : ''

  const full = d.image_url
    ? `<a href="${d.image_url}" target="_blank" rel="noreferrer">↗ Open full annotated image</a>`
    : ''

  const rows: [string, string][] = [
    ['Damage', `${d.class_code} · ${CLASS_NAMES[d.class_code]}`],
    ['Confidence', pct(d.confidence)],
    ['Severity', `${d.severity} (score ${d.severity_score.toFixed(0)})`],
    ['Latitude', d.latitude!.toFixed(6)],
    ['Longitude', d.longitude!.toFixed(6)],
    ['Location source', d.location_source ? SOURCE_LABELS[d.location_source] : '—'],
    ['Detected', dateTime(d.created_at)],
    ...(d.video_time_s !== null
      ? [['Video time', `${d.video_time_s.toFixed(2)} s`] as [string, string]]
      : []),
    ['Model', d.model_version],
    ['Record', `#${d.id} (inference #${d.inference_id})`],
  ]

  return `<div style="width:230px;font-size:12px">${img}
    <table style="width:100%">${rows
      .map(
        ([k, v]) =>
          `<tr><td style="color:#8b9ba3;padding:3px 8px 3px 0">${k}</td><td style="font-weight:600;color:#e4edf0">${esc(v)}</td></tr>`,
      )
      .join('')}</table>
    <div style="margin-top:9px">${full}</div></div>`
}

function Layers_({
  fc,
  cluster,
  heat,
  focus,
  onReady,
}: {
  fc: FC | null
  cluster: boolean
  heat: boolean
  focus: number | null
  onReady: (
    m: Map<number, L.Marker>,
    map: L.Map,
    group: L.LayerGroup,
  ) => void
}) {
  const map = useMap()
  const fitted = useRef(false)

  useEffect(() => {
    if (!fc) return

    const markers = new Map<number, L.Marker>()

    const group: L.LayerGroup = cluster
      ? L.markerClusterGroup({
          maxClusterRadius: 45,
          showCoverageOnHover: false,
        })
      : L.layerGroup()

    const pts: [number, number, number][] = []

    for (const f of fc.features) {
      const d = f.properties
      const [lon, lat] = f.geometry.coordinates

      const m = L.marker([lat, lon], {
        icon: icon(d),
        title: `${d.class_code} ${pct(d.confidence)}`,
      }).bindPopup(popupHtml(d))

      markers.set(d.id, m)
      group.addLayer(m)

      pts.push([
        lat,
        lon,
        d.severity === 'HIGH'
          ? 1
          : d.severity === 'MEDIUM'
            ? 0.6
            : 0.3,
      ])
    }

    map.addLayer(group)

    const heatLayer =
      heat && pts.length
        ? L.heatLayer(pts, {
            radius: 28,
            blur: 22,
            maxZoom: 17,
          })
        : null

    if (heatLayer) map.addLayer(heatLayer)

    if (!fitted.current && pts.length) {
      const focused =
        focus !== null
          ? fc.features.filter(
              (f) => f.properties.inference_id === focus,
            )
          : []

      const src = focused.length ? focused : fc.features

      map.fitBounds(
        L.latLngBounds(
          src.map((f) => [
            f.geometry.coordinates[1],
            f.geometry.coordinates[0],
          ]),
        ),
        {
          maxZoom: 17,
          padding: [40, 40],
        },
      )

      if (focused.length) {
        const m = markers.get(focused[0].properties.id)
        const g = group as L.MarkerClusterGroup

        if (m) {
          setTimeout(
            () =>
              typeof g.zoomToShowLayer === 'function'
                ? g.zoomToShowLayer(m, () => m.openPopup())
                : m.openPopup(),
            400,
          )
        }
      }

      fitted.current = true
    }

    onReady(markers, map, group)

    return () => {
      map.removeLayer(group)
      if (heatLayer) map.removeLayer(heatLayer)
    }
  }, [fc, cluster, heat, map]) // eslint-disable-line react-hooks/exhaustive-deps

  return null
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className="mb-2 flex items-center gap-2">
      <span className="h-1.5 w-1.5 rounded-full bg-[#39FF14]" />
      <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
        {children}
      </span>
    </div>
  )
}

export default function MapPage() {
  const [params] = useSearchParams()

  const focus = params.get('focus')
    ? Number(params.get('focus'))
    : null

  const [classes, setClasses] = useState<ClassCode[]>([...CLASS_CODES])
  const [sev, setSev] = useState<SeverityLevel[]>([...SEVERITIES])
  const [sources, setSources] = useState<LocationSource[]>([
    'browser',
    'exif',
    'manual',
    'route',
  ])
  const [minConf, setMinConf] = useState(0)
  const [days, setDays] = useState<number | ''>('')
  const [cluster, setCluster] = useState(true)
  const [heat, setHeat] = useState(false)

  const markersRef = useRef<{
    markers: Map<number, L.Marker>
    map: L.Map
    group: L.LayerGroup
  } | null>(null)

  const q = useMemo(
    () => ({
      classes: classes.join(','),
      severity: sev.join(','),
      source: sources.join(','),
      min_conf: minConf || undefined,
      days: days || undefined,
    }),
    [classes, sev, sources, minConf, days],
  )

  const empty = !classes.length || !sev.length || !sources.length

  const { data, error, reload, loading } = useApi<FC>(
    empty ? null : '/map/detections',
    q,
  )

  const fc = empty
    ? { type: 'FeatureCollection' as const, features: [] }
    : data

  const recent = (fc?.features ?? [])
    .slice(0, 12)
    .map((f) => f.properties)

  const toggle = <T,>(
    arr: T[],
    v: T,
    set: (x: T[]) => void,
  ) =>
    set(
      arr.includes(v)
        ? arr.filter((x) => x !== v)
        : [...arr, v],
    )

  const flyTo = (d: StoredDetection) => {
    const r = markersRef.current
    const m = r?.markers.get(d.id)

    if (!r || !m) return

    const g = r.group as L.MarkerClusterGroup

    if (typeof g.zoomToShowLayer === 'function') {
      g.zoomToShowLayer(m, () => m.openPopup())
    } else {
      r.map.flyTo(m.getLatLng(), 18, { duration: 0.6 })
      setTimeout(() => m.openPopup(), 700)
    }
  }

  const resetFilters = () => {
    setClasses([...CLASS_CODES])
    setSev([...SEVERITIES])
    setSources(['browser', 'exif', 'manual', 'route'])
    setMinConf(0)
    setDays('')
  }

  const hasActiveFilters =
    classes.length !== CLASS_CODES.length ||
    sev.length !== SEVERITIES.length ||
    sources.length !== 4 ||
    minConf > 0 ||
    days !== ''

  return (
    <>
      <PageHeader
        title="Damage Map"
        subtitle="Geospatial intelligence · Real-world road damage locations"
        actions={
          <button
            onClick={reload}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg border border-[#39FF14]/30 bg-[#39FF14]/[0.07] px-3 py-2 font-mono text-xs font-bold text-[#39FF14] transition hover:bg-[#39FF14]/15 disabled:opacity-50"
          >
            <RefreshCw
              className={cx('h-3.5 w-3.5', loading && 'animate-spin')}
            />
            REFRESH DATA
          </button>
        }
      />

      {/* Map overview */}
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="cyber-panel rounded-xl p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
              MAPPED RECORDS
            </span>
            <MapPin className="h-4 w-4 text-[#39FF14]" />
          </div>
          <div className="font-mono text-2xl font-bold text-white">
            {fc?.features.length ?? '—'}
          </div>
          <div className="mt-1 text-[10px] text-slate-500">
            Matching current filters
          </div>
        </div>

        <div className="cyber-panel rounded-xl p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
              HIGH SEVERITY
            </span>
            <Activity className="h-4 w-4 text-[#FF334F]" />
          </div>
          <div className="font-mono text-2xl font-bold text-[#FF334F]">
            {fc?.features.filter((f) => f.properties.severity === 'HIGH').length ?? '—'}
          </div>
          <div className="mt-1 text-[10px] text-slate-500">
            Critical damage markers
          </div>
        </div>

        <div className="cyber-panel rounded-xl p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
              MEDIUM SEVERITY
            </span>
            <Activity className="h-4 w-4 text-[#FFB020]" />
          </div>
          <div className="font-mono text-2xl font-bold text-[#FFB020]">
            {fc?.features.filter((f) => f.properties.severity === 'MEDIUM').length ?? '—'}
          </div>
          <div className="mt-1 text-[10px] text-slate-500">
            Moderate damage markers
          </div>
        </div>

        <div className="cyber-panel rounded-xl p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
              MAP ENGINE
            </span>
            <Crosshair className="h-4 w-4 text-[#00E5FF]" />
          </div>
          <div className="font-mono text-lg font-bold text-[#00E5FF]">
            OPENSTREETMAP
          </div>
          <div className="mt-1 text-[10px] text-slate-500">
            Leaflet geospatial renderer
          </div>
        </div>
      </div>

      {/* Filter console */}
      <section className="cyber-panel mb-4 overflow-hidden rounded-xl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] px-4 py-3">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-[#39FF14]" />
            <span className="font-mono text-xs font-bold uppercase tracking-wider text-white">
              Detection filters
            </span>
            <span className="rounded border border-white/10 px-1.5 py-0.5 font-mono text-[9px] text-slate-500">
              QUERY CONTROL
            </span>
          </div>

          {hasActiveFilters && (
            <button
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 font-mono text-[10px] text-[#00E5FF] transition hover:text-white"
            >
              <X className="h-3 w-3" />
              RESET FILTERS
            </button>
          )}
        </div>

        <div className="space-y-4 p-4">
          <div>
            <SectionLabel>Damage classification</SectionLabel>
            <div className="flex flex-wrap gap-2">
              {CLASS_CODES.map((c) => {
                const active = classes.includes(c)

                return (
                  <button
                    key={c}
                    onClick={() => toggle(classes, c, setClasses)}
                    title={CLASS_NAMES[c]}
                    className={cx(
                      'inline-flex items-center gap-2 rounded-md border px-2.5 py-1.5 font-mono text-[11px] transition',
                      active
                        ? 'border-white/20 bg-white/[0.07] text-white'
                        : 'border-white/[0.06] bg-transparent text-slate-600 hover:border-white/20 hover:text-slate-300',
                    )}
                  >
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{
                        background: active ? CLASS_COLORS[c] : '#475569',
                        boxShadow: active
                          ? `0 0 8px ${CLASS_COLORS[c]}80`
                          : 'none',
                      }}
                    />
                    {c}
                    <span className="hidden text-slate-400 sm:inline">
                      {CLASS_NAMES[c]}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <div>
              <SectionLabel>Severity level</SectionLabel>
              <div className="flex flex-wrap gap-2">
                {SEVERITIES.map((s) => {
                  const active = sev.includes(s)

                  return (
                    <button
                      key={s}
                      onClick={() => toggle(sev, s, setSev)}
                      className={cx(
                        'inline-flex items-center gap-2 rounded-md border px-3 py-1.5 font-mono text-[10px] transition',
                        active
                          ? 'border-white/20 bg-white/[0.07] text-white'
                          : 'border-white/[0.06] text-slate-600 hover:text-slate-300',
                      )}
                    >
                      <span
                        className="h-2 w-2 rounded-sm"
                        style={{
                          background: active ? SEVERITY_COLORS[s] : '#475569',
                        }}
                      />
                      {s}
                    </button>
                  )
                })}
              </div>
            </div>

            <div>
              <SectionLabel>Location source</SectionLabel>
              <div className="flex flex-wrap gap-2">
                {(Object.keys(SOURCE_LABELS) as LocationSource[]).map((s) => {
                  const active = sources.includes(s)

                  return (
                    <button
                      key={s}
                      onClick={() => toggle(sources, s, setSources)}
                      className={cx(
                        'rounded-md border px-2.5 py-1.5 font-mono text-[10px] transition',
                        active
                          ? 'border-[#00E5FF]/30 bg-[#00E5FF]/[0.07] text-[#00E5FF]'
                          : 'border-white/[0.06] text-slate-600 hover:text-slate-300',
                      )}
                    >
                      {SOURCE_LABELS[s]}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          <div className="grid items-center gap-4 border-t border-white/[0.06] pt-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <div className="mb-2 flex items-center justify-between">
                <SectionLabel>Minimum confidence</SectionLabel>
                <span className="font-mono text-xs font-bold text-[#39FF14]">
                  {minConf.toFixed(2)}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={0.9}
                step={0.05}
                value={minConf}
                onChange={(e) => setMinConf(Number(e.target.value))}
                className="w-full accent-[#39FF14]"
              />
              <div className="mt-1 flex justify-between font-mono text-[9px] text-slate-600">
                <span>0.00</span>
                <span>0.90</span>
              </div>
            </div>

            <div>
              <SectionLabel>Time range</SectionLabel>
              <select
                value={days}
                onChange={(e) =>
                  setDays(e.target.value ? Number(e.target.value) : '')
                }
                className="w-full rounded-md border border-white/10 bg-[#080d10] px-3 py-2 font-mono text-xs text-slate-300 outline-none transition focus:border-[#39FF14]/50"
              >
                <option value="">All time</option>
                <option value="1">Last 24 hours</option>
                <option value="7">Last 7 days</option>
                <option value="30">Last 30 days</option>
              </select>
            </div>

            <div>
              <SectionLabel>Map visualization</SectionLabel>
              <div className="flex gap-2">
                <button
                  onClick={() => setCluster(!cluster)}
                  className={cx(
                    'flex flex-1 items-center justify-center gap-2 rounded-md border px-3 py-2 font-mono text-[10px] transition',
                    cluster
                      ? 'border-[#39FF14]/40 bg-[#39FF14]/10 text-[#39FF14]'
                      : 'border-white/10 text-slate-500 hover:text-white',
                  )}
                >
                  <Layers className="h-3.5 w-3.5" />
                  CLUSTER
                </button>
                <button
                  onClick={() => setHeat(!heat)}
                  className={cx(
                    'flex flex-1 items-center justify-center gap-2 rounded-md border px-3 py-2 font-mono text-[10px] transition',
                    heat
                      ? 'border-[#FF334F]/40 bg-[#FF334F]/10 text-[#FF6678]'
                      : 'border-white/10 text-slate-500 hover:text-white',
                  )}
                >
                  <Flame className="h-3.5 w-3.5" />
                  HEATMAP
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {error && (
        <div className="mb-4">
          <ErrorState message={error} onRetry={reload} />
        </div>
      )}

      {/* Map and detection feed */}
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_330px]">
        <section className="cyber-panel min-w-0 overflow-hidden rounded-xl">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] px-4 py-3">
            <div className="flex items-center gap-2">
              <Crosshair className="h-4 w-4 text-[#39FF14]" />
              <span className="font-mono text-xs font-bold uppercase tracking-wider text-white">
                Geospatial surveillance
              </span>
            </div>
            <div className="flex items-center gap-2 font-mono text-[9px] uppercase tracking-wider text-slate-500">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#39FF14]" />
              MAP ENGINE ACTIVE
            </div>
          </div>

          <div className="relative h-[620px]">
            <MapContainer
              center={[20.5937, 78.9629]}
              zoom={5}
              className="h-full w-full"
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                maxZoom={19}
              />
              <Layers_
                fc={fc}
                cluster={cluster}
                heat={heat}
                focus={focus}
                onReady={(markers, map, group) => {
                  markersRef.current = { markers, map, group }
                }}
              />
            </MapContainer>

            <div className="pointer-events-none absolute left-3 top-3 z-[400] rounded-md border border-black/20 bg-[#05090de8] px-3 py-2 font-mono text-[9px] uppercase tracking-wider text-[#39FF14] shadow-lg">
              <div className="mb-1 flex items-center gap-1.5">
                <ScanSearch className="h-3 w-3" />
                LIVE DATA VIEW
              </div>
              <div className="text-slate-400">
                {fc?.features.length ?? 0} GEOLOCATED RECORDS
              </div>
            </div>

            <div className="pointer-events-none absolute bottom-3 left-3 z-[400] flex flex-wrap gap-3 rounded-md border border-black/20 bg-[#05090de8] px-3 py-2 font-mono text-[9px] text-slate-300 shadow-lg">
              {SEVERITIES.map((s) => (
                <span key={s} className="flex items-center gap-1.5">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ background: SEVERITY_COLORS[s] }}
                  />
                  {s}
                </span>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.07] px-4 py-2.5">
            <span className="font-mono text-[9px] text-slate-500">
              SOURCE: OPENSTREETMAP · LEAFLET
            </span>
            <span className="font-mono text-[9px] text-slate-500">
              MARKER SIZE = SEVERITY
            </span>
          </div>
        </section>

        {/* Recent detection feed */}
        <section className="cyber-panel flex min-w-0 flex-col overflow-hidden rounded-xl">
          <div className="flex items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-3">
            <div>
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-[#00E5FF]" />
                <span className="font-mono text-xs font-bold uppercase tracking-wider text-white">
                  Detection feed
                </span>
              </div>
              <p className="mt-1 font-mono text-[9px] text-slate-500">
                RECENT GEOLOCATED RECORDS
              </p>
            </div>
            <span className="rounded border border-[#00E5FF]/20 bg-[#00E5FF]/[0.06] px-2 py-1 font-mono text-[10px] text-[#00E5FF]">
              {fc?.features.length ?? 0}
            </span>
          </div>

          {!fc?.features.length ? (
            <div className="flex flex-1 items-center justify-center p-5">
              <EmptyState title="No geolocated detections">
                Run image detection with browser GPS, a manual point, an
                EXIF-tagged photo, or a video with a GPS route.
              </EmptyState>
            </div>
          ) : (
            <ul className="max-h-[620px] flex-1 divide-y divide-white/[0.06] overflow-y-auto">
              {recent.map((d, index) => (
                <li key={d.id}>
                  <button
                    onClick={() => flyTo(d)}
                    className="group flex w-full items-center gap-3 px-3 py-3 text-left transition hover:bg-white/[0.04]"
                  >
                    {d.crop_url ? (
                      <img
                        src={d.crop_url}
                        className="h-11 w-11 shrink-0 rounded-md border border-white/10 object-cover"
                        alt=""
                      />
                    ) : (
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-white/10 bg-white/[0.03]">
                        <ScanSearch className="h-4 w-4 text-slate-600" />
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="mb-1 flex flex-wrap items-center gap-1.5">
                        <ClassBadge
                          code={d.class_code}
                          showName={false}
                        />
                        <SeverityBadge level={d.severity} />
                      </div>
                      <div className="truncate font-mono text-[10px] text-slate-400">
                        {pct(d.confidence)} confidence
                      </div>
                      <div className="mt-1 truncate text-[10px] text-slate-600">
                        {dateTime(d.created_at)}
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-col items-end gap-2">
                      <span className="font-mono text-[9px] text-slate-600">
                        #{String(index + 1).padStart(2, '0')}
                      </span>
                      <SourceBadge source={d.location_source} />
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}

          <div className="border-t border-white/[0.07] px-4 py-3">
            <div className="flex items-center justify-between font-mono text-[9px] text-slate-500">
              <span>FEED STATUS</span>
              <span className="flex items-center gap-1.5 text-[#39FF14]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#39FF14]" />
                CONNECTED
              </span>
            </div>
          </div>
        </section>
      </div>
    </>
  )
}
