
import { useState } from 'react'
import {
  RefreshCw,
  HardDrive,
  Database,
  Archive,
  ShieldCheck,
  Folder,
  AlertTriangle,
  Activity,
} from 'lucide-react'
import { useApi } from '../lib/api'
import { STATIC } from '../lib/staticMode'
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  Notice,
  PageHeader,
  Spinner,
  StatCard,
  cx,
} from '../components/ui'

interface Item {
  path: string
  size_gb: number
  kind: string
  removable: boolean
  reason: string
}

interface Report {
  generated_utc: string
  project: string
  drive: {
    total_gb: number
    used_gb: number
    free_gb: number
  }
  reserve_gb: number
  dataset_budget_gb: number
  dataset_raw_gb: number
  items: Item[]
  removable_total_gb: number
}

function StorageMetric({
  label,
  value,
  hint,
  icon: Icon,
}: {
  label: string
  value: string
  hint: string
  icon: typeof HardDrive
}) {
  return (
    <div className="cyber-panel relative overflow-hidden p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-slate-500">
            {label}
          </p>
          <p className="mt-2 font-mono text-2xl font-semibold text-white">
            {value}
          </p>
          <p className="mt-1 text-xs text-slate-500">{hint}</p>
        </div>
        <div className="rounded border border-[#39FF14]/20 bg-[#39FF14]/[0.06] p-2">
          <Icon className="h-4 w-4 text-[#39FF14]" />
        </div>
      </div>
      <div className="absolute bottom-0 left-0 h-px w-1/3 bg-[#39FF14]/50" />
    </div>
  )
}

