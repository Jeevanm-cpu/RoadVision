
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Activity,
  ArrowDownToLine,
  ArrowUpRight,
  Camera,
  CheckCircle2,
  Crosshair,
  Database,
  Download,
  FileImage,
  ImageUp,
  Info,
  MapPin,
  MapPinned,
  Radar,
  ScanLine,
  ScanSearch,
  Settings2,
  ShieldCheck,
  Target,
  Terminal,
  TriangleAlert,
  Upload,
  X,
  Zap,
} from 'lucide-react'

import { apiSend } from '../lib/api'
import { downloadImage, GPS_NOTE } from '../lib/exporting'
import { pct } from '../lib/format'
import { loadSettings } from '../lib/settings'
import { STATIC, asset } from '../lib/staticMode'
import type { ImageInferenceResponse } from '../lib/types'

import DetectionViewer from '../components/DetectionViewer'
import LocationPicker, {
  NO_LOCATION,
  type PickedLocation,
} from '../components/LocationPicker'

import {
  ClassBadge,
  EmptyState,
  ErrorState,
  SeverityBadge,
  SourceBadge,
  Spinner,
} from '../components/ui'

const SUPPORTED = [
  'image/jpeg',
  'image/jpg',
  'image/pjpeg',
  'image/png',
  'image/webp',
  'image/bmp',
  'image/avif',
  'image/heic',
  'image/heif',
]

const BROWSER_PREVIEWABLE = [
  'image/jpeg',
  'image/jpg',
  'image/pjpeg',
  'image/png',
  'image/webp',
  'image/bmp',
  'image/avif',
]

