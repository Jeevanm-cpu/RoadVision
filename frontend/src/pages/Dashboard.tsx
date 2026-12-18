
import { motion } from 'motion/react'
import { Link } from 'react-router-dom'
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  Camera,
  CheckCircle2,
  CircleDot,
  Cpu,
  Database,
  Gauge,
  MapPin,
  ScanLine,
  ShieldCheck,
  TriangleAlert,
  Terminal,
  Crosshair,
  Radar,
  Radio,
} from 'lucide-react'

import { useApi } from '../lib/api'
import {
  CLASS_CODES,
  CLASS_COLORS,
  CLASS_NAMES,
  dateTime,
  deviceLabel,
  intFmt,
  pct,
} from '../lib/format'

import type {
  ExperimentSummary,
  Stats,
  StoredDetection,
} from '../lib/types'

import {
  ClassBadge,
  EmptyState,
  ErrorState,
  SeverityBadge,
  SourceBadge,
  Spinner,
} from '../components/ui'

const transition = {
  duration: 0.45,
  ease: [0.22, 1, 0.36, 1] as const,
}

export default function Dashboard() {
  const stats = useApi<Stats>('/stats')
  const recent = useApi<{ items: StoredDetection[] }>('/detections', {
    limit: 8,
  })
  const model = useApi<{ loaded: boolean; info: any }>('/model')
  const exps = useApi<ExperimentSummary[]>('/training/experiments')

  const s = stats.data
  const modelInfo = model.data?.info

  const best = exps.data?.find(
    (experiment) => experiment.name === modelInfo?.run_name,
  )

  if (stats.error) {
    return (
      <ErrorState
        message={`Cannot reach the API: ${stats.error}`}
        onRetry={stats.reload}
      />
    )
  }

  if (!s) return <Spinner />

  const detections = recent.data?.items ?? []

  const maxClassCount = Math.max(
    1,
    ...CLASS_CODES.map((code) => s.per_class[code].count),
  )

  const metrics = [
    {
      label: 'Total detections',
      value: intFmt(s.total_detections),
      detail: `${intFmt(s.total_inferences)} analysed files`,
      icon: ScanLine,
      accent: '#39ff14',
      code: 'DET_001',
    },
    {
      label: 'Average confidence',
      value: pct(s.average_confidence),
      detail: 'Across recorded detections',
      icon: Gauge,
      accent: '#00e5ff',
      code: 'CONF_002',
    },
    {
      label: 'High severity',
      value: intFmt(s.severity.HIGH),
      detail: 'High-risk observations',
      icon: TriangleAlert,
      accent: '#ff334f',
      code: 'RISK_003',
    },
    {
      label: 'Geolocated',
      value: intFmt(s.geolocated_detections),
      detail: 'Location-linked detections',
      icon: MapPin,
      accent: '#ffb020',
      code: 'GPS_004',
    },
  ]

  return (
    <main className="min-w-0 space-y-7 pb-10 text-[#e5ece8]">

      {/* Command centre heading */}
      <motion.header
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={transition}
        className="relative overflow-hidden border border-[#25332b] bg-[#080d0b]"
      >
        <div className="pointer-events-none absolute inset-0 opacity-[0.13]"
          style={{
            backgroundImage:
              'linear-gradient(rgba(57,255,20,0.13) 1px, transparent 1px), linear-gradient(90deg, rgba(57,255,20,0.13) 1px, transparent 1px)',
            backgroundSize: '32px 32px',
          }}
        />

        <div className="pointer-events-none absolute -right-16 -top-28 h-80 w-80 rounded-full border border-[#39ff14]/10" />
        <div className="pointer-events-none absolute -right-4 -top-16 h-56 w-56 rounded-full border border-[#39ff14]/10" />
        <div className="pointer-events-none absolute right-16 top-10 h-28 w-28 rounded-full border border-[#00e5ff]/10" />

        <div className="relative flex flex-col justify-between gap-8 p-5 sm:p-7 lg:flex-row lg:items-end">
          <div className="min-w-0">
            <div className="mb-5 flex flex-wrap items-center gap-2 font-mono text-[9px] uppercase tracking-[0.2em] text-[#7b9482]">
              <span className="text-[#39ff14]">SYS://ROADVISION</span>
              <span className="text-[#35473b]">/</span>
              <span>COMMAND CENTRE</span>
              <span className="text-[#35473b]">/</span>
              <span className="text-[#00e5ff]">DASHBOARD</span>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center border border-[#39ff14]/40 bg-[#39ff14]/[0.07]">
                <Crosshair size={22} className="text-[#39ff14]" />
              </div>

              <div>
                <p className="font-mono text-[9px] uppercase tracking-[0.25em] text-[#708779]">
                  Autonomous road surveillance
                </p>
                <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#effff0] sm:text-3xl">
                  ROAD<span className="text-[#39ff14]">VISION</span>
                  <span className="ml-2 text-[#53635a]">/</span>
                  <span className="ml-2 text-[#b7c7bc]">OPS</span>
                </h1>
              </div>
            </div>

            <p className="mt-5 max-w-xl text-xs leading-6 text-[#82958a]">
              Road damage intelligence system. Monitor detection activity,
              inspect infrastructure observations and access model diagnostics.
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap gap-2">
            <Link
              to="/history"
              className="inline-flex items-center gap-2 border border-[#35443a] bg-[#101914] px-4 py-3 font-mono text-[10px] uppercase tracking-wider text-[#b5c7ba] transition hover:border-[#00e5ff]/60 hover:text-[#00e5ff]"
            >
              <Database size={14} />
              Records
              <ArrowUpRight size={12} />
            </Link>

            <Link
              to="/detect"
              className="inline-flex items-center gap-2 border border-[#39ff14]/60 bg-[#39ff14] px-4 py-3 font-mono text-[10px] font-bold uppercase tracking-wider text-[#071006] transition hover:bg-[#8bff75] hover:shadow-[0_0_22px_rgba(57,255,20,0.2)]"
            >
              <Camera size={14} />
              Initialize scan
              <ArrowRight size={13} />
            </Link>
          </div>
        </div>

        <div className="relative flex flex-wrap items-center justify-between gap-3 border-t border-[#26372b] bg-[#0b120e] px-5 py-3 font-mono text-[9px] uppercase tracking-wider">
          <div className="flex items-center gap-2 text-[#8ba091]">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#39ff14] shadow-[0_0_8px_#39ff14]" />
            <span>Database intelligence interface</span>
          </div>
          <span className="text-[#52665a]">
            ROAD DAMAGE DETECTION // DEEP LEARNING
          </span>
        </div>
      </motion.header>

      {/* System diagnostics */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ...transition, delay: 0.04 }}
        className="border border-[#25332b] bg-[#090f0c]"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#25332b] px-4 py-3">
          <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.17em] text-[#91a497]">
            <Terminal size={13} className="text-[#39ff14]" />
            System diagnostics
          </div>
          <span className="font-mono text-[9px] text-[#52665a]">
            MODULE // 00
          </span>
        </div>

        <div className="grid grid-cols-1 divide-y divide-[#25332b] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <Diagnostic
            label="Inference engine"
            value={
              model.loading
                ? 'CHECKING'
                : model.data?.loaded
                  ? 'OPERATIONAL'
                  : 'UNAVAILABLE'
            }
            detail={modelInfo?.weights ?? 'Checkpoint information unavailable'}
            active={!!model.data?.loaded}
            loading={model.loading}
            icon={Cpu}
          />

          <Diagnostic
            label="Compute device"
            value={
              modelInfo?.device
                ? deviceLabel(modelInfo.device).toUpperCase()
                : 'UNKNOWN'
            }
            detail="Model execution environment"
            icon={Activity}
          />

          <Diagnostic
            label="Database"
            value={stats.data ? 'CONNECTED' : 'UNAVAILABLE'}
            detail="Detection records accessible"
            active={!!stats.data}
            icon={Database}
          />
        </div>
      </motion.section>

      {/* Metrics */}
      <section>
        <SectionTitle
          index="01"
          title="Intelligence metrics"
          description="Live values retrieved from the detection database."
          tag="PERFORMANCE"
        />

        <motion.div
          initial="hidden"
          animate="visible"
          variants={{
            hidden: {},
            visible: { transition: { staggerChildren: 0.07 } },
          }}
          className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4"
        >
          {metrics.map((metric) => {
            const Icon = metric.icon

            return (
              <motion.div
                key={metric.code}
                variants={{
                  hidden: { opacity: 0, y: 12 },
                  visible: { opacity: 1, y: 0 },
                }}
                transition={transition}
                className="group relative overflow-hidden border border-[#25332b] bg-[#0a100d] p-5 transition duration-200 hover:border-[#526a59]"
              >
                <div
                  className="absolute left-0 top-0 h-[2px] w-0 transition-all duration-300 group-hover:w-full"
                  style={{ backgroundColor: metric.accent }}
                />

                <div className="flex items-center justify-between">
                  <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-[#84978a]">
                    {metric.label}
                  </span>
                  <div
                    className="flex h-8 w-8 items-center justify-center border"
                    style={{
                      color: metric.accent,
                      borderColor: `${metric.accent}35`,
                      backgroundColor: `${metric.accent}0d`,
                    }}
                  >
                    <Icon size={15} />
                  </div>
                </div>

                <p
                  className="mt-6 font-mono text-3xl font-bold tracking-tight tabular-nums"
                  style={{ color: metric.accent }}
                >
                  {metric.value}
                </p>

                <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#202d24] pt-3">
                  <span className="text-[10px] text-[#77877c]">
                    {metric.detail}
                  </span>
                  <span className="shrink-0 font-mono text-[8px] text-[#53665a]">
                    {metric.code}
                  </span>
                </div>
              </motion.div>
            )
          })}
        </motion.div>
      </section>

      {/* Detection activity */}
      <section>
        <SectionTitle
          index="02"
          title="Surveillance feed"
          description="Latest road damage observations stored by the inference system."
          tag="DETECTION LOG"
          action={
            <Link
              to="/history"
              className="inline-flex items-center gap-2 border border-[#34453a] px-3 py-2 font-mono text-[9px] uppercase tracking-wider text-[#9fb2a4] transition hover:border-[#39ff14]/60 hover:text-[#39ff14]"
            >
              Access archive
              <ArrowUpRight size={12} />
            </Link>
          }
        />

        <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1.7fr)_minmax(270px,0.75fr)]">

          {/* Observation feed */}
          <div className="min-w-0 overflow-hidden border border-[#25332b] bg-[#090f0c]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#25332b] px-4 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center border border-[#39ff14]/30 bg-[#39ff14]/[0.06]">
                  <Radar size={16} className="text-[#39ff14]" />
                </div>
                <div>
                  <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#dce9df]">
                    Detection records
                  </h3>
                  <p className="mt-1 text-[9px] text-[#64776a]">
                    Stored inference observations
                  </p>
                </div>
              </div>

              <span className="border border-[#2c4031] bg-[#101a13] px-2.5 py-1 font-mono text-[9px] text-[#8da494]">
                {recent.data ? `${detections.length} RECORDS` : 'FETCHING'}
              </span>
            </div>

            {recent.loading ? (
              <div className="p-8">
                <Spinner />
              </div>
            ) : detections.length === 0 ? (
              <div className="p-6">
                <EmptyState title="No detection records">
                  Start an image analysis to populate the surveillance feed.
                </EmptyState>
                <Link
                  to="/detect"
                  className="mt-4 inline-flex items-center gap-2 font-mono text-[10px] uppercase text-[#39ff14]"
                >
                  Initialize detection <ArrowRight size={13} />
                </Link>
              </div>
            ) : (
              <>
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full border-collapse text-left">
                    <thead>
                      <tr className="border-b border-[#29392e] bg-[#0e1711]">
                        {[
                          'Observation',
                          'Severity',
                          'Confidence',
                          'Source',
                          'Timestamp',
                        ].map((heading) => (
                          <th
                            key={heading}
                            className="whitespace-nowrap px-4 py-3 font-mono text-[8px] font-semibold uppercase tracking-[0.14em] text-[#708577]"
                          >
                            {heading}
                          </th>
                        ))}
                      </tr>
                    </thead>

                    <tbody>
                      {detections.map((d, i) => (
                        <motion.tr
                          key={d.id}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          transition={{ delay: i * 0.035 }}
                          className="border-b border-[#1d2a21] last:border-0 transition-colors hover:bg-[#39ff14]/[0.025]"
                        >
                          <td className="px-4 py-3.5">
                            <div className="flex min-w-[150px] items-center gap-3">
                              {d.crop_url ? (
                                <img
                                  src={d.crop_url}
                                  alt="Detected road damage"
                                  className="h-10 w-12 shrink-0 border border-[#35483a] object-cover"
                                />
                              ) : (
                                <div className="flex h-10 w-12 shrink-0 items-center justify-center border border-[#35483a] bg-[#111b14]">
                                  <ScanLine size={15} className="text-[#789080]" />
                                </div>
                              )}

                              <div>
                                <ClassBadge code={d.class_code} />
                                <p className="mt-1 font-mono text-[9px] text-[#607265]">
                                  ID // {d.id}
                                </p>
                              </div>
                            </div>
                          </td>

                          <td className="whitespace-nowrap px-3 py-3.5">
                            <SeverityBadge level={d.severity} />
                          </td>

                          <td className="whitespace-nowrap px-3 py-3.5">
                            <span className="font-mono text-[11px] text-[#c7d8cb] tabular-nums">
                              {pct(d.confidence)}
                            </span>
                          </td>

                          <td className="whitespace-nowrap px-3 py-3.5">
                            <SourceBadge source={d.location_source} />
                          </td>

                          <td className="whitespace-nowrap px-4 py-3.5 text-right font-mono text-[9px] text-[#819286]">
                            {dateTime(d.created_at)}
                          </td>
                        </motion.tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="divide-y divide-[#202d24] md:hidden">
                  {detections.map((d) => (
                    <div
                      key={d.id}
                      className="flex items-center gap-3 px-4 py-3"
                    >
                      {d.crop_url ? (
                        <img
                          src={d.crop_url}
                          alt="Detected road damage"
                          className="h-11 w-12 shrink-0 border border-[#35483a] object-cover"
                        />
                      ) : (
                        <div className="flex h-11 w-12 shrink-0 items-center justify-center border border-[#35483a] bg-[#111b14]">
                          <ScanLine size={15} className="text-[#789080]" />
                        </div>
                      )}

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <ClassBadge code={d.class_code} />
                          <SeverityBadge level={d.severity} />
                        </div>
                        <p className="mt-1 truncate font-mono text-[9px] text-[#819286]">
                          {dateTime(d.created_at)} · {pct(d.confidence)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}

            <div className="flex items-center justify-between gap-3 border-t border-[#25332b] bg-[#0b120e] px-4 py-3">
              <span className="font-mono text-[8px] uppercase tracking-wider text-[#586c5e]">
                RoadVision // Detection database
              </span>
              <span className="flex items-center gap-1.5 font-mono text-[8px] text-[#708577]">
                <span className="h-1 w-1 rounded-full bg-[#39ff14]" />
                STORED DATA
              </span>
            </div>
          </div>

          {/* Model diagnostics */}
          <div className="border border-[#25332b] bg-[#090f0c]">
            <div className="flex items-center justify-between border-b border-[#25332b] px-4 py-4">
              <div>
                <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#dce9df]">
                  Model diagnostics
                </h3>
                <p className="mt-1 text-[9px] text-[#64776a]">
                  Active inference configuration
                </p>
              </div>
              <Cpu size={17} className="text-[#00e5ff]" />
            </div>

            <div className="p-4">
              {model.loading ? (
                <Spinner />
              ) : !model.data?.loaded ? (
                <EmptyState title="Model unavailable">
                  No active checkpoint is loaded.
                </EmptyState>
              ) : (
                <>
                  <div className="border border-[#39ff14]/25 bg-[#39ff14]/[0.045] p-3">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 size={14} className="text-[#39ff14]" />
                      <span className="font-mono text-[9px] font-semibold uppercase tracking-wider text-[#80d878]">
                        Engine ready
                      </span>
                    </div>

                    <p className="mt-3 break-all font-mono text-[11px] text-[#c8d9cc]">
                      {modelInfo?.weights ?? 'Active checkpoint'}
                    </p>
                  </div>

                  <div className="mt-5 space-y-4">
                    <ModelDetail
                      label="Architecture"
                      value={modelInfo?.architecture ?? '—'}
                    />
                    <ModelDetail
                      label="Parameters"
                      value={intFmt(modelInfo?.parameters ?? 0)}
                    />
                    <ModelDetail
                      label="Execution device"
                      value={deviceLabel(modelInfo?.device)}
                    />
                    <ModelDetail
                      label="Model version"
                      value={
                        model.data?.info?.model_version ??
                        modelInfo?.name ??
                        '—'
                      }
                    />
                  </div>

                  {best?.test_metrics && (
                    <div className="mt-6 border-t border-[#25332b] pt-5">
                      <p className="mb-3 font-mono text-[9px] uppercase tracking-[0.15em] text-[#758b7a]">
                        Test performance
                      </p>

                      <div className="grid grid-cols-2 gap-2">
                        <div className="border border-[#263a2c] bg-[#0e1711] p-3">
                          <p className="font-mono text-[8px] text-[#718779]">
                            mAP@50
                          </p>
                          <p className="mt-2 font-mono text-xl font-bold text-[#39ff14] tabular-nums">
                            {pct(best.test_metrics.mAP50)}
                          </p>
                        </div>

                        <div className="border border-[#263a2c] bg-[#0e1711] p-3">
                          <p className="font-mono text-[8px] text-[#718779]">
                            mAP@50-95
                          </p>
                          <p className="mt-2 font-mono text-xl font-bold text-[#00e5ff] tabular-nums">
                            {pct(best.test_metrics.mAP50_95)}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </>
              )}

              <Link
                to="/model"
                className="mt-6 flex items-center justify-between border-t border-[#25332b] pt-4 font-mono text-[9px] uppercase tracking-wider text-[#00e5ff] transition hover:text-[#8af3ff]"
              >
                Inspect model
                <ArrowUpRight size={13} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Damage classification */}
      <section>
        <SectionTitle
          index="03"
          title="Damage intelligence"
          description="Distribution of recorded observations across the four damage classes."
          tag="CLASSIFICATION"
          action={
            <Link
              to="/analytics"
              className="inline-flex items-center gap-2 font-mono text-[9px] uppercase tracking-wider text-[#00e5ff] transition hover:text-[#8af3ff]"
            >
              Analytics
              <ArrowUpRight size={12} />
            </Link>
          }
        />

        <div className="border border-[#25332b] bg-[#090f0c]">
          <div className="flex items-center justify-between border-b border-[#25332b] px-4 py-3">
            <div className="flex items-center gap-2">
              <ScanLine size={14} className="text-[#39ff14]" />
              <span className="font-mono text-[9px] uppercase tracking-[0.15em] text-[#91a497]">
                Classification matrix
              </span>
            </div>
            <span className="font-mono text-[8px] text-[#53665a]">
              4 DAMAGE CLASSES
            </span>
          </div>

          <div className="grid grid-cols-1 divide-y divide-[#25332b] md:grid-cols-2 md:divide-x md:divide-y-0">
            {CLASS_CODES.map((code, i) => {
              const item = s.per_class[code]
              const color = CLASS_COLORS[code]
              const width = (item.count / maxClassCount) * 100

              return (
                <motion.div
                  key={code}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ ...transition, delay: i * 0.05 }}
                  className="p-5 transition-colors hover:bg-[#39ff14]/[0.018]"
                >
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div
                        className="flex h-9 w-9 items-center justify-center border font-mono text-[10px] font-bold"
                        style={{
                          color,
                          borderColor: `${color}50`,
                          backgroundColor: `${color}0d`,
                        }}
                      >
                        0{i + 1}
                      </div>

                      <div>
                        <p className="text-xs font-semibold text-[#dce9df]">
                          {CLASS_NAMES[code]}
                        </p>
                        <p className="mt-1 font-mono text-[9px] text-[#718779]">
                          {code} // CLASS 0{i + 1}
                        </p>
                      </div>
                    </div>

                    <div className="text-right">
                      <p
                        className="font-mono text-xl font-bold tabular-nums"
                        style={{ color }}
                      >
                        {intFmt(item.count)}
                      </p>
                      <p className="font-mono text-[8px] uppercase tracking-wider text-[#64776a]">
                        detections
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 h-[3px] overflow-hidden bg-[#202c23]">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${width}%` }}
                      transition={{ duration: 0.9, delay: 0.15 + i * 0.08 }}
                      className="h-full"
                      style={{
                        backgroundColor: color,
                        boxShadow: `0 0 9px ${color}70`,
                      }}
                    />
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2">
                    <span className="font-mono text-[8px] uppercase tracking-wider text-[#65786a]">
                      Average confidence
                    </span>
                    <span className="font-mono text-[9px] text-[#b1c2b5]">
                      {item.avg_confidence !== null
                        ? pct(item.avg_confidence)
                        : 'N/A'}
                    </span>
                  </div>
                </motion.div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[#25332b] pt-4">
        <div className="flex items-center gap-2 font-mono text-[9px] uppercase tracking-wider text-[#718779]">
          <Radio size={13} className="text-[#39ff14]" />
          <span>ROADVISION AI</span>
          <span className="text-[#35473b]">/</span>
          <span>COMMAND INTERFACE</span>
        </div>

        <span className="font-mono text-[8px] uppercase tracking-wider text-[#4e6254]">
          Computer vision // Deep learning // Road safety
        </span>
      </footer>
    </main>
  )
}

function SectionTitle({
  index,
  title,
  description,
  tag,
  action,
}: {
  index: string
  title: string
  description: string
  tag: string
  action?: React.ReactNode
}) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div>
        <div className="mb-2 flex items-center gap-2 font-mono text-[8px] uppercase tracking-[0.17em]">
          <span className="text-[#39ff14]">{index}</span>
          <span className="h-px w-5 bg-[#3c5142]" />
          <span className="text-[#718779]">{tag}</span>
        </div>

        <h2 className="text-base font-semibold tracking-tight text-[#e3eee5]">
          {title}
        </h2>

        <p className="mt-1 text-[10px] text-[#77897c]">
          {description}
        </p>
      </div>

      {action}
    </div>
  )
}

function Diagnostic({
  label,
  value,
  detail,
  active,
  loading,
  icon: Icon,
}: {
  label: string
  value: string
  detail: string
  active?: boolean
  loading?: boolean
  icon: typeof Cpu
}) {
  return (
    <div className="flex min-w-0 items-center gap-3 px-4 py-4">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center border border-[#2b4031] bg-[#101a13]">
        <Icon size={16} className="text-[#8ca394]" />
      </div>

      <div className="min-w-0 flex-1">
        <p className="font-mono text-[8px] uppercase tracking-wider text-[#718779]">
          {label}
        </p>

        <div className="mt-1 flex items-center gap-2">
          <span
            className={`h-1.5 w-1.5 shrink-0 rounded-full ${
              loading
                ? 'animate-pulse bg-[#ffb020]'
                : active === undefined
                  ? 'bg-[#00e5ff]'
                  : active
                    ? 'bg-[#39ff14] shadow-[0_0_7px_#39ff14]'
                    : 'bg-[#ff334f]'
            }`}
          />
          <p
            className={`truncate font-mono text-[10px] font-semibold ${
              active === false
                ? 'text-[#ff6477]'
                : 'text-[#c9ddce]'
            }`}
          >
            {value}
          </p>
        </div>

        <p className="mt-1 truncate text-[9px] text-[#5e7364]">
          {detail}
        </p>
      </div>
    </div>
  )
}

function ModelDetail({
  label,
  value,
}: {
  label: string
  value: React.ReactNode
}) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-[#1e2b22] pb-3 last:border-0 last:pb-0">
      <span className="font-mono text-[9px] uppercase tracking-wider text-[#718779]">
        {label}
      </span>
      <span className="max-w-[65%] break-words text-right font-mono text-[10px] text-[#c7d8cb]">
        {value}
      </span>
    </div>
  )
}
