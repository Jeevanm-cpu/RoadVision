
import { useEffect, useState } from 'react'
import {
  Bar, BarChart, CartesianGrid, Legend, Line, LineChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import { Activity, BrainCircuit, ChartNoAxesCombined, Clock3, Cpu, Database, FlaskConical, Gauge, Radio, Terminal } from 'lucide-react'
import { apiGet, useApi } from '../lib/api'
import { CLASS_CODES, CLASS_NAMES, intFmt, pct } from '../lib/format'
import type { ExperimentDetail, ExperimentSummary } from '../lib/types'
import { asset } from '../lib/staticMode'
import { Card, EmptyState, ErrorState, Notice, PageHeader, Spinner, cx } from '../components/ui'

const NEON = '#39FF14'
const CYAN = '#00E5FF'
const AMBER = '#FFB020'
const RED = '#FF334F'
const PURPLE = '#B58CFF'

const axis = {
  stroke: '#52636a',
  tick: { fill: '#82939a', fontSize: 11 },
  tickLine: false,
}

const grid = <CartesianGrid stroke="#1b2b30" vertical={false} strokeDasharray="3 5" />

const tip = {
  contentStyle: {
    background: '#0a1215',
    border: '1px solid #294047',
    borderRadius: 6,
    color: '#d8e4e7',
    fontSize: 12,
  },
  labelStyle: { color: '#91a5aa' },
}

const BASE = CYAN
const RDD = NEON

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className="mb-3 flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-[#71878d]">
      <span className="h-1 w-1 bg-[#39FF14]" />
      {children}
    </div>
  )
}

function MetricTile({ label, value, accent = NEON }: { label: string; value: string; accent?: string }) {
  return (
    <div className="min-w-0 border border-[#20343a] bg-[#080f12] px-3 py-3">
      <div className="font-mono text-[9px] uppercase tracking-[0.16em] text-[#71878d]">{label}</div>
      <div className="mt-1 truncate font-mono text-lg font-semibold tabular-nums" style={{ color: accent }}>
        {value}
      </div>
    </div>
  )
}