export default function Detect() {
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [conf, setConf] = useState(() => loadSettings().defaultConf)
  const [save, setSave] = useState(() => loadSettings().saveResults)
  const [loc, setLoc] = useState<PickedLocation>(NO_LOCATION)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [res, setRes] = useState<ImageInferenceResponse | null>(null)
  const [hover, setHover] = useState<number | null>(null)
  const [locSaved, setLocSaved] = useState(false)
  const [dragging, setDragging] = useState(false)

  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview)
    }
  }, [preview])

  const [samples, setSamples] = useState<
    { file: string; label: string }[]
  >([])

  useEffect(() => {
    if (STATIC) {
      fetch(asset('/data/demo/index.json')!)
        .then((r) => r.json())
        .then(setSamples)
        .catch(() => setSamples([]))
    }
  }, [])

  const pickSample = async (f: string) => {
    try {
      const response = await fetch(asset(`/data/demo/${f}`)!)
      const blob = await response.blob()
      pick(new File([blob], f, { type: 'image/jpeg' }))
    } catch {
      setError('Unable to load the selected test image.')
    }
  }

  const pick = (f: File | undefined) => {
    if (!f) return

    if (!SUPPORTED.includes(f.type)) {
      setFile(null)
      setPreview(null)
      setRes(null)
      setError(
        `"${f.name}" is ${f.type || 'an unknown type'}, which can't be read. Use a JPEG, PNG, WebP, BMP, AVIF or HEIC image.`,
      )
      return
    }

    setFile(f)
    setPreview(URL.createObjectURL(f))
    setRes(null)
    setError(null)
    setHover(null)
    setLocSaved(false)
  }

  const run = async () => {
    if (!file) return

    setBusy(true)
    setError(null)
    setLocSaved(false)

    const fd = new FormData()
    fd.append('file', file)
    fd.append('conf', String(conf))
    fd.append('save', String(save))
    fd.append('prefer_exif', String(loadSettings().preferExif))

    if (loc.lat !== null && loc.lon !== null) {
      fd.append('latitude', String(loc.lat))
      fd.append('longitude', String(loc.lon))
      fd.append('location_source', loc.source ?? 'manual')

      if (loc.accuracy !== null) {
        fd.append('location_accuracy_m', String(loc.accuracy))
      }
    }

    try {
      setRes(
        await apiSend<ImageInferenceResponse>(
          '/inference/image',
          'POST',
          fd,
        ),
      )
    } catch (e: any) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  const attachLocation = async () => {
    if (!res?.inference_id || loc.lat === null || loc.lon === null) {
      return
    }

    try {
      await apiSend(
        `/inferences/${res.inference_id}/location`,
        'PATCH',
        {
          latitude: loc.lat,
          longitude: loc.lon,
          source: loc.source ?? 'manual',
          accuracy_m: loc.accuracy,
        },
      )

      setRes({
        ...res,
        location: {
          lat: loc.lat,
          lon: loc.lon,
          source: loc.source ?? 'manual',
          accuracy_m: loc.accuracy,
        },
      })

      setLocSaved(true)
    } catch (e: any) {
      setError(e.message)
    }
  }

  const clearFile = () => {
    setFile(null)
    setPreview(null)
    setRes(null)
    setError(null)
    setHover(null)

    if (inputRef.current) {
      inputRef.current.value = ''
    }
  }

  const annotated = res ? annotatedSrc(res) : null

  return (
    <main className="min-w-0 space-y-6 pb-10 text-[#e5ece8]">

      {/* Page heading */}
      <header className="relative overflow-hidden border border-[#25372b] bg-[#090f0c]">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.12]"
          style={{
            backgroundImage:
              'linear-gradient(rgba(57,255,20,0.12) 1px, transparent 1px), linear-gradient(90deg, rgba(57,255,20,0.12) 1px, transparent 1px)',
            backgroundSize: '30px 30px',
          }}
        />

        <div className="relative flex flex-wrap items-center justify-between gap-5 p-5 sm:p-6">
          <div>
            <div className="mb-3 flex items-center gap-2 font-mono text-[9px] uppercase tracking-[0.2em] text-[#718779]">
              <span className="text-[#39ff14]">ROADVISION</span>
              <span>/</span>
              <span>INFERENCE MODULE</span>
              <span>/</span>
              <span className="text-[#00e5ff]">IMAGE</span>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center border border-[#39ff14]/35 bg-[#39ff14]/[0.07]">
                <ScanSearch size={22} className="text-[#39ff14]" />
              </div>

              <div>
                <h1 className="text-2xl font-bold tracking-tight text-[#eaffeb]">
                  Image <span className="text-[#39ff14]">Detection</span>
                </h1>
                <p className="mt-1 text-[10px] text-[#7b9080]">
                  YOLO ROAD DAMAGE ANALYSIS // IMAGE INFERENCE
                </p>
              </div>
            </div>

            <p className="mt-4 max-w-xl text-xs leading-6 text-[#819387]">
              Upload a road image. The trained model identifies damage
              regions, classifies road defects and estimates heuristic
              severity.
            </p>
          </div>

          <div className="flex items-center gap-2 border border-[#263b2d] bg-[#0e1711] px-3 py-2.5">
            <span
              className={`h-2 w-2 rounded-full ${
                busy
                  ? 'animate-pulse bg-[#ffb020] shadow-[0_0_8px_#ffb020]'
                  : 'bg-[#39ff14] shadow-[0_0_8px_#39ff14]'
              }`}
            />
            <span className="font-mono text-[9px] uppercase tracking-wider text-[#a6b8aa]">
              {busy ? 'INFERENCE RUNNING' : 'INFERENCE INTERFACE'}
            </span>
          </div>
        </div>

        <div className="relative flex flex-wrap items-center justify-between gap-2 border-t border-[#25372b] bg-[#0b130e] px-5 py-2.5 font-mono text-[8px] uppercase tracking-wider text-[#64796a]">
          <span>MODULE // IMG-001</span>
          <span>RDD2022 · YOLO · COMPUTER VISION</span>
        </div>
      </header>

      {/* Main workspace */}
      <div className="grid min-w-0 gap-5 xl:grid-cols-[350px_minmax(0,1fr)]">

        {/* Left configuration column */}
        <aside className="min-w-0 space-y-4">

          {/* Upload */}
          <section className="border border-[#293a2e] bg-[#0a100d]">
            <PanelHeading
              index="01"
              title="Image acquisition"
              subtitle="SOURCE INPUT"
              icon={Upload}
            />

            <div className="p-4">
              <div
                onDragOver={(e) => {
                  e.preventDefault()
                  setDragging(true)
                }}
                onDragLeave={(e) => {
                  e.preventDefault()
                  setDragging(false)
                }}
                onDrop={(e) => {
                  e.preventDefault()
                  setDragging(false)
                  pick(e.dataTransfer.files[0])
                }}
                onClick={() => inputRef.current?.click()}
                className={`relative flex min-h-[175px] cursor-pointer flex-col items-center justify-center border border-dashed p-5 text-center transition-all ${
                  dragging
                    ? 'border-[#39ff14] bg-[#39ff14]/[0.08]'
                    : file
                      ? 'border-[#39ff14]/40 bg-[#39ff14]/[0.025] hover:bg-[#39ff14]/[0.05]'
                      : 'border-[#3a4c3e] bg-[#0d1510] hover:border-[#39ff14]/60 hover:bg-[#39ff14]/[0.025]'
                }`}
              >
                {file ? (
                  <>
                    <div className="mb-3 flex h-11 w-11 items-center justify-center border border-[#39ff14]/40 bg-[#39ff14]/[0.07]">
                      <FileImage size={21} className="text-[#39ff14]" />
                    </div>

                    <p className="max-w-full break-all font-mono text-[10px] font-semibold text-[#d3e5d6]">
                      {file.name}
                    </p>

                    <p className="mt-2 font-mono text-[8px] uppercase tracking-wider text-[#6f8b75]">
                      SOURCE IMAGE SELECTED
                    </p>
                  </>
                ) : (
                  <>
                    <div className="mb-3 flex h-12 w-12 items-center justify-center border border-[#344b39] bg-[#111b14]">
                      <ImageUp size={22} className="text-[#39ff14]" />
                    </div>

                    <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#c8d9cc]">
                      {dragging ? 'Release to upload' : 'Drop image here'}
                    </p>

                    <p className="mt-2 text-[10px] text-[#718779]">
                      or click to browse your device
                    </p>

                    <p className="mt-4 font-mono text-[8px] text-[#536a5a]">
                      JPEG / PNG / WEBP / BMP / AVIF / HEIC
                    </p>
                  </>
                )}
              </div>

              <input
                ref={inputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => pick(e.target.files?.[0])}
              />

              {file && (
                <div className="mt-3 flex items-center justify-between gap-2 border border-[#25372b] bg-[#0e1711] px-3 py-2">
                  <span className="truncate font-mono text-[9px] text-[#819387]">
                    {file.type || 'Unknown image type'}
                  </span>

                  <button
                    type="button"
                    onClick={clearFile}
                    className="flex shrink-0 items-center gap-1 font-mono text-[8px] uppercase text-[#ff6477] transition hover:text-[#ff9ba8]"
                  >
                    <X size={12} />
                    Remove
                  </button>
                </div>
              )}

              {samples.length > 0 && (
                <div className="mt-5">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="font-mono text-[8px] uppercase tracking-wider text-[#819387]">
                      Test image library
                    </span>
                    <span className="font-mono text-[8px] text-[#536a5a]">
                      RDD2022
                    </span>
                  </div>

                  <div className="grid grid-cols-4 gap-2">
                    {samples.map((x) => (
                      <button
                        key={x.file}
                        type="button"
                        title={x.label}
                        onClick={() => pickSample(x.file)}
                        className="group relative overflow-hidden border border-[#2b3d30] transition hover:border-[#39ff14]/70"
                      >
                        <img
                          src={asset(`/data/demo/${x.file}`)}
                          alt={x.label}
                          className="aspect-square w-full object-cover transition duration-300 group-hover:scale-110"
                          loading="lazy"
                        />
                        <span className="absolute inset-x-0 bottom-0 bg-black/75 px-1 py-1 font-mono text-[7px] text-[#c8d9cc]">
                          SAMPLE
                        </span>
                      </button>
                    ))}
                  </div>

                  <p className="mt-2 text-[9px] leading-4 text-[#607465]">
                    Held-out test images from RDD2022. CC BY 4.0.
                  </p>
                </div>
              )}
            </div>
          </section>

          {/* Inference settings */}
          <section className="border border-[#293a2e] bg-[#0a100d]">
            <PanelHeading
              index="02"
              title="Inference parameters"
              subtitle="MODEL CONFIGURATION"
              icon={Settings2}
            />

            <div className="space-y-5 p-4">
              <div>
                <div className="mb-3 flex items-center justify-between gap-2">
                  <label className="font-mono text-[9px] uppercase tracking-wider text-[#8ba092]">
                    Confidence threshold
                  </label>
                  <span className="border border-[#39ff14]/30 bg-[#39ff14]/[0.06] px-2 py-1 font-mono text-[11px] font-bold text-[#39ff14]">
                    {conf.toFixed(2)}
                  </span>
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

                <div className="mt-2 flex justify-between font-mono text-[8px] text-[#63786a]">
                  <span>0.05 // SENSITIVE</span>
                  <span>0.90 // STRICT</span>
                </div>

                <p className="mt-3 text-[9px] leading-4 text-[#718779]">
                  Higher thresholds require greater model confidence before
                  a detection is reported.
                </p>
              </div>

              <div className="border-t border-[#25372b] pt-4">
                <label className="flex cursor-pointer items-start gap-3">
                  <input
                    type="checkbox"
                    checked={save}
                    onChange={(e) => setSave(e.target.checked)}
                    className="mt-0.5 h-3.5 w-3.5 accent-[#39ff14]"
                  />

                  <span>
                    <span className="block font-mono text-[9px] font-semibold uppercase tracking-wider text-[#c5d8c9]">
                      Persist detection results
                    </span>
                    <span className="mt-1 block text-[9px] leading-4 text-[#718779]">
                      Save inference and detections to the database.
                    </span>
                  </span>
                </label>
              </div>
            </div>
          </section>

          {/* Location */}
          <section className="border border-[#293a2e] bg-[#0a100d]">
            <PanelHeading
              index="03"
              title="Geospatial data"
              subtitle="OPTIONAL GPS INPUT"
              icon={MapPin}
            />

            <div className="p-4">
              <p className="mb-3 text-[9px] leading-4 text-[#718779]">
                Coordinates are never guessed. Use real image GPS metadata
                or choose a location manually.
              </p>

              <LocationPicker
                value={loc}
                onChange={setLoc}
                compact
              />
            </div>
          </section>

          {/* Execute */}
          <button
            type="button"
            onClick={run}
            disabled={!file || busy}
            className="group flex w-full items-center justify-center gap-3 border border-[#39ff14]/60 bg-[#39ff14] px-4 py-4 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#061006] transition hover:bg-[#8bff75] hover:shadow-[0_0_25px_rgba(57,255,20,0.18)] disabled:cursor-not-allowed disabled:border-[#3a4b3d] disabled:bg-[#172019] disabled:text-[#66786a] disabled:shadow-none"
          >
            {busy ? (
              <>
                <Activity size={16} className="animate-pulse" />
                Running inference...
              </>
            ) : (
              <>
                <ScanSearch size={16} />
                {file ? 'Execute detection' : 'Select image to begin'}
                <ArrowUpRight size={14} />
              </>
            )}
          </button>

          {!file && (
            <p className="-mt-2 text-center font-mono text-[8px] text-[#657a69]">
              A SOURCE IMAGE IS REQUIRED TO START INFERENCE
            </p>
          )}

          {error && <ErrorState message={error} />}
        </aside>

        {/* Right results workspace */}
        <section className="min-w-0 space-y-4">

          {/* Detection viewport */}
          <div className="overflow-hidden border border-[#293a2e] bg-[#090f0c]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#293a2e] px-4 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center border border-[#00e5ff]/30 bg-[#00e5ff]/[0.06]">
                  <Radar size={17} className="text-[#00e5ff]" />
                </div>

                <div>
                  <h2 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#dce9df]">
                    Detection viewport
                  </h2>
                  <p className="mt-1 font-mono text-[8px] text-[#718779]">
                    SOURCE IMAGE // ANNOTATED OUTPUT
                  </p>
                </div>
              </div>

              {res ? (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="border border-[#39ff14]/30 bg-[#39ff14]/[0.06] px-2 py-1 font-mono text-[8px] text-[#39ff14]">
                    {res.detections.length} DETECTED
                  </span>

                  {res.saved && (
                    <span className="flex items-center gap-1 border border-[#2b4732] bg-[#101b13] px-2 py-1 font-mono text-[8px] text-[#91c99a]">
                      <CheckCircle2 size={11} />
                      SAVED #{res.inference_id}
                    </span>
                  )}
                </div>
              ) : (
                <span className="font-mono text-[8px] uppercase tracking-wider text-[#53695a]">
                  Awaiting input
                </span>
              )}
            </div>

            <div className="relative flex min-h-[350px] items-center justify-center overflow-hidden bg-[#060a08] p-3 sm:min-h-[440px] sm:p-5">
              <div
                className="pointer-events-none absolute inset-0 opacity-[0.13]"
                style={{
                  backgroundImage:
                    'linear-gradient(rgba(57,255,20,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(57,255,20,0.1) 1px, transparent 1px)',
                  backgroundSize: '26px 26px',
                }}
              />

              {!preview ? (
                <div className="relative z-10 flex max-w-sm flex-col items-center text-center">
                  <div className="relative mb-5 flex h-24 w-24 items-center justify-center border border-dashed border-[#39503f] bg-[#0d1710]">
                    <ScanLine size={36} className="text-[#39ff14]/60" />
                    <span className="absolute -right-1 -top-1 h-3 w-3 border-r border-t border-[#39ff14]" />
                    <span className="absolute -bottom-1 -left-1 h-3 w-3 border-b border-l border-[#39ff14]" />
                  </div>

                  <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.15em] text-[#a8bcae]">
                    Viewport offline
                  </p>

                  <p className="mt-2 text-[10px] leading-5 text-[#667c6b]">
                    Upload a road image to initialize the detection viewport
                    and inspect model predictions.
                  </p>
                </div>
              ) : res ? (
                res.annotated_base64 ? (
                  <img
                    src={`data:image/jpeg;base64,${res.annotated_base64}`}
                    className="relative z-10 max-h-[650px] max-w-full object-contain"
                    alt="Annotated road damage detection"
                  />
                ) : (
                  <div className="relative z-10 w-full">
                    <DetectionViewer
                      src={res.image_url ?? preview}
                      width={res.width}
                      height={res.height}
                      detections={res.detections}
                      highlight={hover}
                      onHover={setHover}
                    />
                  </div>
                )
              ) : file && !BROWSER_PREVIEWABLE.includes(file.type) ? (
                <div className="relative z-10 p-6 text-center">
                  <FileImage
                    size={34}
                    className="mx-auto mb-3 text-[#00e5ff]"
                  />
                  <p className="font-mono text-[10px] text-[#c4d8ca]">
                    {file.name}
                  </p>
                  <p className="mt-2 text-[10px] text-[#718779]">
                    Browser preview is unavailable for this format. The
                    server can still analyse the image.
                  </p>
                </div>
              ) : (
                <img
                  src={preview}
                  className="relative z-10 max-h-[650px] max-w-full object-contain"
                  alt="Selected road image preview"
                />
              )}

              {busy && (
                <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#050907]/85 backdrop-blur-sm">
                  <div className="flex h-16 w-16 items-center justify-center border border-[#39ff14]/40 bg-[#39ff14]/[0.07]">
                    <Radar
                      size={29}
                      className="animate-pulse text-[#39ff14]"
                    />
                  </div>

                  <p className="mt-5 font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-[#39ff14]">
                    Analysing road image
                  </p>

                  <p className="mt-2 font-mono text-[8px] text-[#77927c]">
                    YOLO INFERENCE ENGINE ACTIVE
                  </p>
                </div>
              )}
            </div>

            {/* Viewport footer */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#293a2e] bg-[#0b130e] px-4 py-3">
              <div className="flex items-center gap-2 font-mono text-[8px] uppercase tracking-wider text-[#657a69]">
                <Crosshair size={12} className="text-[#39ff14]" />
                {res ? 'Annotated inference output' : 'Image preview area'}
              </div>

              {res && (
                <div className="flex flex-wrap items-center gap-3 font-mono text-[8px] text-[#809487]">
                  <span>{res.width} × {res.height} PX</span>
                  <span className="text-[#344a39]">/</span>
                  <span>{res.inference_ms.toFixed(0)} MS</span>
                </div>
              )}
            </div>
          </div>

          {/* Result actions */}
          {res && (
            <div className="flex flex-wrap items-center justify-between gap-3 border border-[#293a2e] bg-[#0a100d] p-4">
              <div>
                <p className="font-mono text-[9px] uppercase tracking-wider text-[#9caf9f]">
                  Inference completed
                </p>
                <p className="mt-1 text-[9px] text-[#637769]">
                  Model {res.model_version} · {res.inference_ms.toFixed(0)} ms
                </p>
              </div>

              {annotated && (
                <button
                  type="button"
                  onClick={() =>
                    downloadImage(
                      annotated,
                      `rdd_yolo_${res.inference_id ?? 'result'}_annotated.jpg`,
                    )
                  }
                  className="inline-flex items-center gap-2 border border-[#00e5ff]/35 bg-[#00e5ff]/[0.05] px-3 py-2.5 font-mono text-[8px] uppercase tracking-wider text-[#00e5ff] transition hover:bg-[#00e5ff]/[0.1]"
                >
                  <Download size={13} />
                  Download annotated image
                </button>
              )}
            </div>
          )}

          {/* Detection table */}
          {res && (
            <div className="overflow-hidden border border-[#293a2e] bg-[#090f0c]">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#293a2e] px-4 py-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center border border-[#ffb020]/30 bg-[#ffb020]/[0.06]">
                    <Target size={15} className="text-[#ffb020]" />
                  </div>

                  <div>
                    <h3 className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#dce9df]">
                      Detection intelligence
                    </h3>
                    <p className="mt-1 font-mono text-[8px] text-[#718779]">
                      CLASSIFICATION AND BOUNDING BOX DATA
                    </p>
                  </div>
                </div>

                <span className="font-mono text-[9px] text-[#819487]">
                  {res.detections.length} RESULTS
                </span>
              </div>

              {res.detections.length === 0 ? (
                <div className="p-6">
                  <EmptyState title="No road damage detected">
                    Nothing was found above the {conf.toFixed(2)} confidence
                    threshold. Try lowering the threshold and analysing again.
                  </EmptyState>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left">
                    <thead>
                      <tr className="border-b border-[#293a2e] bg-[#0e1711]">
                        {[
                          '#',
                          'CLASS',
                          'CONFIDENCE',
                          'SEVERITY',
                          'BOX AREA',
                          'BOUNDING BOX (PX)',
                        ].map((heading) => (
                          <th
                            key={heading}
                            className="whitespace-nowrap px-4 py-3 font-mono text-[8px] font-semibold tracking-wider text-[#718779]"
                          >
                            {heading}
                          </th>
                        ))}
                      </tr>
                    </thead>

                    <tbody>
                      {res.detections.map((d, i) => (
                        <tr
                          key={i}
                          onMouseEnter={() => setHover(i)}
                          onMouseLeave={() => setHover(null)}
                          className={`border-b border-[#202d24] last:border-0 transition-colors ${
                            hover === i
                              ? 'bg-[#39ff14]/[0.06]'
                              : 'hover:bg-white/[0.02]'
                          }`}
                        >
                          <td className="px-4 py-3 font-mono text-[9px] text-[#728779]">
                            {String(i + 1).padStart(2, '0')}
                          </td>

                          <td className="whitespace-nowrap px-3 py-3">
                            <ClassBadge code={d.class_code} />
                          </td>

                          <td className="whitespace-nowrap px-3 py-3 font-mono text-[10px] text-[#c7d8cb] tabular-nums">
                            {pct(d.confidence)}
                          </td>

                          <td className="whitespace-nowrap px-3 py-3">
                            <SeverityBadge
                              level={d.severity}
                              score={d.severity_score}
                            />
                          </td>

                          <td className="whitespace-nowrap px-3 py-3 font-mono text-[10px] text-[#c7d8cb] tabular-nums">
                            {pct(Number(d.severity_detail.area_ratio), 2)}
                          </td>

                          <td className="whitespace-nowrap px-4 py-3 font-mono text-[9px] text-[#819487]">
                            {d.bbox.map((v) => v.toFixed(0)).join(', ')}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Geolocation */}
              <div className="flex flex-col gap-4 border-t border-[#293a2e] bg-[#0b130e] px-4 py-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="mb-2 font-mono text-[8px] uppercase tracking-wider text-[#718779]">
                      Geospatial information
                    </p>

                    <div className="flex flex-wrap items-center gap-2">
                      <MapPin size={13} className="text-[#00e5ff]" />

                      {res.location ? (
                        <>
                          <SourceBadge source={res.location.source} />
                          <span className="font-mono text-[9px] text-[#c1d5c6]">
                            {res.location.lat.toFixed(6)},{' '}
                            {res.location.lon.toFixed(6)}
                          </span>
                        </>
                      ) : (
                        <span className="font-mono text-[9px] text-[#718779]">
                          NO LOCATION ATTACHED
                        </span>
                      )}

                      {res.exif_gps && res.location?.source !== 'exif' && (
                        <span className="text-[9px] text-[#819487]">
                          EXIF GPS present
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {res.saved && !res.location && loc.lat !== null && (
                      <button
                        type="button"
                        onClick={attachLocation}
                        className="inline-flex items-center gap-2 border border-[#00e5ff]/35 bg-[#00e5ff]/[0.05] px-3 py-2 font-mono text-[8px] uppercase tracking-wider text-[#00e5ff] transition hover:bg-[#00e5ff]/[0.1]"
                      >
                        <MapPinned size={13} />
                        Attach location
                      </button>
                    )}

                    {res.saved &&
                      res.location &&
                      res.detections.length > 0 && (
                        <Link
                          to={`/map?focus=${res.inference_id}`}
                          className="inline-flex items-center gap-2 border border-[#39ff14]/35 bg-[#39ff14]/[0.05] px-3 py-2 font-mono text-[8px] uppercase tracking-wider text-[#39ff14] transition hover:bg-[#39ff14]/[0.1]"
                        >
                          <MapPinned size={13} />
                          View on map
                          <ArrowUpRight size={11} />
                        </Link>
                      )}
                  </div>
                </div>

                {locSaved && (
                  <p className="flex items-center gap-2 font-mono text-[9px] text-[#39ff14]">
                    <CheckCircle2 size={12} />
                    LOCATION ATTACHED TO ALL DETECTIONS OF THIS IMAGE
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Notes */}
          {res && res.location && res.detections.length > 0 && (
            <InfoPanel icon={MapPinned}>
              {GPS_NOTE}
            </InfoPanel>
          )}

          {res && res.detections.length > 0 && (
            <InfoPanel icon={Info}>
              Severity is a transparent heuristic based on damage class,
              relative bounding-box area, confidence and repeat reports. It
              prioritises review and is not an engineering-certified road
              condition rating.
            </InfoPanel>
          )}

          {/* Initial state */}
          {!res && !preview && (
            <div className="border border-[#25372b] bg-[#090f0c] p-4">
              <div className="flex items-center gap-3">
                <ShieldCheck size={17} className="text-[#39ff14]" />
                <div>
                  <p className="font-mono text-[9px] uppercase tracking-wider text-[#a6b8aa]">
                    Inference workflow
                  </p>
                  <p className="mt-1 text-[9px] text-[#687d6e]">
                    Upload → Configure → Locate → Execute → Inspect
                  </p>
                </div>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Footer */}
      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[#25372b] pt-4">
        <div className="flex items-center gap-2 font-mono text-[8px] uppercase tracking-wider text-[#718779]">
          <Terminal size={12} className="text-[#39ff14]" />
          ROADVISION // IMAGE INFERENCE
        </div>

        <span className="font-mono text-[8px] uppercase tracking-wider text-[#52665a]">
          YOLO · OPENCV · DEEP LEARNING
        </span>
      </footer>
    </main>
  )
}

function PanelHeading({
  index,
  title,
  subtitle,
  icon: Icon,
}: {
  index: string
  title: string
  subtitle: string
  icon: typeof Upload
}) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-[#293a2e] px-4 py-3.5">
      <div className="flex items-center gap-3">
        <div className="flex h-8 w-8 items-center justify-center border border-[#334b39] bg-[#101a13]">
          <Icon size={15} className="text-[#39ff14]" />
        </div>

        <div>
          <h2 className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#dce9df]">
            {title}
          </h2>
          <p className="mt-1 font-mono text-[7px] tracking-wider text-[#718779]">
            {subtitle}
          </p>
        </div>
      </div>

      <span className="font-mono text-[9px] text-[#52695a]">
        {index}
      </span>
    </div>
  )
}

function InfoPanel({
  children,
  icon: Icon,
}: {
  children: React.ReactNode
  icon: typeof Info
}) {
  return (
    <div className="flex items-start gap-3 border border-[#344532] bg-[#10170e] px-4 py-3">
      <Icon size={14} className="mt-0.5 shrink-0 text-[#ffb020]" />
      <p className="text-[9px] leading-5 text-[#9eaa8d]">
        {children}
      </p>
    </div>
  )
}

/** The annotated JPEG produced with the result (base64 when not saved, stored file otherwise). */
function annotatedSrc(r: ImageInferenceResponse): string | null {
  if (r.annotated_base64) {
    return `data:image/jpeg;base64,${r.annotated_base64}`
  }

  return asset(r.annotated_url) ?? null
}
