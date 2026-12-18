
import { useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

import { useApi } from '../lib/api'
import {
  CLASS_CODES,
  CLASS_COLORS,
  CLASS_NAMES,
  SEVERITIES,
  SEVERITY_COLORS,
  intFmt,
  pct,
} from '../lib/format'
import type { Stats } from '../lib/types'
import {
  EmptyState,
  ErrorState,
  PageHeader,
  Spinner,
} from '../components/ui'

const axis = {
  stroke: '#53636a',
  tick: { fill: '#82949b', fontSize: 10 },
  tickLine: false,
}

const grid = (
  <CartesianGrid
    stroke="#1b2a2e"
    strokeDasharray="3 5"
    vertical={false}
  />
)

const tooltipStyle = {
  contentStyle: {
    background: '#0a1215',
    border: '1px solid #294047',
    borderRadius: 6,
    color: '#dce9e9',
    fontSize: 11,
    boxShadow: '0 8px 30px rgba(0,0,0,0.45)',
  },
  itemStyle: { color: '#dce9e9' },
  labelStyle: { color: '#39FF14', fontWeight: 700 },
  cursor: { fill: 'rgba(57,255,20,0.045)' },
}

function Panel({
  index,
  title,
  subtitle,
  children,
  className = '',
}: {
  index: string
  title: string
  subtitle: string
  children: React.ReactNode
  className?: string
}) {
  return (
    <section className={`cyber-panel min-w-0 overflow-hidden rounded-xl ${className}`}>
      <div className="flex items-start justify-between gap-3 border-b border-[#1b2a2e] px-5 py-4">
        <div className="min-w-0">
          <div className="mb-1 flex items-center gap-2">
            <span className="font-mono text-[10px] tracking-widest text-[#39FF14]">
              {index}
            </span>
            <span className="font-mono text-[9px] tracking-[0.2em] text-[#53636a]">
              ANALYTICS MODULE
            </span>
          </div>
          <h3 className="text-sm font-semibold tracking-wide text-[#e1eeee]">
            {title}
          </h3>
          <p className="mt-1 text-[11px] text-[#71838a]">{subtitle}</p>
        </div>
        <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#39FF14] shadow-[0_0_9px_#39FF14]" />
      </div>
      <div className="px-3 pb-3 pt-4 sm:px-5">
        {children}
      </div>
    </section>
  )
}

export default function Analytics() {
  const [days, setDays] = useState(30)

  const { data: s, error, reload } = useApi<Stats>('/stats', { days })

  if (error) return <ErrorState message={error} onRetry={reload} />
  if (!s) return <Spinner />

  const dist = CLASS_CODES.map((c) => ({
    code: c,
    name: `${c} ${CLASS_NAMES[c]}`,
    count: s.per_class[c].count,
    fill: CLASS_COLORS[c],
  }))

  const sevByClass = CLASS_CODES.map((c) => ({
    code: c,
    ...s.per_class[c].severity,
  }))

  const timeline = s.over_time.map((d) => ({
    ...d,
    label: d.date.slice(5),
  }))

  const none = s.total_detections === 0

  return (
    <>
      <PageHeader
        title="Analytics"
        subtitle="Detection intelligence · Database-derived performance metrics."
        actions={
          <div className="flex items-center gap-2">
            <span className="hidden font-mono text-[9px] tracking-widest text-[#71838a] sm:inline">
              TIME WINDOW
            </span>
            <select
              value={days}
              onChange={(e) => setDays(Number(e.target.value))}
              className="rounded-lg border border-[#294047] bg-[#0a1215] px-3 py-2 text-xs font-medium text-[#c8d8d8] outline-none transition focus:border-[#39FF14]"
            >
              <option value={7}>Last 7 days</option>
              <option value={30}>Last 30 days</option>
              <option value={90}>Last 90 days</option>
            </select>
          </div>
        }
      />

      <div className="mb-5 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <div className="cyber-panel rounded-lg p-4">
          <p className="font-mono text-[9px] tracking-[0.18em] text-[#71838a]">
            TOTAL DETECTIONS
          </p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#39FF14]">
            {intFmt(s.total_detections)}
          </p>
          <p className="mt-1 text-[10px] text-[#64767d]">
            Stored detection records
          </p>
        </div>

        <div className="cyber-panel rounded-lg p-4">
          <p className="font-mono text-[9px] tracking-[0.18em] text-[#71838a]">
            AVG CONFIDENCE
          </p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#00E5FF]">
            {pct(s.average_confidence)}
          </p>
          <p className="mt-1 text-[10px] text-[#64767d]">
            Model confidence average
          </p>
        </div>

        <div className="cyber-panel rounded-lg p-4">
          <p className="font-mono text-[9px] tracking-[0.18em] text-[#71838a]">
            DAMAGE CLASSES
          </p>
          <p className="mt-2 font-mono text-2xl font-bold text-[#e1eeee]">
            {CLASS_CODES.length.toString().padStart(2, '0')}
          </p>
          <p className="mt-1 text-[10px] text-[#64767d]">
            Recognised road damage types
          </p>
        </div>

        <div className="cyber-panel rounded-lg p-4">
          <p className="font-mono text-[9px] tracking-[0.18em] text-[#71838a]">
            ANALYSIS WINDOW
          </p>
          <p className="mt-2 font-mono text-2xl font-bold text-[#FFB020]">
            {days}D
          </p>
          <p className="mt-1 text-[10px] text-[#64767d]">
            Selected reporting period
          </p>
        </div>
      </div>

      {none ? (
        <div className="cyber-panel rounded-xl p-8">
          <EmptyState title="No detections stored yet">
            Analytics appear once images or videos have been analysed and saved.
          </EmptyState>
        </div>
      ) : (
        <>
          <div className="mb-4 flex items-center justify-between">
            <div>
              <p className="font-mono text-[10px] tracking-[0.2em] text-[#39FF14]">
                / SYSTEM / DATA INTELLIGENCE
              </p>
              <p className="mt-1 text-xs text-[#71838a]">
                Visual breakdown of stored road damage detections
              </p>
            </div>
            <span className="hidden rounded border border-[#294047] px-2 py-1 font-mono text-[9px] tracking-widest text-[#71838a] sm:block">
              LIVE DATABASE AGGREGATES
            </span>
          </div>

          <div className="grid gap-4 xl:grid-cols-2">
            <Panel
              index="01"
              title="Damage type distribution"
              subtitle={`${intFmt(s.total_detections)} total detections across all classes`}
            >
              <ResponsiveContainer width="100%" height={260}>
                <BarChart
                  data={dist}
                  margin={{ top: 20, right: 8, left: -15, bottom: 0 }}
                  barCategoryGap="28%"
                >
                  {grid}
                  <XAxis dataKey="code" {...axis} />
                  <YAxis allowDecimals={false} {...axis} axisLine={false} />
                  <Tooltip
                    {...tooltipStyle}
                    formatter={(v) => [v, 'Detections']}
                    labelFormatter={(c) =>
                      `${c} · ${CLASS_NAMES[c as keyof typeof CLASS_NAMES]}`
                    }
                  />
                  <Bar
                    dataKey="count"
                    radius={[4, 4, 0, 0]}
                    label={{
                      position: 'top',
                      fill: '#b7c9c9',
                      fontSize: 10,
                    }}
                    isAnimationActive={false}
                  >
                    {dist.map((d) => (
                      <Cell key={d.code} fill={d.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
              <ClassLegend />
            </Panel>

            <Panel
              index="02"
              title="Confidence distribution"
              subtitle={`Mean model confidence: ${pct(s.average_confidence)}`}
            >
              <ResponsiveContainer width="100%" height={260}>
                <BarChart
                  data={s.confidence_histogram}
                  margin={{ top: 20, right: 8, left: -15, bottom: 0 }}
                  barCategoryGap={2}
                >
                  {grid}
                  <XAxis dataKey="bin" {...axis} interval={0} fontSize={10} />
                  <YAxis allowDecimals={false} {...axis} axisLine={false} />
                  <Tooltip
                    {...tooltipStyle}
                    formatter={(v) => [v, 'Detections']}
                    labelFormatter={(b) => `Confidence ${b}`}
                  />
                  <Bar
                    dataKey="count"
                    fill="#00E5FF"
                    radius={[3, 3, 0, 0]}
                    isAnimationActive={false}
                  />
                </BarChart>
              </ResponsiveContainer>
              <div className="mt-2 flex items-center justify-center gap-2">
                <span className="h-2 w-2 rounded-sm bg-[#00E5FF]" />
                <span className="font-mono text-[9px] tracking-widest text-[#71838a]">
                  CONFIDENCE FREQUENCY
                </span>
              </div>
            </Panel>

            <Panel
              index="03"
              title="Severity by damage type"
              subtitle="Heuristic severity levels · Refer to Model page for formula"
            >
              <ResponsiveContainer width="100%" height={260}>
                <BarChart
                  data={sevByClass}
                  margin={{ top: 8, right: 8, left: -15, bottom: 0 }}
                  barCategoryGap="28%"
                >
                  {grid}
                  <XAxis dataKey="code" {...axis} />
                  <YAxis allowDecimals={false} {...axis} axisLine={false} />
                  <Tooltip {...tooltipStyle} />
                  <Legend
                    iconType="square"
                    wrapperStyle={{
                      fontSize: 10,
                      color: '#a4b5b8',
                      paddingTop: 8,
                    }}
                  />
                  {SEVERITIES.map((lv) => (
                    <Bar
                      key={lv}
                      dataKey={lv}
                      stackId="s"
                      fill={SEVERITY_COLORS[lv]}
                      stroke="#0a1215"
                      strokeWidth={2}
                      isAnimationActive={false}
                    />
                  ))}
                </BarChart>
              </ResponsiveContainer>
            </Panel>

            <Panel
              index="04"
              title="Detections over time"
              subtitle={`Daily detection activity · Last ${days} days`}
            >
              <ResponsiveContainer width="100%" height={260}>
                <LineChart
                  data={timeline}
                  margin={{ top: 8, right: 12, left: -15, bottom: 0 }}
                >
                  {grid}
                  <XAxis dataKey="label" {...axis} minTickGap={24} />
                  <YAxis allowDecimals={false} {...axis} axisLine={false} />
                  <Tooltip
                    contentStyle={tooltipStyle.contentStyle}
                    labelStyle={tooltipStyle.labelStyle}
                    cursor={{ stroke: '#39FF14', strokeWidth: 1 }}
                  />
                  <Legend
                    iconType="plainline"
                    wrapperStyle={{
                      fontSize: 10,
                      color: '#a4b5b8',
                      paddingTop: 8,
                    }}
                  />
                  {CLASS_CODES.map((c) => (
                    <Line
                      key={c}
                      type="monotone"
                      dataKey={c}
                      name={`${c} ${CLASS_NAMES[c]}`}
                      stroke={CLASS_COLORS[c]}
                      strokeWidth={2}
                      dot={false}
                      activeDot={{ r: 4 }}
                      isAnimationActive={false}
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </Panel>

            <Panel
              index="05"
              title="Class-wise statistics"
              subtitle="Detailed breakdown of detections, confidence and severity"
              className="xl:col-span-2"
            >
              <div className="overflow-x-auto">
                <table className="w-full min-w-[700px] text-xs">
                  <thead>
                    <tr className="border-b border-[#294047] font-mono text-[9px] tracking-widest text-[#71838a]">
                      <th className="px-4 py-3 text-left font-medium">DAMAGE CLASS</th>
                      <th className="px-3 py-3 text-right font-medium">DETECTIONS</th>
                      <th className="px-3 py-3 text-right font-medium">SHARE</th>
                      <th className="px-3 py-3 text-right font-medium">AVG CONF.</th>
                      {SEVERITIES.map((l) => (
                        <th key={l} className="px-3 py-3 text-right font-medium">
                          {l.toUpperCase()}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {CLASS_CODES.map((c) => {
                      const p = s.per_class[c]

                      return (
                        <tr
                          key={c}
                          className="border-b border-[#172428] transition-colors hover:bg-[#102024]"
                        >
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3">
                              <span
                                className="h-2.5 w-2.5 shrink-0 rounded-sm"
                                style={{
                                  background: CLASS_COLORS[c],
                                  boxShadow: `0 0 8px ${CLASS_COLORS[c]}`,
                                }}
                              />
                              <span className="font-mono font-bold text-[#39FF14]">
                                {c}
                              </span>
                              <span className="text-[#b6c6c7]">
                                {CLASS_NAMES[c]}
                              </span>
                            </div>
                          </td>
                          <td className="px-3 py-3 text-right font-mono tabular-nums text-[#e1eeee]">
                            {intFmt(p.count)}
                          </td>
                          <td className="px-3 py-3 text-right font-mono tabular-nums text-[#00E5FF]">
                            {pct(p.count / s.total_detections)}
                          </td>
                          <td className="px-3 py-3 text-right font-mono tabular-nums text-[#b6c6c7]">
                            {pct(p.avg_confidence)}
                          </td>
                          {SEVERITIES.map((l) => (
                            <td
                              key={l}
                              className="px-3 py-3 text-right font-mono tabular-nums"
                              style={{ color: SEVERITY_COLORS[l] }}
                            >
                              {p.severity[l]}
                            </td>
                          ))}
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-[#1b2a2e] pt-3">
                <span className="font-mono text-[9px] tracking-widest text-[#53636a]">
                  SOURCE: STORED DETECTION DATABASE
                </span>
                <span className="font-mono text-[9px] text-[#39FF14]">
                  {CLASS_CODES.length} CLASSES INDEXED
                </span>
              </div>
            </Panel>
          </div>
        </>
      )}
    </>
  )
}

function ClassLegend() {
  return (
    <div className="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-2">
      {CLASS_CODES.map((c) => (
        <span
          key={c}
          className="inline-flex items-center gap-1.5 text-[10px] text-[#91a4a7]"
        >
          <span
            className="h-2 w-2 rounded-sm"
            style={{ background: CLASS_COLORS[c] }}
          />
          <span className="font-mono text-[#39FF14]">{c}</span>
          {CLASS_NAMES[c]}
        </span>
      ))}
    </div>
  )
}
