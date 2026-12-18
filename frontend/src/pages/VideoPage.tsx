
import { useEffect, useRef, useState } from 'react'
import { Film, Route as RouteIcon, Upload, Activity, Clock3, Crosshair, MapPin, Play, ScanLine, Video, Gauge, Database, ChevronRight } from 'lucide-react'
import { apiGet, apiSend, useApi } from '../lib/api'
import { loadSettings } from '../lib/settings'
import { STATIC } from '../lib/staticMode'
import { CLASS_CODES, CLASS_COLORS, dateTime, pct } from '../lib/format'
import type { Inference } from '../lib/types'
import LocationPicker, { NO_LOCATION, type PickedLocation } from '../components/LocationPicker'
import { ClassBadge, EmptyState, ErrorState, SeverityBadge, SourceBadge, Spinner } from '../components/ui'

export default function VideoPage() {
  const [file, setFile] = useState<File | null>(null)
  const [route, setRoute] = useState<File | null>(null)
  const [conf, setConf] = useState(() => loadSettings().defaultConf)
  const [stride, setStride] = useState(3)
  const [locMode, setLocMode] = useState<'none' | 'route' | 'fixed'>('none')
  const [loc, setLoc] = useState<PickedLocation>(NO_LOCATION)
  const [jobId, setJobId] = useState<number | null>(null)
  const [job, setJob] = useState<Inference | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const videoRef = useRef<HTMLVideoElement>(null)
  const overlayRef = useRef<HTMLCanvasElement>(null)
  const history = useApi<Inference[]>('/videos', { limit: 10 }, [job?.status])

  useEffect(() => {
    if (!jobId) return
    let stop = false
    let timer: ReturnType<typeof setTimeout> | undefined

    const tick = async () => {
      try {
        const j = await apiGet<Inference>(`/inference/video/${jobId}`)
        if (stop) return
        setJob(j)
        if (j.status === 'queued' || j.status === 'processing') {
          timer = setTimeout(tick, 1000)
        }
      } catch (e: any) {
        if (!stop) setError(e.message)
      }
    }

    tick()
    return () => {
      stop = true
      if (timer) clearTimeout(timer)
    }
  }, [jobId])

  const submit = async () => {
    if (!file) return
    setBusy(true)
    setError(null)
    setJob(null)

    const fd = new FormData()
    fd.append('file', file)
    fd.append('conf', String(conf))
    fd.append('stride', String(stride))

    if (locMode === 'route' && route) {
      fd.append('route_file', route)
    }

    if (locMode === 'fixed' && loc.lat !== null && loc.lon !== null) {
      fd.append('latitude', String(loc.lat))
      fd.append('longitude', String(loc.lon))
      fd.append('location_source', loc.source ?? 'manual')
    }

    try {
      const r = await apiSend<{ job_id: number }>('/inference/video', 'POST', fd)
      setJobId(r.job_id)
    } catch (e: any) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  const seek = (t: number | null) => {
    if (videoRef.current && t !== null) {
      videoRef.current.currentTime = t
      videoRef.current.play()
    }
  }

  const running = job && (job.status === 'queued' || job.status === 'processing')
  const duration = job?.extra?.duration_s as number | undefined

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-xl border border-[#17332a] bg-[#080f10] p-5 sm:p-6">
        <div className="pointer-events-none absolute inset-0 opacity-[0.08]"
          style={{ backgroundImage: 'linear-gradient(rgba(57,255,20,.2) 1px, transparent 1px), linear-gradient(90deg, rgba(57,255,20,.2) 1px, transparent 1px)', backgroundSize: '28px 28px' }} />
        <div className="relative flex flex-col justify-between gap-5 md:flex-row md:items-center">
          <div>
            <div className="mb-2 flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.25em] text-[#39ff14]">
              <span className="h-2 w-2 animate-pulse rounded-full bg-[#39ff14]" />
              RoadVision / Video Intelligence
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-100 sm:text-3xl">Video Detection</h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400">
              Analyse road footage frame by frame. Extract damage detections, review timestamped events and optionally map them to a GPS route.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:min-w-[260px]">
            <div className="border border-[#20352e] bg-[#0b1715] p-3">
              <div className="font-mono text-[9px] uppercase tracking-widest text-slate-500">Detection engine</div>
              <div className="mt-1 flex items-center gap-2 text-xs font-medium text-[#39ff14]">
                <Activity size={13} /> FRAME ANALYSIS
              </div>
            </div>
            <div className="border border-[#20352e] bg-[#0b1715] p-3">
              <div className="font-mono text-[9px] uppercase tracking-widest text-slate-500">GPS mapping</div>
              <div className="mt-1 flex items-center gap-2 text-xs font-medium text-cyan-300">
                <Crosshair size={13} /> {locMode === 'none' ? 'DISABLED' : 'CONFIGURED'}
              </div>
            </div>
          </div>
        </div>
        <div className="relative mt-5 flex flex-wrap gap-x-5 gap-y-2 border-t border-[#1c302a] pt-3 font-mono text-[10px] uppercase tracking-wider text-slate-500">
          <span className="flex items-center gap-2"><Video size={12} /> Video ingestion</span>
          <span className="flex items-center gap-2"><ScanLine size={12} /> Frame sampling</span>
          <span className="flex items-center gap-2"><MapPin size={12} /> Optional geolocation</span>
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-[360px_minmax(0,1fr)]">
        <div className="space-y-5">
          <section className="overflow-hidden rounded-xl border border-[#1c302a] bg-[#0a1012]">
            <div className="flex items-center justify-between border-b border-[#1c302a] px-4 py-3">
              <div className="flex items-center gap-2">
                <Upload size={15} className="text-[#39ff14]" />
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-200">Video intake</h2>
              </div>
              <span className="font-mono text-[9px] text-slate-600">INPUT_01</span>
            </div>
            <div className="space-y-4 p-4">
              <label className="group flex min-h-[155px] cursor-pointer flex-col items-center justify-center border border-dashed border-[#315044] bg-[#0b1715] px-4 py-5 text-center transition hover:border-[#39ff14] hover:bg-[#102019]">
                <div className="mb-3 flex h-11 w-11 items-center justify-center border border-[#315044] bg-[#102019] text-[#39ff14] transition group-hover:border-[#39ff14]">
                  <Film size={21} />
                </div>
                <span className="max-w-full truncate text-sm font-medium text-slate-200">
                  {file?.name ?? 'Select video footage'}
                </span>
                <span className="mt-1 text-xs text-slate-500">
                  {file ? `${(file.size / (1024 * 1024)).toFixed(2)} MB · Ready for processing` : 'MP4 · MOV · AVI · MKV · WebM'}
                </span>
                <span className="mt-3 font-mono text-[9px] uppercase tracking-widest text-[#39ff14]">Browse files</span>
                <input
                  type="file"
                  accept=".mp4,.mov,.avi,.mkv,.webm,.m4v"
                  className="hidden"
                  onChange={(e) => {
                    setFile(e.target.files?.[0] ?? null)
                    setJob(null)
                    setError(null)
                  }}
                />
              </label>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label className="text-xs font-medium text-slate-300">Confidence threshold</label>
                  <span className="font-mono text-sm font-semibold text-[#39ff14]">{conf.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={0.05}
                  max={0.9}
                  step={0.05}
                  value={conf}
                  onChange={(e) => setConf(Number(e.target.value))}
                  className="w-full cursor-pointer accent-[#39ff14]"
                />
                <div className="mt-1 flex justify-between font-mono text-[9px] text-slate-600">
                  <span>0.05 / SENSITIVE</span><span>0.90 / STRICT</span>
                </div>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <label className="text-xs font-medium text-slate-300">{STATIC ? 'Sampling interval' : 'Frame stride'}</label>
                  <span className="font-mono text-sm font-semibold text-cyan-300">
                    {STATIC ? `${(stride / 30).toFixed(2)} s` : `${stride} frames`}
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={15}
                  value={stride}
                  onChange={(e) => setStride(Number(e.target.value))}
                  className="w-full cursor-pointer accent-cyan-400"
                />
                <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
                  {STATIC
                    ? 'Browser demo analyses one frame per interval. Detection boxes are overlaid during playback.'
                    : 'Higher stride reduces processing workload. Detection boxes are carried between analysed frames.'}
                </p>
              </div>

              <div className="border-t border-[#1c302a] pt-3">
                <div className="mb-2 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  <Gauge size={13} /> Processing configuration
                </div>
                <div className="grid grid-cols-2 gap-2 font-mono text-[10px]">
                  <div className="bg-[#080d0f] p-2.5">
                    <div className="text-slate-600">CONFIDENCE</div>
                    <div className="mt-1 text-slate-300">{conf.toFixed(2)}</div>
                  </div>
                  <div className="bg-[#080d0f] p-2.5">
                    <div className="text-slate-600">STRIDE</div>
                    <div className="mt-1 text-slate-300">{stride}</div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="overflow-hidden rounded-xl border border-[#1c302a] bg-[#0a1012]">
            <div className="flex items-center justify-between border-b border-[#1c302a] px-4 py-3">
              <div className="flex items-center gap-2">
                <MapPin size={15} className="text-cyan-300" />
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-200">Geospatial settings</h2>
              </div>
              <span className="font-mono text-[9px] text-slate-600">OPTIONAL</span>
            </div>
            <div className="p-4">
              <div className="mb-3 grid grid-cols-3 gap-1 border border-[#20352e] bg-[#080d0f] p-1">
                {(['none', 'route', 'fixed'] as const).map((m) => (
                  <button
                    key={m}
                    onClick={() => setLocMode(m)}
                    className={`px-2 py-2 text-[10px] font-semibold uppercase tracking-wide transition ${
                      locMode === m
                        ? 'bg-[#173124] text-[#39ff14] shadow-[inset_0_0_0_1px_#315b3d]'
                        : 'text-slate-500 hover:text-slate-200'
                    }`}
                  >
                    {m === 'none' ? 'None' : m === 'route' ? 'GPS route' : 'Point'}
                  </button>
                ))}
              </div>

              {locMode === 'route' && (
                <div className="space-y-2">
                  <label className="block text-xs font-medium text-slate-300">Route file (CSV / GPX)</label>
                  <label className="flex cursor-pointer items-center gap-3 border border-dashed border-[#315044] bg-[#0b1715] p-3 transition hover:border-cyan-400">
                    <RouteIcon size={18} className="shrink-0 text-cyan-300" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs text-slate-200">{route?.name ?? 'Choose GPS track file'}</div>
                      <div className="mt-1 text-[10px] text-slate-500">CSV: time_s, lat, lon · GPX: timestamped track</div>
                    </div>
                    <ChevronRight size={14} className="text-slate-600" />
                    <input
                      type="file"
                      accept=".csv,.gpx"
                      className="hidden"
                      onChange={(e) => setRoute(e.target.files?.[0] ?? null)}
                    />
                  </label>
                  <p className="text-[10px] leading-relaxed text-slate-500">
                    GPS positions are interpolated for each detection. Frames outside the track receive no location.
                  </p>
                </div>
              )}

              {locMode === 'fixed' && <LocationPicker value={loc} onChange={setLoc} compact />}

              {locMode === 'none' && (
                <div className="flex gap-2 border border-[#26332e] bg-[#0c1314] p-3">
                  <Crosshair size={15} className="mt-0.5 shrink-0 text-slate-500" />
                  <p className="text-[11px] leading-relaxed text-slate-500">
                    Coordinates will not be attached to detections. Results without coordinates will not appear on the damage map.
                  </p>
                </div>
              )}
            </div>
          </section>

          <button
            onClick={submit}
            disabled={!file || busy || !!running || (locMode === 'route' && !route)}
            className="flex w-full items-center justify-center gap-2 border border-[#39ff14]/50 bg-[#17351f] px-4 py-3.5 text-xs font-bold uppercase tracking-[0.16em] text-[#39ff14] transition hover:border-[#39ff14] hover:bg-[#1c4427] disabled:cursor-not-allowed disabled:border-[#29332d] disabled:bg-[#111817] disabled:text-slate-600"
          >
            {busy || running ? <Activity size={16} className="animate-pulse" /> : <ScanLine size={16} />}
            {busy ? 'Uploading footage...' : running ? 'Analysis in progress...' : 'Initialize video analysis'}
          </button>

          {error && <ErrorState message={error} />}
        </div>

        <div className="min-w-0 space-y-5">
          <section className="overflow-hidden rounded-xl border border-[#1c302a] bg-[#0a1012]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1c302a] px-4 py-3">
              <div className="flex items-center gap-2">
                <Activity size={15} className="text-[#39ff14]" />
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-200">Analysis output</h2>
              </div>
              {job ? (
                <div className="flex items-center gap-2 font-mono text-[10px] uppercase">
                  <span className="text-slate-500">JOB_{job.id}</span>
                  <span className={`border px-2 py-1 ${
                    job.status === 'completed'
                      ? 'border-[#315b3d] bg-[#11251a] text-[#39ff14]'
                      : job.status === 'failed'
                        ? 'border-red-900 bg-red-950/40 text-red-400'
                        : 'border-amber-900 bg-amber-950/30 text-amber-300'
                  }`}>{job.status}</span>
                </div>
              ) : (
                <span className="font-mono text-[9px] uppercase tracking-wider text-slate-600">Awaiting input</span>
              )}
            </div>

            <div className="p-4 sm:p-5">
              {!job ? (
                <div className="flex min-h-[300px] flex-col items-center justify-center border border-dashed border-[#263b31] bg-[#080d0f] px-5 text-center">
                  <div className="mb-4 flex h-16 w-16 items-center justify-center border border-[#315044] bg-[#0d1915] text-[#39ff14]">
                    <Film size={28} />
                  </div>
                  <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#39ff14]">Video analysis standby</div>
                  <h3 className="mt-2 text-base font-semibold text-slate-200">No footage loaded</h3>
                  <p className="mt-2 max-w-sm text-xs leading-relaxed text-slate-500">
                    Select a road video and initialize analysis. Processed footage, performance metrics and detected damage will appear here.
                  </p>
                  <div className="mt-6 flex items-center gap-2 font-mono text-[9px] text-slate-600">
                    <span className="h-1.5 w-1.5 rounded-full bg-slate-600" /> ENGINE STANDBY
                  </div>
                </div>
              ) : running ? (
                <div className="flex min-h-[300px] flex-col justify-center border border-[#263b31] bg-[#080d0f] p-6">
                  <div className="mb-5 flex items-center justify-between gap-3">
                    <div>
                      <div className="font-mono text-[10px] uppercase tracking-widest text-amber-300">Processing pipeline</div>
                      <h3 className="mt-2 text-lg font-semibold text-slate-100">
                        {job.status === 'queued' ? 'Job queued' : 'Analysing video frames'}
                      </h3>
                    </div>
                    <Activity size={25} className="animate-pulse text-[#39ff14]" />
                  </div>
                  <div className="mb-2 flex justify-between font-mono text-xs">
                    <span className="text-slate-500">PROCESSING PROGRESS</span>
                    <span className="text-[#39ff14]">{pct(job.progress, 0)}</span>
                  </div>
                  <div className="h-2 overflow-hidden bg-[#17231e]">
                    <div
                      className="h-full bg-[#39ff14] shadow-[0_0_12px_rgba(57,255,20,.4)] transition-all duration-500"
                      style={{ width: `${Math.max(0, Math.min(100, job.progress * 100))}%` }}
                    />
                  </div>
                  <div className="mt-5 grid grid-cols-2 gap-3">
                    <div className="border border-[#20352e] bg-[#0b1412] p-3">
                      <div className="font-mono text-[9px] text-slate-600">JOB ID</div>
                      <div className="mt-1 font-mono text-sm text-slate-200">#{job.id}</div>
                    </div>
                    <div className="border border-[#20352e] bg-[#0b1412] p-3">
                      <div className="font-mono text-[9px] text-slate-600">DETECTIONS SO FAR</div>
                      <div className="mt-1 font-mono text-sm text-slate-200">{job.num_detections}</div>
                    </div>
                  </div>
                  <p className="mt-5 text-[11px] text-slate-500">
                    Keep this page open while the processing job runs. Status is refreshed automatically.
                  </p>
                </div>
              ) : job.status === 'failed' ? (
                <ErrorState message={job.error ?? 'Processing failed'} />
              ) : (
                <div className="space-y-4">
                  {job.output_video_url ? (
                    <div className="relative overflow-hidden border border-[#263b31] bg-black">
                      <video
                        ref={videoRef}
                        src={job.output_video_url}
                        controls
                        className="block max-h-[520px] w-full bg-black"
                        onTimeUpdate={() => drawOverlay(job, videoRef.current, overlayRef.current)}
                        onSeeked={() => drawOverlay(job, videoRef.current, overlayRef.current)}
                      />
                      {job.extra?.overlay_frames && (
                        <canvas ref={overlayRef} className="pointer-events-none absolute inset-0 h-full w-full" />
                      )}
                      <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-2 border border-[#39ff14]/30 bg-black/75 px-2 py-1 font-mono text-[9px] uppercase tracking-wider text-[#39ff14]">
                        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#39ff14]" /> Annotated output
                      </div>
                    </div>
                  ) : (
                    <div className="border border-[#263b31] bg-[#080d0f] p-5">
                      <EmptyState title="Video no longer available">
                        Browser-processed videos are kept only until the page is reloaded; the detections below are saved.
                      </EmptyState>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    <Mini k="Analysed frames" v={job.extra?.frames ? `${job.extra?.processed_frames} / ${job.extra?.frames}` : `${job.extra?.processed_frames} (every ${job.extra?.sample_interval_s} s)`} />
                    <Mini k="Unique detections" v={job.num_detections} />
                    <Mini k="Mean inference" v={`${job.extra?.mean_inference_ms ?? '—'} ms`} />
                    <Mini k="Inference FPS" v={job.extra?.inference_fps ?? '—'} />
                  </div>

                  {duration && job.detections && job.detections.length > 0 && (
                    <div className="border border-[#20352e] bg-[#080d0f] p-4">
                      <div className="mb-3 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <Clock3 size={14} className="text-cyan-300" />
                          <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">Detection timeline</span>
                        </div>
                        <span className="font-mono text-[10px] text-slate-500">{duration.toFixed(1)} SEC</span>
                      </div>
                      <p className="mb-3 text-[10px] text-slate-500">Select a marker to jump to that detection in the video.</p>
                      <div className="relative h-9 border border-[#263b31] bg-[#101a17]">
                        {job.detections.map((d) => (
                          <button
                            key={d.id}
                            title={`${d.class_code} @ ${d.video_time_s?.toFixed(1)}s`}
                            onClick={() => seek(d.video_time_s)}
                            className="absolute top-1 h-7 w-1.5 -translate-x-1/2 rounded-sm transition hover:scale-y-125"
                            style={{
                              left: `${Math.max(0, Math.min(100, ((d.video_time_s ?? 0) / duration) * 100))}%`,
                              background: CLASS_COLORS[d.class_code],
                              boxShadow: `0 0 6px ${CLASS_COLORS[d.class_code]}`,
                            }}
                          />
                        ))}
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {CLASS_CODES.map((c) => <ClassBadge key={c} code={c} />)}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </section>

          {job?.status === 'completed' && (
            <section className="overflow-hidden rounded-xl border border-[#1c302a] bg-[#0a1012]">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1c302a] px-4 py-3">
                <div className="flex items-center gap-2">
                  <ScanLine size={15} className="text-[#39ff14]" />
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-200">Timestamped detections</h2>
                </div>
                <span className="font-mono text-[10px] text-slate-500">{job.detections?.length ?? 0} RECORDS</span>
              </div>
              <div className="border-b border-[#1c302a] px-4 py-3 text-[11px] leading-relaxed text-slate-500">
                Repeated sightings of the same defect across consecutive frames are merged. The best view is retained.
              </div>
              {!job.detections?.length ? (
                <div className="p-5"><EmptyState title="No damage detected in this video" /></div>
              ) : (
                <div className="max-h-[420px] overflow-auto">
                  <table className="w-full min-w-[650px] text-left text-xs">
                    <thead className="sticky top-0 z-10 bg-[#111b19] font-mono text-[9px] uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="px-4 py-3">Timestamp</th>
                        <th className="px-3 py-3">Frame</th>
                        <th className="px-3 py-3">Damage class</th>
                        <th className="px-3 py-3">Confidence</th>
                        <th className="px-3 py-3">Severity</th>
                        <th className="px-3 py-3">GPS source</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[...job.detections]
                        .sort((a, b) => (a.video_time_s ?? 0) - (b.video_time_s ?? 0))
                        .map((d) => (
                          <tr
                            key={d.id}
                            className="cursor-pointer border-t border-[#1c302a] transition hover:bg-[#122019]"
                            onClick={() => seek(d.video_time_s)}
                          >
                            <td className="whitespace-nowrap px-4 py-3 font-mono text-[10px] text-cyan-300">
                              {d.video_time_s?.toFixed(2)} s
                            </td>
                            <td className="px-3 py-2">
                              {d.crop_url
                                ? <img src={d.crop_url} className="h-10 w-14 border border-[#315044] object-cover" alt="Detection crop" />
                                : <span className="font-mono text-[10px] text-slate-600">—</span>}
                            </td>
                            <td className="px-3 py-3"><ClassBadge code={d.class_code} showName={false} /></td>
                            <td className="px-3 py-3 font-mono tabular-nums text-slate-300">{pct(d.confidence)}</td>
                            <td className="px-3 py-3"><SeverityBadge level={d.severity} /></td>
                            <td className="px-3 py-3"><SourceBadge source={d.location_source} /></td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          <section className="overflow-hidden rounded-xl border border-[#1c302a] bg-[#0a1012]">
            <div className="flex items-center justify-between border-b border-[#1c302a] px-4 py-3">
              <div className="flex items-center gap-2">
                <Database size={15} className="text-cyan-300" />
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-200">Previous video jobs</h2>
              </div>
              <span className="font-mono text-[9px] text-slate-600">RECENT / 10</span>
            </div>
            {history.loading ? (
              <div className="p-5"><Spinner /></div>
            ) : !history.data?.length ? (
              <div className="p-5 text-xs text-slate-500">No previous video jobs found.</div>
            ) : (
              <ul>
                {history.data.map((v) => (
                  <li key={v.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-[#172720] px-4 py-3 last:border-0 hover:bg-[#101a17]">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center border border-[#263b31] bg-[#0c1713] text-slate-400">
                        <Film size={16} />
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-xs font-medium text-slate-200">{v.source_filename}</div>
                        <div className="mt-1 text-[10px] text-slate-500">
                          {dateTime(v.created_at)} · {v.num_detections} detections · {v.status}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      {v.location_source === 'route' && <RouteIcon size={14} className="text-cyan-300" />}
                      <button
                        onClick={() => {
                          setJob(null)
                          setError(null)
                          setJobId(v.id)
                        }}
                        className="border border-[#315044] px-3 py-1.5 font-mono text-[9px] uppercase tracking-wider text-[#39ff14] transition hover:border-[#39ff14] hover:bg-[#17351f]"
                      >
                        Open job
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  )
}

function Mini({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="border border-[#20352e] bg-[#0b1412] px-3 py-3">
      <div className="font-mono text-[9px] uppercase tracking-wider text-slate-500">{k}</div>
      <div className="mt-1 break-words text-sm font-semibold tabular-nums text-slate-200">{v}</div>
    </div>
  )
}

/** Browser demo: the video is not re-encoded, so boxes are drawn live from the nearest analysed frame. */
function drawOverlay(job: Inference, v: HTMLVideoElement | null, c: HTMLCanvasElement | null) {
  const frames = job.extra?.overlay_frames as {
    t: number
    dets: { class_code: keyof typeof CLASS_COLORS; confidence: number; bbox: number[] }[]
  }[] | undefined

  if (!frames || !v || !c || !job.width || !job.height) return

  c.width = job.width
  c.height = job.height
  const ctx = c.getContext('2d')!
  ctx.clearRect(0, 0, c.width, c.height)

  let best = frames[0]
  for (const f of frames) {
    if (f.t <= v.currentTime + 1e-3) best = f
  }

  const lw = Math.max(2, c.width / 300)
  ctx.lineWidth = lw
  ctx.font = `600 ${Math.max(14, c.width / 45)}px Inter, sans-serif`

  for (const d of best?.dets ?? []) {
    const [x1, y1, x2, y2] = d.bbox
    ctx.strokeStyle = ctx.fillStyle = CLASS_COLORS[d.class_code]
    ctx.strokeRect(x1, y1, x2 - x1, y2 - y1)

    const label = `${d.class_code} ${(d.confidence * 100).toFixed(0)}%`
    ctx.fillRect(x1, Math.max(0, y1 - 24), ctx.measureText(label).width + 8, 24)
    ctx.fillStyle = '#fff'
    ctx.fillText(label, x1 + 4, Math.max(18, y1 - 6))
  }
}
