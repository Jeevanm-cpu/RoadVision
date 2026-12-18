
import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Activity,
  Download,
  FileJson,
  FileSpreadsheet,
  MapPinned,
  RefreshCw,
  Trash2,
} from 'lucide-react'
import { apiSend, useApi } from '../lib/api'
import { exportDetections } from '../lib/exporting'
import {
  CLASS_CODES,
  CLASS_NAMES,
  SEVERITIES,
  coord,
  dateTime,
  pct,
} from '../lib/format'
import type { StoredDetection } from '../lib/types'
import {
  ClassBadge,
  EmptyState,
  ErrorState,
  PageHeader,
  SeverityBadge,
  SourceBadge,
  Spinner,
  inputCls,
} from '../components/ui'

const PAGE = 25

function FilterLabel({ children }: { children: React.ReactNode }) {
  return (
    <label className="mb-1.5 block font-mono text-[9px] font-bold uppercase tracking-[0.15em] text-slate-500">
      {children}
    </label>
  )
}

export default function History() {
  const [cls, setCls] = useState('')
  const [sev, setSev] = useState('')
  const [kind, setKind] = useState('')
  const [minConf, setMinConf] = useState('')
  const [sort, setSort] = useState('created_at')
  const [page, setPage] = useState(0)

  const params = {
    classes: cls,
    severity: sev,
    kind,
    min_conf: minConf,
    sort,
    order: 'desc',
    limit: PAGE,
    offset: page * PAGE,
  }

  const {
    data,
    error,
    loading,
    reload,
  } = useApi<{
    total: number
    items: StoredDetection[]
  }>('/detections', params)

  const remove = async (id: number) => {
    if (!confirm(`Delete detection #${id}?`)) return
    await apiSend(`/detections/${id}`, 'DELETE')
    reload()
  }

  const filters = {
    classes: cls,
    severity: sev,
    kind,
    min_conf: minConf,
  }

  const [exportErr, setExportErr] = useState<string | null>(null)

  const doExport = (f: 'csv' | 'geojson') =>
    exportDetections(f, filters, false)
      .then(() => setExportErr(null))
      .catch((e) => setExportErr(e.message))

  const pages = data
    ? Math.max(1, Math.ceil(data.total / PAGE))
    : 1

  const reset = (
    fn: (v: string) => void,
  ) => (
    e: React.ChangeEvent<HTMLSelectElement | HTMLInputElement>,
  ) => {
    fn(e.target.value)
    setPage(0)
  }

  const resetFilters = () => {
    setCls('')
    setSev('')
    setKind('')
    setMinConf('')
    setSort('created_at')
    setPage(0)
  }

  const hasFilters = Boolean(cls || sev || kind || minConf)

  return (
    <>
      <PageHeader
        title="Detection History"
        subtitle="Detection archive · Stored inference records and model outputs"
        actions={
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => doExport('csv')}
              disabled={!data?.total}
              className="inline-flex items-center gap-2 rounded-lg border border-[#39FF14]/25 bg-[#39FF14]/[0.06] px-3 py-2 font-mono text-[10px] font-bold tracking-wider text-[#39FF14] transition hover:bg-[#39FF14]/15 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              EXPORT CSV
            </button>

            <button
              onClick={() => doExport('geojson')}
              disabled={!data?.total}
              className="inline-flex items-center gap-2 rounded-lg border border-[#00E5FF]/25 bg-[#00E5FF]/[0.06] px-3 py-2 font-mono text-[10px] font-bold tracking-wider text-[#00E5FF] transition hover:bg-[#00E5FF]/15 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <FileJson className="h-3.5 w-3.5" />
              EXPORT GEOJSON
            </button>
          </div>
        }
      />

      {exportErr && (
        <div className="mb-4">
          <ErrorState message={exportErr} />
        </div>
      )}

      {/* Archive overview */}
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="cyber-panel rounded-xl p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="font-mono text-[9px] uppercase tracking-wider text-slate-500">
              TOTAL RECORDS
            </span>
            <Activity className="h-4 w-4 text-[#39FF14]" />
          </div>
          <div className="font-mono text-2xl font-bold text-white">
            {data?.total ?? '—'}
          </div>
          <p className="mt-1 text-[10px] text-slate-500">
            Stored detections
          </p>
        </div>

        <div className="cyber-panel rounded-xl p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="font-mono text-[9px] uppercase tracking-wider text-slate-500">
              CURRENT PAGE
            </span>
            <FileSpreadsheet className="h-4 w-4 text-[#00E5FF]" />
          </div>
          <div className="font-mono text-2xl font-bold text-[#00E5FF]">
            {data?.items.length ?? '—'}
          </div>
          <p className="mt-1 text-[10px] text-slate-500">
            Records displayed
          </p>
        </div>

        <div className="cyber-panel rounded-xl p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="font-mono text-[9px] uppercase tracking-wider text-slate-500">
              PAGE INDEX
            </span>
            <RefreshCw className="h-4 w-4 text-[#FFB020]" />
          </div>
          <div className="font-mono text-2xl font-bold text-[#FFB020]">
            {page + 1}
            <span className="text-base text-slate-600"> / {pages}</span>
          </div>
          <p className="mt-1 text-[10px] text-slate-500">
            25 records per page
          </p>
        </div>

        <div className="cyber-panel rounded-xl p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="font-mono text-[9px] uppercase tracking-wider text-slate-500">
              ARCHIVE STATUS
            </span>
            <span className="h-2 w-2 animate-pulse rounded-full bg-[#39FF14]" />
          </div>
          <div className="font-mono text-lg font-bold text-[#39FF14]">
            {loading ? 'SYNCING' : error ? 'ERROR' : 'AVAILABLE'}
          </div>
          <p className="mt-1 text-[10px] text-slate-500">
            Detection database
          </p>
        </div>
      </div>

      {/* Filter controls */}
      <section className="cyber-panel mb-4 overflow-hidden rounded-xl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] px-4 py-3">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-[#39FF14]" />
            <span className="font-mono text-xs font-bold uppercase tracking-wider text-white">
              Archive query controls
            </span>
          </div>

          {hasFilters && (
            <button
              onClick={resetFilters}
              className="font-mono text-[10px] text-[#00E5FF] transition hover:text-white"
            >
              RESET FILTERS
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <FilterLabel>Damage class</FilterLabel>
            <select
              className={inputCls}
              value={cls}
              onChange={reset(setCls)}
            >
              <option value="">All classes</option>
              {CLASS_CODES.map((c) => (
                <option key={c} value={c}>
                  {c} {CLASS_NAMES[c]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <FilterLabel>Severity</FilterLabel>
            <select
              className={inputCls}
              value={sev}
              onChange={reset(setSev)}
            >
              <option value="">All severities</option>
              {SEVERITIES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <FilterLabel>Input source</FilterLabel>
            <select
              className={inputCls}
              value={kind}
              onChange={reset(setKind)}
            >
              <option value="">All sources</option>
              <option value="image">Image</option>
              <option value="video">Video</option>
              <option value="webcam">Webcam</option>
            </select>
          </div>

          <div>
            <FilterLabel>Minimum confidence</FilterLabel>
            <input
              className={inputCls}
              type="number"
              min={0}
              max={1}
              step={0.05}
              placeholder="0.00 – 1.00"
              value={minConf}
              onChange={reset(setMinConf)}
            />
          </div>

          <div>
            <FilterLabel>Sort records</FilterLabel>
            <select
              className={inputCls}
              value={sort}
              onChange={reset(setSort)}
            >
              <option value="created_at">Newest first</option>
              <option value="confidence">Confidence</option>
              <option value="severity_score">Severity score</option>
            </select>
          </div>
        </div>
      </section>

      {error && (
        <div className="mb-4">
          <ErrorState message={error} onRetry={reload} />
        </div>
      )}

      {/* Detection records */}
      <section className="cyber-panel overflow-hidden rounded-xl">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-3">
          <div>
            <div className="font-mono text-xs font-bold uppercase tracking-wider text-white">
              Detection records
            </div>
            <p className="mt-1 font-mono text-[9px] text-slate-500">
              INFERENCE DATABASE / SORTED BY SELECTED ORDER
            </p>
          </div>

          <button
            onClick={reload}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-md border border-white/10 px-3 py-1.5 font-mono text-[10px] text-slate-400 transition hover:border-[#39FF14]/30 hover:text-[#39FF14] disabled:opacity-40"
          >
            <RefreshCw
              className={`h-3 w-3 ${loading ? 'animate-spin' : ''}`}
            />
            REFRESH
          </button>
        </div>

        {loading && !data ? (
          <div className="p-10">
            <Spinner />
          </div>
        ) : !data?.items.length ? (
          <div className="p-6">
            <EmptyState title="No detections match">
              Analyse an image or video to populate the history.
            </EmptyState>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1150px] text-left text-xs">
              <thead className="border-b border-white/[0.08] bg-white/[0.025]">
                <tr>
                  {[
                    'IMAGE',
                    'TIMESTAMP',
                    'CLASS',
                    'CONFIDENCE',
                    'SEVERITY',
                    'COORDINATES',
                    'LOCATION',
                    'INPUT',
                    'MODEL',
                    'ACTIONS',
                  ].map((h) => (
                    <th
                      key={h}
                      className="whitespace-nowrap px-3 py-3 font-mono text-[9px] font-bold tracking-wider text-slate-500 first:pl-4"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody className="divide-y divide-white/[0.055]">
                {data.items.map((d) => (
                  <tr
                    key={d.id}
                    className="group transition hover:bg-white/[0.035]"
                  >
                    <td className="py-2 pl-4 pr-2">
                      {d.crop_url ? (
                        <a
                          href={d.image_url ?? d.crop_url}
                          target="_blank"
                          rel="noreferrer"
                          title="Open annotated image"
                        >
                          <img
                            src={d.crop_url}
                            alt=""
                            className="h-10 w-10 rounded-md border border-white/10 object-cover transition group-hover:border-[#39FF14]/40"
                          />
                        </a>
                      ) : (
                        <div className="flex h-10 w-10 items-center justify-center rounded-md border border-white/[0.07] bg-white/[0.025] font-mono text-[9px] text-slate-600">
                          N/A
                        </div>
                      )}
                    </td>

                    <td className="whitespace-nowrap px-3 py-3 font-mono text-[10px] text-slate-400">
                      {dateTime(d.created_at)}
                    </td>

                    <td className="px-3 py-3">
                      <ClassBadge code={d.class_code} />
                    </td>

                    <td className="px-3 py-3">
                      <div className="font-mono font-bold tabular-nums text-[#39FF14]">
                        {pct(d.confidence)}
                      </div>
                    </td>

                    <td className="px-3 py-3">
                      <SeverityBadge
                        level={d.severity}
                        score={d.severity_score}
                      />
                    </td>

                    <td className="whitespace-nowrap px-3 py-3 font-mono text-[10px] text-slate-400">
                      {coord(d.latitude, d.longitude)}
                    </td>

                    <td className="px-3 py-3">
                      <SourceBadge source={d.location_source} />
                    </td>

                    <td className="px-3 py-3">
                      <div className="font-mono text-[10px] uppercase text-slate-300">
                        {d.kind}
                      </div>
                      {d.video_time_s !== null && (
                        <div className="mt-1 font-mono text-[9px] text-slate-500">
                          @ {d.video_time_s.toFixed(1)}s
                        </div>
                      )}
                    </td>

                    <td
                      className="max-w-[160px] truncate px-3 py-3 font-mono text-[10px] text-slate-500"
                      title={d.model_version}
                    >
                      {d.model_version}
                    </td>

                    <td className="whitespace-nowrap px-3 py-3">
                      <div className="flex items-center justify-end gap-2">
                        {d.latitude !== null && (
                          <Link
                            to={`/map?focus=${d.inference_id}`}
                            title="Show on map"
                            className="rounded-md border border-white/10 p-2 text-slate-500 transition hover:border-[#00E5FF]/40 hover:bg-[#00E5FF]/[0.06] hover:text-[#00E5FF]"
                          >
                            <MapPinned className="h-3.5 w-3.5" />
                          </Link>
                        )}

                        <button
                          onClick={() => remove(d.id)}
                          title="Delete detection"
                          className="rounded-md border border-white/10 p-2 text-slate-500 transition hover:border-[#FF334F]/40 hover:bg-[#FF334F]/[0.06] hover:text-[#FF334F]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {data && data.total > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] px-4 py-3">
            <div className="font-mono text-[10px] text-slate-500">
              TOTAL RECORDS:
              <span className="ml-2 font-bold text-white">
                {data.total}
              </span>
              <span className="mx-2 text-slate-700">|</span>
              SHOWING:
              <span className="ml-2 text-[#39FF14]">
                {page * PAGE + 1}–
                {Math.min((page + 1) * PAGE, data.total)}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                disabled={page === 0}
                onClick={() => setPage(page - 1)}
                className="rounded-md border border-white/10 px-3 py-2 font-mono text-[10px] text-slate-400 transition hover:border-[#39FF14]/40 hover:text-[#39FF14] disabled:cursor-not-allowed disabled:opacity-30"
              >
                PREVIOUS
              </button>

              <span className="min-w-[90px] text-center font-mono text-[10px] text-slate-400">
                PAGE {page + 1} / {pages}
              </span>

              <button
                disabled={page + 1 >= pages}
                onClick={() => setPage(page + 1)}
                className="rounded-md border border-white/10 px-3 py-2 font-mono text-[10px] text-slate-400 transition hover:border-[#39FF14]/40 hover:text-[#39FF14] disabled:cursor-not-allowed disabled:opacity-30"
              >
                NEXT
              </button>
            </div>
          </div>
        )}
      </section>
    </>
  )
}