export default function Storage() {
  const [refresh, setRefresh] = useState(0)

  const { data, error, loading } = useApi<Report>(
    STATIC ? null : '/storage/report',
    refresh ? { refresh: true } : undefined,
    [refresh],
  )

  if (STATIC) {
    return (
      <>
        <PageHeader
          title="Storage Intelligence"
          subtitle="PROJECT DRIVE // STORAGE MONITORING"
        />
        <EmptyState title="Local application required">
          Storage monitoring reads the project drive, which the browser demo
          cannot access.
        </EmptyState>
      </>
    )
  }

  const usagePercent = data
    ? Math.min(
        100,
        Math.max(
          0,
          (100 * data.drive.used_gb) / Math.max(data.drive.total_gb, 0.01),
        ),
      )
    : 0

  const freePercent = data
    ? Math.max(0, 100 - usagePercent)
    : 0

  const reservePercent = data
    ? Math.min(
        100,
        (100 * data.reserve_gb) / Math.max(data.drive.total_gb, 0.01),
      )
    : 0

  const sortedItems = data
    ? [...data.items].sort((a, b) => b.size_gb - a.size_gb)
    : []

  return (
    <>
      <PageHeader
        title="Storage Intelligence"
        subtitle="PROJECT DRIVE // DISK CAPACITY // DATASET INVENTORY"
        actions={
          <Button
            variant="secondary"
            onClick={() => setRefresh((x) => x + 1)}
            disabled={loading}
          >
            <RefreshCw
              className={cx('h-4 w-4', loading && 'animate-spin')}
            />
            Rescan
          </Button>
        }
      />

      {loading && !data ? (
        <Spinner label="Scanning project storage..." />
      ) : error ? (
        <ErrorState message={error} />
      ) : data ? (
        <div className="space-y-6">
          {/* Storage overview */}
          <section>
            <div className="mb-3 flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-[#39FF14] shadow-[0_0_8px_#39FF14]" />
              <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#39FF14]">
                Storage Overview
              </span>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <StorageMetric
                label="Available capacity"
                value={`${data.drive.free_gb} GB`}
                hint={`Of ${data.drive.total_gb} GB total`}
                icon={HardDrive}
              />
              <StorageMetric
                label="Download reserve"
                value={`${data.reserve_gb} GB`}
                hint="Protected free-space threshold"
                icon={ShieldCheck}
              />
              <StorageMetric
                label="Raw datasets"
                value={`${data.dataset_raw_gb} GB`}
                hint={`Budget: ${data.dataset_budget_gb} GB`}
                icon={Database}
              />
              <StorageMetric
                label="Regenerable data"
                value={`${data.removable_total_gb} GB`}
                hint="Caches and build outputs"
                icon={Archive}
              />
            </div>
          </section>

          {/* Capacity warning */}
          {data.drive.free_gb < data.reserve_gb + 5 && (
            <Notice tone="warn">
              <span className="font-semibold">LOW STORAGE HEADROOM:</span>{' '}
              Free space is close to the download reserve. New dataset
              downloads will be refused.
            </Notice>
          )}

          {/* Drive usage */}
          <Card
            title="Drive Capacity Monitor"
            subtitle="Live measurement of the project drive"
          >
            <div className="space-y-5">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-widest text-slate-500">
                    Used capacity
                  </p>
                  <p className="mt-1 font-mono text-3xl font-semibold text-white">
                    {data.drive.used_gb}
                    <span className="ml-1 text-sm text-slate-500">GB</span>
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-mono text-[10px] uppercase tracking-widest text-slate-500">
                    Available
                  </p>
                  <p className="mt-1 font-mono text-xl text-[#39FF14]">
                    {data.drive.free_gb} GB
                  </p>
                </div>
              </div>

              <div className="relative">
                <div className="h-4 overflow-hidden rounded-sm border border-white/10 bg-black/50">
                  <div
                    className="h-full bg-[#39FF14] shadow-[0_0_12px_rgba(57,255,20,0.35)] transition-all duration-700"
                    style={{ width: `${usagePercent}%` }}
                  />
                </div>
                <div
                  className="pointer-events-none absolute -top-1 h-6 w-px bg-[#FFB020]"
                  style={{ left: `${reservePercent}%` }}
                  title="Download reserve"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-4 text-xs text-slate-400">
                  <span className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-sm bg-[#39FF14]" />
                    Used {usagePercent.toFixed(1)}%
                  </span>
                  <span className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-sm bg-slate-600" />
                    Free {freePercent.toFixed(1)}%
                  </span>
                  <span className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-sm bg-[#FFB020]" />
                    Reserve threshold
                  </span>
                </div>
                <span className="font-mono text-[10px] text-slate-600">
                  {data.drive.total_gb} GB TOTAL
                </span>
              </div>

              <div className="border-t border-white/[0.06] pt-3">
                <p className="font-mono text-[9px] uppercase tracking-wider text-slate-600">
                  Last measured:{' '}
                  {new Date(data.generated_utc).toLocaleString()}
                </p>
              </div>
            </div>
          </Card>

          {/* Inventory */}
          <Card
            title="Storage Inventory"
            subtitle="Project folders ranked by measured disk usage"
            bodyClass="p-0"
          >
            <div className="flex items-center justify-between gap-2 border-b border-white/[0.06] bg-black/20 px-4 py-3">
              <span className="font-mono text-[10px] uppercase tracking-widest text-slate-500">
                Filesystem inventory
              </span>
              <span className="font-mono text-[10px] text-[#39FF14]">
                {sortedItems.length} ITEMS INDEXED
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-sm">
                <thead className="bg-white/[0.025] font-mono text-[10px] uppercase tracking-wider text-slate-500">
                  <tr>
                    {['Path', 'Size', 'Category', 'Removal status', 'Reason'].map(
                      (heading) => (
                        <th
                          key={heading}
                          className="px-4 py-3 text-left font-medium first:pl-5"
                        >
                          {heading}
                        </th>
                      ),
                    )}
                  </tr>
                </thead>

                <tbody className="divide-y divide-white/[0.05]">
                  {sortedItems.map((item) => (
                    <tr
                      key={item.path}
                      className="transition-colors hover:bg-[#39FF14]/[0.025]"
                    >
                      <td className="py-3 pl-5 pr-4">
                        <div className="flex items-center gap-2">
                          <Folder className="h-3.5 w-3.5 shrink-0 text-[#00E5FF]" />
                          <span className="font-mono text-xs text-slate-300">
                            {item.path}
                          </span>
                        </div>
                      </td>

                      <td className="whitespace-nowrap px-4 py-3 font-mono tabular-nums text-white">
                        {item.size_gb.toFixed(2)} GB
                      </td>

                      <td className="px-4 py-3 text-xs text-slate-400">
                        {item.kind}
                      </td>

                      <td className="px-4 py-3">
                        {item.removable ? (
                          <span className="inline-flex items-center gap-1.5 rounded border border-[#FFB020]/25 bg-[#FFB020]/[0.07] px-2 py-1 font-mono text-[10px] uppercase text-[#FFB020]">
                            <Archive className="h-3 w-3" />
                            Quarantine only
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 rounded border border-white/10 bg-white/[0.03] px-2 py-1 font-mono text-[10px] uppercase text-slate-500">
                            <ShieldCheck className="h-3 w-3" />
                            Protected
                          </span>
                        )}
                      </td>

                      <td className="max-w-sm px-4 py-3 text-xs leading-relaxed text-slate-500">
                        {item.reason}
                      </td>
                    </tr>
                  ))}

                  {sortedItems.length === 0 && (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-4 py-8 text-center font-mono text-xs text-slate-500"
                      >
                        NO STORAGE ITEMS FOUND
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Safety information */}
          <Card
            title="Storage Safety Protocol"
            subtitle="Read-only monitoring // No destructive actions available"
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded border border-[#39FF14]/15 bg-[#39FF14]/[0.035] p-4">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-[#39FF14]" />
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[#39FF14]">
                    Protected assets
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-400">
                  Source datasets, final checkpoints, results and documents
                  are never eligible for removal.
                </p>
              </div>

              <div className="rounded border border-[#FFB020]/15 bg-[#FFB020]/[0.035] p-4">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-[#FFB020]" />
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[#FFB020]">
                    Quarantine policy
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-400">
                  Regenerable items can only be moved into quarantine using
                  the storage management script.
                </p>
              </div>
            </div>

            <div className="mt-4 rounded border border-white/[0.07] bg-black/30 p-3">
              <p className="font-mono text-[9px] uppercase tracking-widest text-slate-500">
                Authorized command
              </p>
              <code className="mt-2 block break-all text-xs leading-relaxed text-[#00E5FF]">
                scripts/storage_report.py --quarantine &lt;path&gt; --apply
              </code>
            </div>

            <div className="mt-3 flex items-start gap-2 text-xs leading-relaxed text-slate-500">
              <Activity className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#39FF14]" />
              Every storage check is logged in
              <code className="break-all text-slate-400">
                docs/storage/storage_log.jsonl
              </code>
            </div>
          </Card>
        </div>
      ) : null}
    </>
  )
}
