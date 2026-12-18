
import { useState } from 'react'
import { CheckCircle2, Cpu, Database, HardDrive, ShieldCheck, Zap } from 'lucide-react'

import { apiSend, useApi } from '../lib/api'
import {
  CLASS_CODES,
  CLASS_COLORS,
  CLASS_NAMES,
  intFmt,
  pct,
  deviceLabel,
} from '../lib/format'
import type { EvalMetrics, ExperimentDetail } from '../lib/types'
import {
  Button,
  EmptyState,
  ErrorState,
  Notice,
  PageHeader,
  Spinner,
} from '../components/ui'

function Panel({
  index,
  title,
  subtitle,
  children,
  className = '',
}: {
  index: string
  title: string
  subtitle?: string
  children: React.ReactNode
  className?: string
}) {
  return (
    <section className={`cyber-panel min-w-0 overflow-hidden rounded-xl ${className}`}>
      <div className="border-b border-[#1b2a2e] px-5 py-4">
        <div className="mb-1 flex items-center gap-2">
          <span className="font-mono text-[10px] tracking-widest text-[#39FF14]">{index}</span>
          <span className="font-mono text-[9px] tracking-[0.2em] text-[#53636a]">MODEL INTELLIGENCE</span>
        </div>
        <h3 className="text-sm font-semibold text-[#e1eeee]">{title}</h3>
        {subtitle && <p className="mt-1 text-[11px] text-[#71838a]">{subtitle}</p>}
      </div>
      <div className="p-5">{children}</div>
    </section>
  )
}

function Metric({
  label,
  value,
  color = '#39FF14',
  description,
}: {
  label: string
  value: string
  color?: string
  description?: string
}) {
  return (
    <div className="rounded-lg border border-[#1b2a2e] bg-[#080f12] p-3">
      <p className="font-mono text-[9px] tracking-widest text-[#71838a]">{label}</p>
      <p className="mt-2 font-mono text-xl font-bold tabular-nums" style={{ color }}>{value}</p>
      {description && <p className="mt-1 text-[10px] text-[#64767d]">{description}</p>}
    </div>
  )
}

