
import { useEffect, useRef, useState } from 'react'
import {
  Camera,
  CameraOff,
  Save,
  Activity,
  Crosshair,
  Gauge,
  ScanLine,
  ShieldCheck,
  Radio,
  MapPin,
  AlertTriangle,
  Eye,
} from 'lucide-react'
import { apiSend } from '../lib/api'
import { loadSettings } from '../lib/settings'
import { CLASS_COLORS, pct } from '../lib/format'
import { useBrowserLocation } from '../lib/geolocation'
import type { DetectionResult } from '../lib/types'
import { ClassBadge, ErrorState, SeverityBadge } from '../components/ui'

/** Webcam detection: frames are captured in the browser and sent to the API (~1 request in flight at a time). */
export default function Live() {
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const runningRef = useRef(false)

  const [running, setRunning] = useState(false)
  const [dets, setDets] = useState<DetectionResult[]>([])
  const [stats, setStats] = useState({ fps: 0, ms: 0 })
  const [conf, setConf] = useState(() => loadSettings().defaultConf)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState<string | null>(null)

  const geo = useBrowserLocation()
  const confRef = useRef(conf)

  useEffect(() => {
    confRef.current = conf
  }, [conf])

  const grab = (): Promise<Blob | null> => {
    const v = videoRef.current

    if (!v || !v.videoWidth || !v.videoHeight) {
      return Promise.resolve(null)
    }

    const c = document.createElement('canvas')
    c.width = v.videoWidth
    c.height = v.videoHeight

    const ctx = c.getContext('2d')
    if (!ctx) return Promise.resolve(null)

    ctx.drawImage(v, 0, 0)

    return new Promise((resolve) => {
      c.toBlob(resolve, 'image/jpeg', 0.85)
    })
  }

  const draw = (d: DetectionResult[], w: number, h: number) => {
    const c = canvasRef.current
    if (!c) return

    c.width = w
    c.height = h

    const ctx = c.getContext('2d')
    if (!ctx) return

    ctx.clearRect(0, 0, w, h)
    ctx.lineWidth = Math.max(2, w / 300)
    ctx.font = `600 ${Math.max(14, w / 45)}px Inter, sans-serif`

    for (const x of d) {
      const [x1, y1, x2, y2] = x.bbox

      ctx.strokeStyle = CLASS_COLORS[x.class_code]
      ctx.fillStyle = CLASS_COLORS[x.class_code]

      ctx.strokeRect(x1, y1, x2 - x1, y2 - y1)

      const label = `${x.class_code} ${(x.confidence * 100).toFixed(0)}%`
      const tw = ctx.measureText(label).width

      ctx.fillRect(x1, Math.max(0, y1 - 22), tw + 8, 22)

      ctx.fillStyle = '#fff'
      ctx.fillText(label, x1 + 4, Math.max(16, y1 - 6))
    }
  }

  const stop = () => {
    runningRef.current = false
    setRunning(false)

    streamRef.current?.getTracks().forEach((track) => track.stop())
    streamRef.current = null

    if (videoRef.current) {
      videoRef.current.pause()
      videoRef.current.srcObject = null
    }

    const ctx = canvasRef.current?.getContext('2d')
    if (ctx && canvasRef.current) {
      ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height)
    }
  }

  const loop = async () => {
    let frames = 0
    let t0 = performance.now()

    while (runningRef.current) {
      const video = videoRef.current

      if (!video || video.readyState < 2) {
        await new Promise((resolve) => setTimeout(resolve, 100))
        continue
      }

      const blob = await grab()

      if (!blob) {
        await new Promise((resolve) => setTimeout(resolve, 50))
        continue
      }

      const fd = new FormData()
      fd.append('file', blob, 'frame.jpg')
      fd.append('conf', String(confRef.current))

      try {
        const response = await apiSend<{
          detections: DetectionResult[]
          inference_ms: number
          width: number
          height: number
        }>('/inference/frame', 'POST', fd)

        if (!runningRef.current) break

        setDets(response.detections)
        draw(response.detections, response.width, response.height)

        frames++

        const dt = (performance.now() - t0) / 1000

        if (dt > 1) {
          setStats({
            fps: frames / dt,
            ms: response.inference_ms,
          })

          frames = 0
          t0 = performance.now()
        }
      } catch (e: any) {
        if (runningRef.current) {
          setError(e.message || 'Frame inference failed.')
          stop()
        }

        break
      }
    }
  }

  const start = async () => {
    setError(null)
    setSaved(null)

    if (!navigator.mediaDevices?.getUserMedia) {
      setError(
        'Camera access is unavailable. Use localhost or HTTPS in a supported browser.',
      )
      return
    }

    try {
      const video = videoRef.current

      if (!video) {
        setError('Camera viewport is not ready. Please refresh the page.')
        return
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'environment',
          width: { ideal: 1280 },
        },
        audio: false,
      })

      streamRef.current = stream

      // The video element is always mounted, so its ref is available here.
      video.srcObject = stream
      video.muted = true
      video.playsInline = true

      await video.play()

      runningRef.current = true
      setRunning(true)

      loop()
    } catch (e: any) {
      streamRef.current?.getTracks().forEach((track) => track.stop())
      streamRef.current = null

      if (videoRef.current) {
        videoRef.current.pause()
        videoRef.current.srcObject = null
      }

      setError(
        e.name === 'NotAllowedError'
          ? 'Camera permission denied. Allow camera access in your browser settings.'
          : e.name === 'NotFoundError'
            ? 'No camera was found on this device.'
            : `Camera unavailable: ${e.message}`,
      )
    }
  }

  useEffect(() => {
    return () => {
      runningRef.current = false

      streamRef.current?.getTracks().forEach((track) => track.stop())
      streamRef.current = null

      if (videoRef.current) {
        videoRef.current.pause()
        videoRef.current.srcObject = null
      }
    }
  }, [])

  const snapshot = async () => {
    const blob = await grab()
    if (!blob) return

    setError(null)

    const fix = geo.fix ?? await geo.request()

    const fd = new FormData()
    fd.append('file', blob, 'webcam.jpg')
    fd.append('conf', String(conf))
    fd.append('save', 'true')

    if (fix) {
      fd.append('latitude', String(fix.lat))
      fd.append('longitude', String(fix.lon))
      fd.append('location_accuracy_m', String(fix.accuracy))
    }

    try {
      const response = await apiSend<{
        inference_id: number
        detections: unknown[]
      }>('/inference/frame', 'POST', fd)

      setSaved(
        `Snapshot #${response.inference_id} saved with ${response.detections.length} detection(s)${
          fix ? ' and browser GPS.' : ' (no location).'
        }`,
      )
    } catch (e: any) {
      setError(e.message || 'Unable to save snapshot.')
    }
  }

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <div className="relative overflow-hidden rounded-xl border border-[#17332a] bg-[#080f10] p-5 sm:p-6">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.08]"
          style={{
            backgroundImage:
              'linear-gradient(rgba(57,255,20,.2) 1px, transparent 1px), linear-gradient(90deg, rgba(57,255,20,.2) 1px, transparent 1px)',
            backgroundSize: '28px 28px',
          }}
        />

        <div className="relative flex flex-col justify-between gap-5 md:flex-row md:items-center">
          <div>
            <div className="mb-2 flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.25em] text-[#39ff14]">
              <span
                className={`h-2 w-2 rounded-full ${
                  running ? 'animate-pulse bg-[#39ff14]' : 'bg-slate-600'
                }`}
              />
              RoadVision / Live Surveillance
            </div>

            <h1 className="text-2xl font-semibold tracking-tight text-slate-100 sm:text-3xl">
              Live Camera
            </h1>

            <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-400">
              Real-time road damage detection using your webcam or mobile camera.
              Frames are analysed by the backend model.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {running ? (
              <>
                <button
                  onClick={snapshot}
                  className="flex items-center gap-2 border border-cyan-500/40 bg-cyan-950/40 px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-cyan-300 transition hover:border-cyan-400 hover:bg-cyan-950/70"
                >
                  <Save size={15} /> Save snapshot
                </button>

                <button
                  onClick={stop}
                  className="flex items-center gap-2 border border-red-500/40 bg-red-950/30 px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-red-400 transition hover:border-red-400 hover:bg-red-950/60"
                >
                  <CameraOff size={15} /> Stop camera
                </button>
              </>
            ) : (
              <button
                onClick={start}
                className="flex items-center gap-2 border border-[#39ff14]/50 bg-[#17351f] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-[#39ff14] transition hover:border-[#39ff14] hover:bg-[#1c4427]"
              >
                <Camera size={16} /> Initialize camera
              </button>
            )}
          </div>
        </div>

        <div className="relative mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[#1c302a] pt-3 font-mono text-[10px] uppercase tracking-wider text-slate-500">
          <span className="flex items-center gap-2">
            <Radio size={12} className={running ? 'text-[#39ff14]' : 'text-slate-600'} />
            {running ? 'Live feed active' : 'Feed offline'}
          </span>

          <span className="flex items-center gap-2">
            <ScanLine size={12} /> AI frame analysis
          </span>

          <span className="flex items-center gap-2">
            <ShieldCheck size={12} /> Backend inference
          </span>

          <span className="flex items-center gap-2">
            <MapPin size={12} /> Browser GPS optional
          </span>
        </div>
      </div>

      {/* MAIN CONTENT */}
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_330px]">
        {/* CAMERA VIEWPORT */}
        <section className="min-w-0 overflow-hidden rounded-xl border border-[#1c302a] bg-[#0a1012]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1c302a] px-4 py-3">
            <div className="flex items-center gap-2">
              <Eye size={15} className="text-[#39ff14]" />
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-200">
                Surveillance viewport
              </h2>
            </div>

            <div className="flex items-center gap-2 font-mono text-[9px] uppercase tracking-wider">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  running ? 'animate-pulse bg-[#39ff14]' : 'bg-slate-600'
                }`}
              />

              <span className={running ? 'text-[#39ff14]' : 'text-slate-500'}>
                {running ? 'Receiving frames' : 'No active feed'}
              </span>
            </div>
          </div>

          <div className="p-3 sm:p-4">
            <div className="relative min-h-[320px] overflow-hidden border border-[#263b31] bg-[#050809] sm:min-h-[430px]">
              {/* FIX: Video is always mounted. Do not conditionally render it. */}
              <video
                ref={videoRef}
                muted
                playsInline
                autoPlay
                className="absolute inset-0 z-0 h-full w-full object-contain"
              />

              {/* Detection bounding-box overlay */}
              <canvas
                ref={canvasRef}
                className="pointer-events-none absolute inset-0 z-10 h-full w-full object-contain"
              />

              {/* Standby screen */}
              {!running && (
                <div className="relative z-20 flex min-h-[320px] flex-col items-center justify-center bg-[#050809] px-5 text-center sm:min-h-[430px]">
                  <div className="relative mb-5 flex h-20 w-20 items-center justify-center border border-[#315044] bg-[#0d1915] text-[#39ff14]">
                    <Camera size={34} />

                    <span className="absolute -right-1 -top-1 h-3 w-3 border border-[#39ff14] bg-[#10251a]" />
                  </div>

                  <div className="font-mono text-[10px] uppercase tracking-[0.25em] text-[#39ff14]">
                    Camera system standby
                  </div>

                  <h3 className="mt-2 text-lg font-semibold text-slate-200">
                    Surveillance feed offline
                  </h3>

                  <p className="mt-2 max-w-sm text-xs leading-relaxed text-slate-500">
                    Initialize the camera and grant browser permission to begin
                    live road damage detection.
                  </p>

                  <div className="mt-6 flex items-center gap-2 border border-[#263b31] bg-[#0b1412] px-3 py-2 font-mono text-[9px] text-slate-500">
                    <span className="h-1.5 w-1.5 rounded-full bg-slate-600" />
                    AWAITING CAMERA CONNECTION
                  </div>
                </div>
              )}

              {/* Live status overlays */}
              {running && (
                <div className="pointer-events-none absolute inset-0 z-20">
                  <div className="absolute left-3 top-3 flex items-center gap-2 border border-[#39ff14]/30 bg-black/70 px-2 py-1 font-mono text-[9px] uppercase tracking-wider text-[#39ff14]">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#39ff14]" />
                    Live
                  </div>

                  <div className="absolute right-3 top-3 border border-white/10 bg-black/70 px-2 py-1 font-mono text-[9px] text-slate-300">
                    AI OVERLAY
                  </div>

                  <div className="absolute bottom-3 left-3 font-mono text-[9px] uppercase tracking-wider text-white/50">
                    ROADVISION // CAMERA INPUT
                  </div>

                  <div className="absolute bottom-3 right-3 font-mono text-[9px] text-[#39ff14]">
                    {dets.length} OBJECT(S)
                  </div>
                </div>
              )}
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 font-mono text-[9px] uppercase tracking-wider text-slate-600">
              <span>Detection overlay / Bounding boxes</span>
              <span>Frames transmitted to backend</span>
            </div>
          </div>
        </section>

        {/* RIGHT SIDEBAR */}
        <div className="space-y-5">
          {/* LIVE TELEMETRY */}
          <section className="overflow-hidden rounded-xl border border-[#1c302a] bg-[#0a1012]">
            <div className="flex items-center justify-between border-b border-[#1c302a] px-4 py-3">
              <div className="flex items-center gap-2">
                <Activity size={15} className="text-[#39ff14]" />
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-200">
                  Live telemetry
                </h2>
              </div>

              <span className="font-mono text-[9px] text-slate-600">
                PERFORMANCE
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 p-3">
              <Metric
                icon={<Gauge size={14} />}
                label="Throughput"
                value={stats.fps.toFixed(1)}
                unit="FPS"
                color="text-[#39ff14]"
              />

              <Metric
                icon={<Activity size={14} />}
                label="Inference"
                value={stats.ms.toFixed(0)}
                unit="MS"
                color="text-cyan-300"
              />

              <Metric
                icon={<ScanLine size={14} />}
                label="Frame detections"
                value={String(dets.length)}
                unit="OBJECTS"
                color="text-amber-300"
              />

              <Metric
                icon={<Crosshair size={14} />}
                label="Confidence"
                value={conf.toFixed(2)}
                unit="THRESHOLD"
                color="text-slate-200"
              />
            </div>

            <div className="border-t border-[#1c302a] p-4">
              <div className="mb-3 flex items-center justify-between">
                <label className="text-xs font-medium text-slate-300">
                  Detection confidence
                </label>

                <span className="font-mono text-sm font-semibold text-[#39ff14]">
                  {conf.toFixed(2)}
                </span>
              </div>

              <input
                type="range"
                min={0.1}
                max={0.9}
                step={0.05}
                value={conf}
                onChange={(e) => setConf(Number(e.target.value))}
                className="w-full cursor-pointer accent-[#39ff14]"
              />

              <div className="mt-1 flex justify-between font-mono text-[9px] text-slate-600">
                <span>0.10 / SENSITIVE</span>
                <span>0.90 / STRICT</span>
              </div>
            </div>
          </section>

          {/* DETECTION FEED */}
          <section className="overflow-hidden rounded-xl border border-[#1c302a] bg-[#0a1012]">
            <div className="flex items-center justify-between border-b border-[#1c302a] px-4 py-3">
              <div className="flex items-center gap-2">
                <ScanLine size={15} className="text-cyan-300" />
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-200">
                  Detection feed
                </h2>
              </div>

              <span className="font-mono text-[9px] text-slate-600">
                {dets.length} FOUND
              </span>
            </div>

            {!dets.length ? (
              <div className="flex min-h-[130px] flex-col items-center justify-center p-4 text-center">
                <Crosshair size={22} className="mb-2 text-slate-600" />

                <p className="text-xs text-slate-500">
                  No damage detected in current frame.
                </p>

                <p className="mt-1 font-mono text-[9px] text-slate-600">
                  AWAITING DETECTION DATA
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-[#1c302a]">
                {dets.map((d, i) => (
                  <li
                    key={i}
                    className="flex items-center justify-between gap-2 px-3 py-3 transition hover:bg-[#101a17]"
                  >
                    <div className="min-w-0">
                      <ClassBadge code={d.class_code} showName={false} />

                      <div className="mt-1 font-mono text-[9px] text-slate-600">
                        DETECTION_{String(i + 1).padStart(2, '0')}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <span className="font-mono text-[10px] tabular-nums text-slate-300">
                        {pct(d.confidence)}
                      </span>

                      <SeverityBadge level={d.severity} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* SNAPSHOT MESSAGE */}
          {saved && (
            <div className="border border-[#315b3d] bg-[#102319] p-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#39ff14]">
                <Save size={14} /> Snapshot saved
              </div>

              <p className="mt-2 text-[11px] leading-relaxed text-slate-300">
                {saved}
              </p>
            </div>
          )}

          {/* ERROR MESSAGE */}
          {error && <ErrorState message={error} />}

          {/* CAMERA NOTICE */}
          <div className="flex gap-2 border border-[#263b31] bg-[#0b1412] p-3">
            <AlertTriangle size={15} className="mt-0.5 shrink-0 text-amber-400" />

            <p className="text-[10px] leading-relaxed text-slate-500">
              Camera access requires localhost or HTTPS. Frames are processed
              by the backend and are not stored unless you save a snapshot.
              Saving a snapshot may request browser GPS permission.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

function Metric({
  icon,
  label,
  value,
  unit,
  color,
}: {
  icon: React.ReactNode
  label: string
  value: string
  unit: string
  color: string
}) {
  return (
    <div className="border border-[#20352e] bg-[#0b1412] p-3">
      <div className="flex items-center gap-2 text-slate-500">
        {icon}
        <span className="text-[10px]">{label}</span>
      </div>

      <div className={`mt-2 font-mono text-xl font-semibold tabular-nums ${color}`}>
        {value}
      </div>

      <div className="mt-1 font-mono text-[8px] uppercase tracking-wider text-slate-600">
        {unit}
      </div>
    </div>
  )
}