export default function Training() {
  const exps = useApi<ExperimentSummary[]>('/training/experiments')
  const cmp = useApi<any>('/training/comparison')
  const [sel, setSel] = useState<string | null>(null)

  const real = (exps.data ?? []).filter((e) => !e.name.startsWith('smoke'))

  useEffect(() => {
    if (!sel && real.length) {
      setSel(real.find((e) => e.experiment === 'rdd')?.name ?? real[0].name)
    }
  }, [real.length]) // eslint-disable-line

  const detail = useApi<ExperimentDetail>(
    sel ? `/training/experiments/${sel}` : null,
    undefined,
    [sel],
  )

  return (
    <>
      <PageHeader
        title="Training & Experiments"
        subtitle="MODEL LAB // Actual training and evaluation results recorded in experiments/."
      />

      <div className="space-y-6">
        <LiveProgress />
        <Architecture />
        <Comparison cmp={cmp.data} loading={cmp.loading} />

        <Card title="Experiment runs" bodyClass="p-0">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#20343a] bg-[#080f12] px-4 py-3">
            <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-[#8ba0a6]">
              <Database size={13} className="text-[#39FF14]" />
              Experiment registry
            </div>
            <span className="font-mono text-[10px] text-[#61777d]">
              {real.length} RUN{real.length === 1 ? '' : 'S'} FOUND
            </span>
          </div>

          {exps.loading ? (
            <div className="p-5"><Spinner /></div>
          ) : exps.error ? (
            <div className="p-5"><ErrorState message={exps.error} /></div>
          ) : !real.length ? (
            <div className="p-5">
              <EmptyState title="No training runs yet">
                Start training with scripts\run_experiments.ps1.
              </EmptyState>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-sm">
                <thead className="bg-[#0d171b] text-left font-mono text-[9px] uppercase tracking-wider text-[#71878d]">
                  <tr>
                    {['Run', 'Status', 'Epochs', 'Time', 'Best val mAP@50', 'Best val mAP@50-95', 'Test mAP@50', 'Test F1'].map((h) => (
                      <th key={h} className="px-4 py-3 font-medium first:pl-5">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1a2a30]">
                  {real.map((e) => (
                    <tr
                      key={e.name}
                      onClick={() => setSel(e.name)}
                      className={cx(
                        'cursor-pointer transition-colors hover:bg-[#102027]',
                        sel === e.name && 'bg-[#10251b] shadow-[inset_2px_0_0_#39FF14]',
                      )}
                    >
                      <td className="py-3 pl-5 pr-4">
                        <div className="font-mono text-xs font-semibold text-[#dce8e9]">{e.name}</div>
                        <div className="mt-0.5 text-xs text-[#71878d]">{e.title}</div>
                      </td>
                      <td className="px-4 py-3"><Status s={e.status} /></td>
                      <td className="px-4 py-3 font-mono tabular-nums text-[#c2d0d3]">
                        {e.epochs_completed}{e.epochs_requested ? ` / ${e.epochs_requested}` : ''}
                      </td>
                      <td className="px-4 py-3 font-mono tabular-nums text-[#a6b8bc]">
                        {e.train_time_hours ? `${e.train_time_hours.toFixed(2)} h` : '—'}
                      </td>
                      <td className="px-4 py-3 font-mono tabular-nums text-[#39FF14]">{pct(e.best_val?.mAP50)}</td>
                      <td className="px-4 py-3 font-mono tabular-nums text-[#39FF14]">{pct(e.best_val?.mAP50_95)}</td>
                      <td className="px-4 py-3 font-mono tabular-nums text-[#00E5FF]">
                        {e.test_metrics ? pct(e.test_metrics.mAP50) : <span className="text-[#63777c]">pending</span>}
                      </td>
                      <td className="px-4 py-3 font-mono tabular-nums text-[#00E5FF]">
                        {e.test_metrics ? pct(e.test_metrics.f1) : <span className="text-[#63777c]">pending</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        {sel && (
          detail.loading && !detail.data ? (
            <Spinner />
          ) : detail.error ? (
            <ErrorState message={detail.error} />
          ) : detail.data ? (
            <RunDetail d={detail.data} />
          ) : null
        )}
      </div>
    </>
  )
}

function Status({ s }: { s: string }) {
  const styles: Record<string, string> = {
    completed: 'border-[#39FF14]/40 bg-[#39FF14]/10 text-[#8cff70]',
    running_or_interrupted: 'border-[#FFB020]/40 bg-[#FFB020]/10 text-[#FFCB70]',
    pending: 'border-[#52636a] bg-[#172328] text-[#9aabb0]',
    aborted: 'border-[#FF334F]/40 bg-[#FF334F]/10 text-[#ff8191]',
  }

  return (
    <span className={cx(
      'inline-flex items-center gap-1.5 whitespace-nowrap border px-2 py-1 font-mono text-[9px] uppercase tracking-wider',
      styles[s] ?? styles.pending,
    )}>
      <span className={cx(
        'h-1.5 w-1.5 rounded-full',
        s === 'completed' ? 'bg-[#39FF14]' :
          s === 'running_or_interrupted' ? 'animate-pulse bg-[#FFB020]' :
            s === 'aborted' ? 'bg-[#FF334F]' : 'bg-[#71878d]',
      )} />
      {s === 'running_or_interrupted' ? 'running / interrupted' : s}
    </span>
  )
}

function Architecture() {
  const items = [
    {
      number: '01',
      title: 'SimAM attention',
      tag: 'ATTENTION MODULE',
      color: NEON,
      description: 'Parameter-free 3-D attention appended after the backbone (C2PSA). Each neuron is weighted by sigmoid(1/E), where E is its energy vs. its channel; distinctive (damage) activations are emphasised. 0 extra parameters.',
    },
    {
      number: '02',
      title: 'Bilinear upsampling',
      tag: 'FEATURE FUSION',
      color: CYAN,
      description: 'Both neck upsamplers use corner-aligned bilinear interpolation instead of nearest-neighbour, to keep thin crack edges smooth when P5/P4 features are enlarged.',
    },
    {
      number: '03',
      title: 'GhostConv in the neck',
      tag: 'LIGHTWEIGHT CONVOLUTION',
      color: AMBER,
      description: 'The two 3×3 stride-2 downsampling convolutions of the PAN path are replaced by GhostConv (half the maps from a conv, half from cheap depth-wise ops), reducing parameters and FLOPs.',
    },
  ]

  return (
    <Card
      title="Baseline vs RDD-YOLO: what changed"
      subtitle="ARCHITECTURE NOTES // Both models: YOLO26n, same data, same hyper-parameters, same seed and same initialisation (COCO-pretrained backbone, neck + head from scratch)."
    >
      <div className="mb-4 flex items-center gap-2 border border-[#20343a] bg-[#080f12] px-3 py-2">
        <BrainCircuit size={15} className="text-[#39FF14]" />
        <span className="font-mono text-[10px] uppercase tracking-wider text-[#91a5aa]">RDD-YOLO modification stack</span>
        <span className="ml-auto font-mono text-[9px] text-[#39FF14]">3 MODULES</span>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        {items.map((item) => (
          <div key={item.number} className="relative overflow-hidden border border-[#20343a] bg-[#080f12] p-4">
            <div className="absolute right-3 top-2 font-mono text-3xl font-bold opacity-[0.08]" style={{ color: item.color }}>
              {item.number}
            </div>
            <div className="mb-3 flex items-center gap-2">
              <span className="h-2 w-2" style={{ background: item.color, boxShadow: `0 0 9px ${item.color}` }} />
              <span className="font-mono text-[9px] tracking-[0.16em]" style={{ color: item.color }}>{item.tag}</span>
            </div>
            <h3 className="text-sm font-semibold text-[#e1ebed]">{item.title}</h3>
            <p className="mt-2 text-xs leading-6 text-[#91a5aa]">{item.description}</p>
            <div className="mt-4 h-px" style={{ background: `linear-gradient(90deg, ${item.color}70, transparent)` }} />
          </div>
        ))}
      </div>

      <div className="mt-4 border-l-2 border-[#00E5FF] bg-[#0a151a] px-3 py-2.5 text-xs leading-5 text-[#8da1a6]">
        <span className="font-mono text-[#00E5FF]">SOURCE FILES // </span>
        Architectures: <code className="text-[#d5e3e5]">models/architectures/yolo26-baseline.yaml</code> and <code className="text-[#d5e3e5]">yolo26-rdd.yaml</code>. The original paper applied these changes to YOLOv8x on an RTX 4090; this project ports them to YOLO26n to fit a 4 GB RTX 3050, so absolute numbers are not comparable to the paper.
      </div>
    </Card>
  )
}

function Comparison({ cmp, loading }: { cmp: any; loading: boolean }) {
  if (loading) return <Spinner />

  if (!cmp?.available) {
    return (
      <Notice tone="warn">
        <b>Comparison pending.</b> {cmp?.message}
      </Notice>
    )
  }

  const rows = [
    ['precision', 'Precision'],
    ['recall', 'Recall'],
    ['f1', 'F1'],
    ['mAP50', 'mAP@50'],
    ['mAP50_95', 'mAP@50-95'],
  ] as const

  const chart = rows.map(([k, l]) => ({
    metric: l,
    Baseline: cmp.overall[k].baseline,
    'RDD-YOLO': cmp.overall[k].rdd,
  }))

  const e = cmp.efficiency

  return (
    <Card
      title={`Experiment A vs B — ${cmp.split} split`}
      subtitle="MODEL EVALUATION // Generated by training/compare.py from both evaluation runs."
    >
      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        <MetricTile label="Evaluation split" value={String(cmp.split).toUpperCase()} accent={CYAN} />
        <MetricTile label="Baseline epochs" value={String(cmp.epochs.baseline)} accent={CYAN} />
        <MetricTile label="RDD epochs" value={String(cmp.epochs.rdd)} />
        <MetricTile label="Comparison" value="A / B" accent={AMBER} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="min-w-0 overflow-x-auto">
          <SectionLabel>Overall performance metrics</SectionLabel>
          <table className="w-full min-w-[400px] text-xs">
            <thead className="border-b border-[#294047] text-left font-mono text-[9px] uppercase tracking-wider text-[#71878d]">
              <tr>
                <th className="py-2">Metric</th>
                <th>Baseline</th>
                <th>RDD-YOLO</th>
                <th>Δ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1a2a30]">
              {rows.map(([k, l]) => {
                const o = cmp.overall[k]
                const d = Math.round(o.delta * 10000) / 100
                return (
                  <tr key={k}>
                    <td className="py-2 text-[#c4d1d4]">{l}</td>
                    <td className="font-mono tabular-nums text-[#a4b6bb]">{pct(o.baseline)}</td>
                    <td className="font-mono tabular-nums text-[#39FF14]">{pct(o.rdd)}</td>
                    <td className={cx(
                      'font-mono tabular-nums font-semibold',
                      d > 0 ? 'text-[#39FF14]' : d < 0 ? 'text-[#FF6679]' : 'text-[#82939a]',
                    )}>
                      {d > 0 ? '+' : ''}{(d === 0 ? 0 : d).toFixed(2)} pp
                    </td>
                  </tr>
                )
              })}
              <tr>
                <td className="py-2 text-[#c4d1d4]">Parameters</td>
                <td className="font-mono tabular-nums text-[#a4b6bb]">{intFmt(e.parameters.baseline)}</td>
                <td className="font-mono tabular-nums text-[#39FF14]">{intFmt(e.parameters.rdd)}</td>
                <td className="font-mono tabular-nums text-[#a4b6bb]">{intFmt(e.parameters.rdd - e.parameters.baseline)}</td>
              </tr>
              <tr>
                <td className="py-2 text-[#c4d1d4]">GFLOPs</td>
                <td className="font-mono tabular-nums text-[#a4b6bb]">{e.gflops.baseline}</td>
                <td className="font-mono tabular-nums text-[#39FF14]">{e.gflops.rdd}</td>
                <td />
              </tr>
              <tr>
                <td className="py-2 text-[#c4d1d4]">Model size</td>
                <td className="font-mono tabular-nums text-[#a4b6bb]">{e.model_size_mb.baseline} MB</td>
                <td className="font-mono tabular-nums text-[#39FF14]">{e.model_size_mb.rdd} MB</td>
                <td />
              </tr>
              <tr>
                <td className="py-2 text-[#c4d1d4]">FPS (batch 1)</td>
                <td className="font-mono tabular-nums text-[#a4b6bb]">{e.fps_end_to_end.baseline}</td>
                <td className="font-mono tabular-nums text-[#39FF14]">{e.fps_end_to_end.rdd}</td>
                <td />
              </tr>
              <tr>
                <td className="py-2 text-[#c4d1d4]">Epochs trained</td>
                <td className="font-mono tabular-nums text-[#a4b6bb]">{cmp.epochs.baseline}</td>
                <td className="font-mono tabular-nums text-[#39FF14]">{cmp.epochs.rdd}</td>
                <td />
              </tr>
            </tbody>
          </table>
        </div>

        <div className="min-w-0 border border-[#20343a] bg-[#080f12] p-3">
          <SectionLabel>Metric comparison // Baseline vs RDD</SectionLabel>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={chart} margin={{ top: 8, right: 8, left: -12, bottom: 0 }} barGap={3}>
              {grid}
              <XAxis dataKey="metric" {...axis} />
              <YAxis {...axis} axisLine={false} tickFormatter={(v) => `${(v * 100).toFixed(0)}%`} />
              <Tooltip {...tip} formatter={(v) => pct(Number(v), 2)} cursor={{ fill: 'rgba(57,255,20,0.04)' }} />
              <Legend iconType="square" wrapperStyle={{ fontSize: 11, color: '#a4b6bb' }} />
              <Bar dataKey="Baseline" fill={BASE} radius={[2, 2, 0, 0]} isAnimationActive={false} />
              <Bar dataKey="RDD-YOLO" fill={RDD} radius={[2, 2, 0, 0]} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
          <div className="mt-2 flex flex-wrap gap-4 font-mono text-[9px] text-[#71878d]">
            <span><span className="mr-1 inline-block h-2 w-2 bg-[#00E5FF]" /> BASELINE</span>
            <span><span className="mr-1 inline-block h-2 w-2 bg-[#39FF14]" /> RDD-YOLO</span>
          </div>
        </div>
      </div>

      <div className="mt-6">
        <SectionLabel>Class-wise evaluation</SectionLabel>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[580px] text-xs">
            <thead className="border-b border-[#294047] text-left font-mono text-[9px] uppercase tracking-wider text-[#71878d]">
              <tr>
                <th className="py-2">Class</th>
                <th>Base mAP@50</th>
                <th>RDD mAP@50</th>
                <th>Base mAP@50-95</th>
                <th>RDD mAP@50-95</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1a2a30]">
              {CLASS_CODES.map((c) => (
                <tr key={c}>
                  <td className="py-2 text-[#c4d1d4]">{c} · {CLASS_NAMES[c]}</td>
                  <td className="font-mono tabular-nums text-[#a4b6bb]">{pct(cmp.per_class_mAP50[c].baseline)}</td>
                  <td className="font-mono tabular-nums text-[#39FF14]">{pct(cmp.per_class_mAP50[c].rdd)}</td>
                  <td className="font-mono tabular-nums text-[#a4b6bb]">{pct(cmp.per_class_mAP50_95[c].baseline)}</td>
                  <td className="font-mono tabular-nums text-[#39FF14]">{pct(cmp.per_class_mAP50_95[c].rdd)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {cmp.plots?.length > 0 && (
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {cmp.plots.map((p: any) => <Figure key={p.name} {...p} />)}
        </div>
      )}
    </Card>
  )
}

function RunDetail({ d }: { d: ExperimentDetail }) {
  const h = d.history.map((r) => ({ ...r, epoch: r.epoch }))
  const test = d.evaluations.test?.metrics

  const lines = (keys: [string, string, string][]) =>
    keys.map(([k, n, c]) => (
      <Line
        key={k}
        dataKey={k}
        name={n}
        stroke={c}
        strokeWidth={2}
        dot={false}
        activeDot={{ r: 3, fill: c, stroke: '#081013' }}
        isAnimationActive={false}
      />
    ))

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#20343a] pb-3">
        <div>
          <SectionLabel>Selected experiment // detailed telemetry</SectionLabel>
          <h2 className="font-mono text-lg font-semibold text-[#dce8e9]">{d.name}</h2>
        </div>
        <span className="border border-[#39FF14]/30 bg-[#39FF14]/5 px-3 py-1 font-mono text-[9px] tracking-wider text-[#8cff70]">
          RUN DETAILS LOADED
        </span>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title={`${d.name}: loss curves`} subtitle="TRAINING TELEMETRY // Box + classification loss">
          {!h.length ? (
            <EmptyState title="No epochs logged yet" />
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={h} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                {grid}
                <XAxis dataKey="epoch" {...axis} />
                <YAxis {...axis} axisLine={false} />
                <Tooltip {...tip} formatter={(v) => Number(v).toFixed(4)} />
                <Legend wrapperStyle={{ fontSize: 10, color: '#a4b6bb' }} iconType="plainline" />
                {lines([
                  ['train/box_loss', 'train box', CYAN],
                  ['val/box_loss', 'val box', NEON],
                  ['train/cls_loss', 'train cls', AMBER],
                  ['val/cls_loss', 'val cls', PURPLE],
                ])}
              </LineChart>
            </ResponsiveContainer>
          )}
        </Card>

        <Card title={`${d.name}: validation metrics per epoch`} subtitle="MODEL QUALITY // Validation split">
          {!h.length ? (
            <EmptyState title="No epochs logged yet" />
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={h} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                {grid}
                <XAxis dataKey="epoch" {...axis} />
                <YAxis {...axis} axisLine={false} tickFormatter={(v) => `${(v * 100).toFixed(0)}%`} />
                <Tooltip {...tip} formatter={(v) => pct(Number(v), 2)} />
                <Legend wrapperStyle={{ fontSize: 10, color: '#a4b6bb' }} iconType="plainline" />
                {lines([
                  ['metrics/mAP50(B)', 'mAP@50', CYAN],
                  ['metrics/mAP50-95(B)', 'mAP@50-95', NEON],
                  ['metrics/precision(B)', 'precision', AMBER],
                  ['metrics/recall(B)', 'recall', PURPLE],
                ])}
              </LineChart>
            </ResponsiveContainer>
          )}
        </Card>
      </div>

      {test && (
        <Card
          title={`${d.name}: test-split evaluation`}
          subtitle={`${test.images} images · evaluated ${new Date(test.evaluated_utc).toLocaleString()} on ${test.gpu}`}
        >
          <div className="mb-4 flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-[#71878d]">
            <Gauge size={13} className="text-[#39FF14]" />
            Final held-out test results
          </div>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
            {([
              ['Precision', test.overall.precision],
              ['Recall', test.overall.recall],
              ['F1', test.overall.f1],
              ['mAP@50', test.overall.mAP50],
              ['mAP@50-95', test.overall.mAP50_95],
            ] as const).map(([k, v]) => (
              <MetricTile key={k} label={k} value={pct(v)} />
            ))}
            <MetricTile
              label="FPS / params"
              value={`${test.speed_benchmark.fps_end_to_end.toFixed(0)} · ${(test.parameters / 1e6).toFixed(2)}M`}
              accent={CYAN}
            />
          </div>
        </Card>
      )}

      <Card
        title={`${d.name}: plots`}
        subtitle="TRAINING ARTIFACTS // Confusion matrix, PR / F1 curves, batches and test evaluation outputs."
      >
        {![...d.plots, ...(d.evaluations.test?.plots ?? [])].length ? (
          <EmptyState title="No plots yet" />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {(d.evaluations.test?.plots ?? []).map((p) => (
              <Figure key={'t' + p.name} {...p} name={`test · ${p.name}`} />
            ))}
            {d.plots.map((p) => (
              <Figure key={p.name} {...p} name={`train/val · ${p.name}`} />
            ))}
          </div>
        )}
      </Card>
    </div>
  )
}

function Figure({ name, url }: { name: string; url: string }) {
  return (
    <a
      href={asset(url)}
      target="_blank"
      rel="noreferrer"
      className="group block overflow-hidden border border-[#20343a] bg-[#080f12] transition-colors hover:border-[#39FF14]/50"
    >
      <div className="flex items-center justify-between border-b border-[#20343a] px-3 py-2">
        <span className="font-mono text-[9px] uppercase tracking-wider text-[#8ba0a6]">Training artifact</span>
        <span className="font-mono text-[9px] text-[#39FF14]">OPEN ↗</span>
      </div>
      <div className="bg-[#05090b]">
        <img
          src={asset(url)}
          alt={name}
          loading="lazy"
          className="aspect-[4/3] w-full object-contain transition group-hover:opacity-90"
        />
      </div>
      <div className="border-t border-[#20343a] px-3 py-2 text-xs text-[#b7c7ca]">{name}</div>
    </a>
  )
}

interface LiveRun {
  run: string
  phase: string
  epoch?: number
  epochs?: number
  batch?: number
  batches?: number
  iter_per_s?: number
  run_eta_s?: number | null
  progress?: number
  log_age_s: number
  last_val_mAP50?: number | null
  epochs_logged?: number
}

const hm = (s?: number | null) =>
  s == null ? '—' : `${Math.floor(s / 3600)} h ${String(Math.round((s % 3600) / 60)).padStart(2, '0')} min`

/** Runs currently training, parsed from the real console logs in experiments/logs (polled every 15 s). */
function LiveProgress() {
  const [runs, setRuns] = useState<LiveRun[]>([])

  useEffect(() => {
    let active = true

    const poll = () => {
      apiGet<{ runs: LiveRun[] }>('/training/live')
        .then((r) => {
          if (active) setRuns(r.runs)
        })
        .catch(() => {
          if (active) setRuns([])
        })
    }

    poll()
    const t = setInterval(poll, 15000)

    return () => {
      active = false
      clearInterval(t)
    }
  }, [])

  if (!runs.length) return null

  return (
    <Card
      title="Training now"
      subtitle="LIVE TELEMETRY // Parsed from experiments/logs/<run>_train.log. Remaining time is estimated from current speed."
    >
      <div className="mb-4 flex items-center gap-2 border border-[#39FF14]/20 bg-[#39FF14]/5 px-3 py-2">
        <Radio size={14} className="animate-pulse text-[#39FF14]" />
        <span className="font-mono text-[10px] uppercase tracking-wider text-[#9de98c]">Live training process detected</span>
        <span className="ml-auto font-mono text-[9px] text-[#71878d]">POLLING // 15 SEC</span>
      </div>

      <div className="space-y-5">
        {runs.map((r) => (
          <div key={r.run} className="border border-[#20343a] bg-[#080f12] p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div className="flex items-center gap-2">
                <Activity size={14} className="text-[#39FF14]" />
                <span className="font-mono text-sm font-semibold text-[#dce8e9]">{r.run}</span>
              </div>
              <span className="font-mono text-[10px] text-[#91a5aa]">
                {r.phase === 'training'
                  ? <>EPOCH {r.epoch}/{r.epochs} · BATCH {r.batch}/{r.batches} · {r.iter_per_s} IT/S</>
                  : r.phase}
              </span>
            </div>

            {r.phase === 'training' && (
              <div className="mt-3 flex flex-wrap gap-4 font-mono text-[10px] text-[#82979c]">
                <span><Clock3 size={11} className="mr-1 inline text-[#FFB020]" />ETA {hm(r.run_eta_s)}</span>
                <span><Cpu size={11} className="mr-1 inline text-[#00E5FF]" />{r.iter_per_s ?? '—'} ITER/S</span>
                <span><Terminal size={11} className="mr-1 inline text-[#39FF14]" />{r.epochs_logged ?? 0} EPOCHS LOGGED</span>
              </div>
            )}

            <div className="mt-3 h-2 overflow-hidden bg-[#1a2a30]">
              <div
                className="h-full bg-[#39FF14] shadow-[0_0_12px_#39FF1480] transition-all"
                style={{ width: `${Math.max(0, Math.min(100, 100 * (r.progress ?? 0)))}%` }}
              />
            </div>
            <div className="mt-1 flex justify-between font-mono text-[9px] text-[#71878d]">
              <span>RUN PROGRESS</span>
              <span>{(100 * (r.progress ?? 0)).toFixed(1)}%</span>
            </div>

            {r.last_val_mAP50 != null && (
              <div className="mt-3 flex items-center gap-2 border-t border-[#20343a] pt-3 text-xs">
                <ChartNoAxesCombined size={13} className="text-[#00E5FF]" />
                <span className="text-[#82979c]">Validation mAP@50 after epoch {r.epochs_logged}:</span>
                <span className="font-mono font-semibold text-[#39FF14]">{pct(r.last_val_mAP50)}</span>
              </div>
            )}
          </div>
        ))}
      </div>
    </Card>
  )
}