export default function ModelPage() {
  const model = useApi<{ loaded: boolean; error: string | null; info: any; available: any[] }>('/model')
  const ds = useApi<any>('/dataset/stats')
  const rules = useApi<any>('/severity/rules')
  const hw = useApi<any>('/system/hardware')

  const runName: string | undefined = model.data?.info?.run_name
  const exp = useApi<ExperimentDetail>(runName ? `/training/experiments/${runName}` : null)

  const [switching, setSwitching] = useState<string | null>(null)
  const [err, setErr] = useState<string | null>(null)

  const select = async (w: string) => {
    setSwitching(w)
    setErr(null)
    try {
      await apiSend('/model/select', 'POST', { weights: w })
      await model.reload()
    } catch (e: any) {
      setErr(e.message)
    } finally {
      setSwitching(null)
    }
  }

  if (model.loading) return <Spinner />
  if (model.error) return <ErrorState message={model.error} onRetry={model.reload} />

  const info = model.data?.info
  const ri = exp.data?.run_info
  const test: EvalMetrics | null | undefined = exp.data?.evaluations?.test?.metrics

  return (
    <>
      <PageHeader
        title="Model"
        subtitle="Neural network configuration · Training provenance · Evaluation intelligence."
      />

      {err && <div className="mb-4"><ErrorState message={err} /></div>}

      {!model.data?.loaded ? (
        <div className="cyber-panel rounded-xl p-8">
          <EmptyState title="No trained model is loaded">
            {model.data?.error}
          </EmptyState>
        </div>
      ) : (
        <>
          <div className="mb-5 grid grid-cols-2 gap-3 xl:grid-cols-4">
            <Metric
              label="MODEL STATUS"
              value="ONLINE"
              color="#39FF14"
              description="Active inference checkpoint"
            />
            <Metric
              label="ARCHITECTURE"
              value={`YOLO26${info.scale ?? ''}`}
              color="#00E5FF"
              description="Ultralytics detector"
            />
            <Metric
              label="PARAMETERS"
              value={intFmt(info.parameters)}
              color="#FFB020"
              description="Model parameter count"
            />
            <Metric
              label="INFERENCE DEVICE"
              value={deviceLabel(info.device)}
              color="#c4a1ff"
              description="Current execution device"
            />
          </div>

          <div className="mb-4 flex items-center justify-between">
            <div>
              <p className="font-mono text-[10px] tracking-[0.2em] text-[#39FF14]">
                / SYSTEM / MODEL REGISTRY
              </p>
              <p className="mt-1 text-xs text-[#71838a]">
                Active detector configuration and training information
              </p>
            </div>
            <span className="flex items-center gap-2 rounded border border-[#245b32] bg-[#0b1b12] px-2.5 py-1.5 font-mono text-[9px] tracking-widest text-[#39FF14]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#39FF14] shadow-[0_0_7px_#39FF14]" />
              MODEL LOADED
            </span>
          </div>

          <div className="grid gap-4 xl:grid-cols-3">
            <Panel
              index="01"
              title="Active model configuration"
              subtitle="Currently serving inference requests"
              className="xl:col-span-2"
            >
              <div className="mb-5 flex flex-wrap items-center gap-3 rounded-lg border border-[#245b32] bg-[#0b1b12] p-4">
                <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-[#245b32] bg-[#102719]">
                  <Zap className="h-5 w-5 text-[#39FF14]" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[#e1eeee]">
                    {info.model_name ?? info.weights}
                  </p>
                  <p className="mt-1 truncate font-mono text-[10px] text-[#8da49a]">
                    {info.weights}
                  </p>
                </div>
                <span className="rounded border border-[#245b32] px-2 py-1 font-mono text-[9px] text-[#39FF14]">
                  ACTIVE
                </span>
              </div>

              <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
                <KV k="Model name" v={info.model_name ?? info.weights} />
                <KV k="Checkpoint" v={info.weights} mono />
                <KV k="Architecture file" v={ri?.architecture_yaml ?? info.architecture} mono />
                <KV k="Base framework" v={`Ultralytics ${info.ultralytics_version ?? ri?.ultralytics_version ?? ''} · YOLO26${info.scale ?? ''}`} />
                <KV
                  k="Training status"
                  v={
                    ri?.finished_utc ? (
                      <span className="inline-flex items-center gap-1 text-[#39FF14]">
                        <CheckCircle2 className="h-4 w-4" />
                        Completed
                      </span>
                    ) : 'Unknown'
                  }
                />
                <KV
                  k="Epochs trained"
                  v={ri?.results?.epochs_completed ? `${ri.results.epochs_completed} / ${ri.args?.epochs}` : '—'}
                />
                <KV k="Best epoch (val)" v={ri?.results?.best_epoch_val?.epoch ?? '—'} />
                <KV
                  k="Training time"
                  v={ri?.train_time_hours ? `${ri.train_time_hours.toFixed(2)} h on ${ri.hardware?.gpu_name ?? 'CPU'}` : '—'}
                />
                <KV k="Image size" v={`${info.imgsz} × ${info.imgsz}`} />
                <KV k="Parameters" v={intFmt(info.parameters)} />
                <KV k="Inference device" v={deviceLabel(info.device)} />
                <KV
                  k="Initialisation"
                  v={
                    ri?.initialisation?.pretrained_source
                      ? `Backbone from COCO ${ri.initialisation.pretrained_source}; neck/head trained from scratch`
                      : '—'
                  }
                />
              </dl>
            </Panel>

            <Panel
              index="02"
              title="Test-split performance"
              subtitle={test ? `${test.images} held-out images` : 'Evaluation metrics'}
            >
              {!test ? (
                <EmptyState title="Evaluation pending">
                  Run training/evaluate.py for this checkpoint.
                </EmptyState>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  <Metric label="mAP @ 50" value={pct(test.overall.mAP50)} />
                  <Metric label="mAP @ 50–95" value={pct(test.overall.mAP50_95)} color="#00E5FF" />
                  <Metric label="PRECISION" value={pct(test.overall.precision)} color="#39FF14" />
                  <Metric label="RECALL" value={pct(test.overall.recall)} color="#00E5FF" />
                  <Metric label="F1 SCORE" value={pct(test.overall.f1)} color="#FFB020" />
                  <Metric label="FPS · BATCH 1" value={test.speed_benchmark.fps_end_to_end.toFixed(1)} color="#c4a1ff" />
                </div>
              )}
            </Panel>

            {test && (
              <Panel
                index="03"
                title="Class-wise test metrics"
                subtitle="Per-class performance on the held-out evaluation split"
                className="xl:col-span-3"
              >
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[700px] text-xs">
                    <thead>
                      <tr className="border-b border-[#294047] font-mono text-[9px] tracking-widest text-[#71838a]">
                        {['CLASS', 'INSTANCES', 'PRECISION', 'RECALL', 'F1', 'mAP @ 50', 'mAP @ 50–95'].map((h) => (
                          <th key={h} className="px-4 py-3 text-right font-medium first:text-left">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {CLASS_CODES.map((c) => {
                        const m = test.per_class[c]
                        return m ? (
                          <tr key={c} className="border-b border-[#172428] transition-colors hover:bg-[#102024]">
                            <td className="px-4 py-3">
                              <span className="mr-2 inline-block h-2 w-2 rounded-sm" style={{ background: CLASS_COLORS[c] }} />
                              <span className="font-mono font-bold text-[#39FF14]">{c}</span>
                              <span className="ml-2 text-[#b6c6c7]">{CLASS_NAMES[c]}</span>
                            </td>
                            <td className="px-4 py-3 text-right font-mono tabular-nums text-[#dce9e9]">{m.instances ?? '—'}</td>
                            <td className="px-4 py-3 text-right font-mono tabular-nums">{pct(m.precision)}</td>
                            <td className="px-4 py-3 text-right font-mono tabular-nums">{pct(m.recall)}</td>
                            <td className="px-4 py-3 text-right font-mono tabular-nums">{pct(m.f1)}</td>
                            <td className="px-4 py-3 text-right font-mono tabular-nums text-[#39FF14]">{pct(m.mAP50)}</td>
                            <td className="px-4 py-3 text-right font-mono tabular-nums text-[#00E5FF]">{pct(m.mAP50_95)}</td>
                          </tr>
                        ) : null
                      })}
                    </tbody>
                  </table>
                </div>
              </Panel>
            )}

            <Panel
              index="04"
              title="Dataset intelligence"
              subtitle="RDD2022 · Road Damage Detection Dataset"
              className="xl:col-span-2"
            >
              {!ds.data?.available ? (
                <EmptyState title="Dataset statistics unavailable">
                  {ds.data?.message}
                </EmptyState>
              ) : (
                <div className="space-y-4">
                  <div className="rounded-lg border border-[#1b2a2e] bg-[#080f12] p-3 text-xs leading-relaxed text-[#9aabad]">
                    <Database className="mb-2 h-4 w-4 text-[#00E5FF]" />
                    RDD2022 (CRDDC'2022, CC BY 4.0) — countries:{' '}
                    <span className="text-[#dce9e9]">{ds.data.config.countries.join(', ')}</span>.
                    {' '}Official train split re-split{' '}
                    <span className="text-[#39FF14]">
                      {ds.data.config.split.map((v: number) => `${v * 100}%`).join(' / ')}
                    </span>
                    {' '}(seed {ds.data.config.seed}); the official test split has no public labels.
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[580px] text-xs">
                      <thead>
                        <tr className="border-b border-[#294047] font-mono text-[9px] tracking-widest text-[#71838a]">
                          <th className="py-3 text-left font-medium">SPLIT</th>
                          <th className="py-3 text-right font-medium">IMAGES</th>
                          <th className="py-3 text-right font-medium">BOXES</th>
                          {CLASS_CODES.map((c) => (
                            <th key={c} className="px-2 py-3 text-right font-medium">{c}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {(['train', 'val', 'test'] as const).map((split) => {
                          const st = ds.data.splits[split]
                          return (
                            <tr key={split} className="border-b border-[#172428]">
                              <td className="py-3 font-mono font-bold uppercase text-[#39FF14]">{split}</td>
                              <td className="py-3 text-right font-mono tabular-nums text-[#dce9e9]">{intFmt(st.images)}</td>
                              <td className="py-3 text-right font-mono tabular-nums text-[#dce9e9]">{intFmt(st.instances)}</td>
                              {CLASS_CODES.map((c) => (
                                <td key={c} className="px-2 py-3 text-right font-mono tabular-nums text-[#9aabad]">
                                  {intFmt(st.instances_per_class[c])}
                                </td>
                              ))}
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>

                  <div className="rounded-lg border border-[#1b2a2e] bg-[#080f12] p-3">
                    <p className="mb-2 font-mono text-[9px] tracking-widest text-[#71838a]">
                      DATA VALIDATION REPORT
                    </p>
                    <p className="text-xs leading-relaxed text-[#9aabad]">
                      Valid images:{' '}
                      <span className="font-mono text-[#39FF14]">
                        {intFmt(ds.data.validation.images_valid)} / {intFmt(ds.data.validation.images_total)}
                      </span>
                      {' '}· Issues: {ds.data.validation.issue_count}
                    </p>
                    <p className="mt-2 text-[10px] text-[#64767d]">
                      Non-target labels dropped:{' '}
                      {Object.entries(ds.data.validation.ignored_labels ?? {})
                        .map(([k, v]) => `${k} (${v})`)
                        .join(', ')}
                    </p>
                  </div>
                </div>
              )}
            </Panel>

            <Panel
              index="05"
              title="Detected classes"
              subtitle="Four supported road damage categories"
            >
              <div className="space-y-3">
                {CLASS_CODES.map((c, i) => (
                  <div key={c} className="flex items-center gap-3 rounded-lg border border-[#1b2a2e] bg-[#080f12] p-3">
                    <span className="w-5 font-mono text-[10px] text-[#53636a]">
                      {String(i).padStart(2, '0')}
                    </span>
                    <span className="h-3 w-3 rounded-sm" style={{ background: CLASS_COLORS[c], boxShadow: `0 0 8px ${CLASS_COLORS[c]}` }} />
                    <span className="font-mono text-xs font-bold text-[#39FF14]">{c}</span>
                    <span className="text-xs text-[#b6c6c7]">{CLASS_NAMES[c]}</span>
                  </div>
                ))}
              </div>
            </Panel>

            <Panel
              index="06"
              title="Severity estimation rules"
              subtitle="Heuristic severity calculation configuration"
              className="xl:col-span-2"
            >
              {rules.data && (
                <div className="space-y-4">
                  <Notice tone="warn">{rules.data.disclaimer}</Notice>

                  <div className="rounded-lg border border-[#294047] bg-[#080f12] p-4">
                    <p className="mb-2 font-mono text-[9px] tracking-widest text-[#00E5FF]">
                      SEVERITY FORMULA
                    </p>
                    <code className="block whitespace-pre-wrap break-words font-mono text-xs leading-relaxed text-[#dce9e9]">
                      {rules.data.formula}
                    </code>
                  </div>

                  <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                      <p className="mb-3 font-mono text-[9px] tracking-widest text-[#71838a]">
                        CLASS WEIGHTS
                      </p>
                      {Object.entries(rules.data.class_weight).map(([k, v]) => (
                        <div key={k} className="flex justify-between gap-3 border-b border-[#172428] py-2 text-xs">
                          <span className="text-[#a4b5b8]">
                            {k} {CLASS_NAMES[k as keyof typeof CLASS_NAMES]}
                          </span>
                          <span className="font-mono text-[#39FF14]">{String(v)}</span>
                        </div>
                      ))}
                    </div>

                    <div>
                      <p className="mb-3 font-mono text-[9px] tracking-widest text-[#71838a]">
                        SEVERITY LEVELS
                      </p>
                      {Object.entries(rules.data.levels).map(([k, v]) => (
                        <div key={k} className="flex justify-between gap-3 border-b border-[#172428] py-2 text-xs">
                          <span className="text-[#a4b5b8]">{k}</span>
                          <span className="font-mono text-[#FFB020]">Score {String(v)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </Panel>

            <Panel
              index="07"
              title="Available checkpoints"
              subtitle="Switch the active inference model"
            >
              <div className="space-y-3">
                {model.data.available.map((w) => (
                  <div key={w.file} className="rounded-lg border border-[#1b2a2e] bg-[#080f12] p-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="break-all font-mono text-xs text-[#dce9e9]">{w.file}</p>
                        <p className="mt-1 text-[10px] text-[#71838a]">
                          {w.size_mb} MB
                          {w.results?.best_epoch_val
                            ? ` · val mAP50 ${pct(w.results.best_epoch_val.mAP50)}`
                            : ''}
                        </p>
                      </div>
                      {info.weights === w.file ? (
                        <span className="shrink-0 rounded border border-[#245b32] px-2 py-1 font-mono text-[9px] text-[#39FF14]">
                          ACTIVE
                        </span>
                      ) : (
                        <Button
                          variant="secondary"
                          onClick={() => select(w.file)}
                          disabled={!!switching}
                        >
                          {switching === w.file ? 'Switching…' : 'Use model'}
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {hw.data && (
                <div className="mt-4 rounded-lg border border-[#1b2a2e] bg-[#080f12] p-3">
                  <div className="mb-3 flex items-center gap-2">
                    <HardDrive className="h-4 w-4 text-[#00E5FF]" />
                    <p className="font-mono text-[9px] tracking-widest text-[#71838a]">
                      COMPUTE HARDWARE
                    </p>
                  </div>
                  <p className="text-xs font-medium text-[#dce9e9]">
                    {hw.data.hardware.gpu_name ?? 'No CUDA GPU'}
                  </p>
                  <div className="mt-2 grid grid-cols-2 gap-2 text-[10px] text-[#71838a]">
                    <span>VRAM: <b className="text-[#a4b5b8]">{hw.data.hardware.vram_gb ?? '—'} GB</b></span>
                    <span>CPU: <b className="text-[#a4b5b8]">{hw.data.hardware.cpu_cores} threads</b></span>
                    <span>RAM: <b className="text-[#a4b5b8]">{hw.data.hardware.ram_gb} GB</b></span>
                    <span>PyTorch: <b className="text-[#a4b5b8]">{hw.data.hardware.torch_version}</b></span>
                  </div>
                </div>
              )}
            </Panel>
          </div>

          <div className="mt-4 flex items-center gap-2 rounded-lg border border-[#1b2a2e] bg-[#080f12] px-4 py-3">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#39FF14]" />
            <p className="text-[10px] text-[#71838a]">
              Model information and evaluation metrics are retrieved from the backend. Checkpoint changes are applied through the model selection API.
            </p>
            <Cpu className="ml-auto h-4 w-4 shrink-0 text-[#53636a]" />
          </div>
        </>
      )}
    </>
  )
}

function KV({ k, v, mono }: { k: string; v: React.ReactNode; mono?: boolean }) {
  return (
    <div className="flex justify-between gap-4 border-b border-[#172428] pb-2">
      <dt className="text-xs text-[#71838a]">{k}</dt>
      <dd className={`text-right text-xs font-medium text-[#dce9e9] ${mono ? 'break-all font-mono' : ''}`}>
        {v}
      </dd>
    </div>
  )
}
