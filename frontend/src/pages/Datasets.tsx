
import { ExternalLink, Database, HardDrive, Image, Layers3 } from 'lucide-react'
import { useApi } from '../lib/api'
import { intFmt } from '../lib/format'
import {
  Card,
  EmptyState,
  ErrorState,
  Notice,
  PageHeader,
  Spinner,
  cx,
} from '../components/ui'

const SPLITS = [
  'train',
  'val',
  'test',
  'test_clean',
  'test_rdd_new',
  'test_external',
  'test_closeup',
  'test_pavement',
  'test_rome',
]

interface Entry {
  id: string
  name: string
  source_url: string
  license: string
  attribution: string
  publication: string
  original_classes: string
  mapping: string
  used_in: string
  limitations: string
  status: string
  local_images: number
  local_bytes: number
  downloaded: boolean
  images_in_training_set_v3: Record<string, number>
}

interface Catalog {
  available: boolean
  message?: string
  generated_utc?: string
  training_set?: string
  datasets?: Entry[]
  excluded?: { name: string; source_url: string; reason: string }[]
}

function StatusBadge({ s }: { s: string }) {
  const tone =
    s === 'used'
      ? 'border-[#39FF14]/30 bg-[#39FF14]/10 text-[#39FF14]'
      : s.startsWith('downloaded') || s.startsWith('used (')
        ? 'border-[#00E5FF]/30 bg-[#00E5FF]/10 text-[#00E5FF]'
        : 'border-white/10 bg-white/[0.04] text-slate-400'

  return (
    <span
      className={cx(
        'inline-flex whitespace-nowrap rounded border px-2 py-1 font-mono text-[10px] uppercase tracking-wider',
        tone,
      )}
    >
      {s}
    </span>
  )
}

function Metric({
  label,
  value,
  detail,
  icon: Icon,
}: {
  label: string
  value: string
  detail: string
  icon: typeof Database
}) {
  return (
    <div className="cyber-panel relative overflow-hidden p-4">
      <div className="flex items-start justify-between">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-slate-500">
            {label}
          </p>
          <p className="mt-2 font-mono text-2xl font-semibold tracking-tight text-white">
            {value}
          </p>
          <p className="mt-1 text-xs text-slate-500">{detail}</p>
        </div>
        <div className="rounded border border-[#39FF14]/20 bg-[#39FF14]/[0.06] p-2">
          <Icon className="h-4 w-4 text-[#39FF14]" />
        </div>
      </div>
      <div className="absolute bottom-0 left-0 h-px w-1/3 bg-[#39FF14]/50" />
    </div>
  )
}

export default function Datasets() {
  const { data, error, loading } = useApi<Catalog>('/datasets/catalog')

  if (loading) return <Spinner />
  if (error) return <ErrorState message={error} />

  if (!data?.available) {
    return (
      <EmptyState title="Dataset manifest not generated">
        {data?.message}
      </EmptyState>
    )
  }

  const ds = data.datasets ?? []
  const excluded = data.excluded ?? []

  const total = (split: string) =>
    ds.reduce(
      (sum, entry) =>
        sum + (entry.images_in_training_set_v3[split] ?? 0),
      0,
    )

  const totalImages = ds.reduce(
    (sum, entry) =>
      sum + Object.values(entry.images_in_training_set_v3).reduce(
        (a, b) => a + b,
        0,
      ),
    0,
  )

  const totalLocal = ds.reduce(
    (sum, entry) => sum + entry.local_images,
    0,
  )

  const totalBytes = ds.reduce(
    (sum, entry) => sum + entry.local_bytes,
    0,
  )

  return (
    <>
      <PageHeader
        title="Dataset Intelligence"
        subtitle={
          <>
            DATASET REGISTRY // TRAINING DATA AUDIT
            <span className="mx-2 text-[#39FF14]">/</span>
            Generated {data.generated_utc
              ? new Date(data.generated_utc).toLocaleString()
              : '—'}
          </>
        }
      />

      <div className="space-y-6">
        {/* Overview */}
        <section>
          <div className="mb-3 flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-[#39FF14] shadow-[0_0_8px_#39FF14]" />
            <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#39FF14]">
              Registry Overview
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <Metric
              label="Registered datasets"
              value={intFmt(ds.length)}
              detail="Sources in manifest"
              icon={Database}
            />
            <Metric
              label="Local images"
              value={intFmt(totalLocal)}
              detail="Files detected on disk"
              icon={Image}
            />
            <Metric
              label="Training split images"
              value={intFmt(totalImages)}
              detail="Across all registered splits"
              icon={Layers3}
            />
            <Metric
              label="Local storage"
              value={`${(totalBytes / 2 ** 30).toFixed(2)} GB`}
              detail="Combined dataset footprint"
              icon={HardDrive}
            />
          </div>
        </section>

        {/* Training split matrix */}
        <Card
          title="Training Set Distribution"
          subtitle={`${data.training_set ?? 'Training set'} // Experiments E and F // Class mapping, de-duplication and leakage removal`}
          bodyClass="p-0"
        >
          <div className="border-b border-white/[0.06] bg-black/20 px-4 py-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[10px] uppercase tracking-widest text-slate-500">
                Dataset allocation matrix
              </span>
              <span className="font-mono text-[10px] text-[#39FF14]">
                {ds.length} SOURCES INDEXED
              </span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[1050px] text-sm">
              <thead className="bg-white/[0.025] font-mono text-[10px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="py-3 pl-5 pr-3 text-left font-medium">
                    Dataset source
                  </th>
                  <th className="px-3 py-3 text-left font-medium">Status</th>
                  <th className="px-3 py-3 text-left font-medium">License</th>
                  <th className="px-3 py-3 text-right font-medium">
                    Local files
                  </th>
                  {SPLITS.map((split) => (
                    <th
                      key={split}
                      className="px-3 py-3 text-right font-medium"
                    >
                      {split}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody className="divide-y divide-white/[0.05]">
                {ds.map((entry) => (
                  <tr
                    key={entry.id}
                    className="transition-colors hover:bg-[#39FF14]/[0.025]"
                  >
                    <td className="min-w-[16rem] py-3 pl-5 pr-3">
                      <a
                        href={entry.source_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 font-medium text-slate-200 transition-colors hover:text-[#39FF14]"
                      >
                        {entry.name}
                        <ExternalLink className="h-3 w-3 text-slate-600" />
                      </a>
                      <div className="mt-1 text-xs text-slate-500">
                        Used in: {entry.used_in}
                      </div>
                    </td>

                    <td className="px-3 py-3">
                      <StatusBadge s={entry.status} />
                    </td>

                    <td className="px-3 py-3 text-xs text-slate-400">
                      {entry.license}
                    </td>

                    <td className="px-3 py-3 text-right font-mono tabular-nums text-slate-300">
                      {intFmt(entry.local_images)}
                      <div className="mt-0.5 text-[10px] text-slate-600">
                        {(entry.local_bytes / 2 ** 30).toFixed(2)} GB
                      </div>
                    </td>

                    {SPLITS.map((split) => {
                      const count =
                        entry.images_in_training_set_v3[split] ?? 0

                      return (
                        <td
                          key={split}
                          className="px-3 py-3 text-right font-mono tabular-nums"
                        >
                          {count ? (
                            <span className="text-[#39FF14]">
                              {intFmt(count)}
                            </span>
                          ) : (
                            <span className="text-slate-700">—</span>
                          )}
                        </td>
                      )
                    })}
                  </tr>
                ))}

                <tr className="border-t border-[#39FF14]/20 bg-[#39FF14]/[0.04]">
                  <td
                    className="py-3 pl-5 font-mono text-[10px] uppercase tracking-widest text-[#39FF14]"
                    colSpan={4}
                  >
                    Total image allocation
                  </td>
                  {SPLITS.map((split) => (
                    <td
                      key={split}
                      className="px-3 py-3 text-right font-mono text-xs font-semibold tabular-nums text-white"
                    >
                      {intFmt(total(split))}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>

          <div className="border-t border-white/[0.06] px-4 py-2">
            <p className="font-mono text-[9px] uppercase tracking-wider text-slate-600">
              Source: dataset/registry.py // Image counts measured from files
              on disk
            </p>
          </div>
        </Card>

        {/* Dataset details */}
        <section>
          <div className="mb-3 flex items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-[#00E5FF]" />
                <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#00E5FF]">
                  Source Intelligence
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Dataset provenance, licensing and class mapping
              </p>
            </div>
            <span className="font-mono text-[10px] text-slate-500">
              {ds.length} RECORDS
            </span>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            {ds.map((entry) => (
              <Card
                key={entry.id}
                title={entry.name}
                actions={
                  <a
                    href={entry.source_url}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded border border-white/10 p-2 text-slate-500 transition-colors hover:border-[#39FF14]/40 hover:text-[#39FF14]"
                    aria-label="Open dataset source"
                  >
                    <ExternalLink className="h-4 w-4" />
                  </a>
                }
              >
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] pb-3">
                  <StatusBadge s={entry.status} />
                  <span className="font-mono text-[10px] text-slate-500">
                    ID: {entry.id}
                  </span>
                </div>

                <dl className="grid grid-cols-[7rem_1fr] gap-x-3 gap-y-3 text-sm">
                  <dt className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                    License
                  </dt>
                  <dd className="break-words text-slate-300">
                    {entry.license}
                  </dd>

                  <dt className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                    Attribution
                  </dt>
                  <dd className="break-words text-slate-300">
                    {entry.attribution}
                  </dd>

                  <dt className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                    Publication
                  </dt>
                  <dd className="break-words text-slate-300">
                    {entry.publication}
                  </dd>

                  <dt className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                    Classes
                  </dt>
                  <dd className="break-words text-slate-300">
                    {entry.original_classes}
                  </dd>

                  <dt className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                    Mapping
                  </dt>
                  <dd className="break-words text-[#00E5FF]">
                    {entry.mapping}
                  </dd>

                  <dt className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                    Limitations
                  </dt>
                  <dd className="break-words text-slate-400">
                    {entry.limitations}
                  </dd>
                </dl>

                <div className="mt-4 grid grid-cols-2 gap-2 border-t border-white/[0.06] pt-3">
                  <div className="rounded border border-white/[0.06] bg-black/20 p-3">
                    <p className="font-mono text-[9px] uppercase tracking-widest text-slate-600">
                      Local images
                    </p>
                    <p className="mt-1 font-mono text-lg text-white">
                      {intFmt(entry.local_images)}
                    </p>
                  </div>
                  <div className="rounded border border-white/[0.06] bg-black/20 p-3">
                    <p className="font-mono text-[9px] uppercase tracking-widest text-slate-600">
                      Storage
                    </p>
                    <p className="mt-1 font-mono text-lg text-white">
                      {(entry.local_bytes / 2 ** 30).toFixed(2)} GB
                    </p>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </section>

        {/* Excluded datasets */}
        <Card
          title="Reviewed / Excluded Sources"
          subtitle="Datasets reviewed during collection but not included in the training registry"
          bodyClass="p-0"
        >
          <div className="border-b border-white/[0.06] bg-black/20 px-4 py-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] uppercase tracking-widest text-slate-500">
                Exclusion register
              </span>
              <span className="font-mono text-[10px] text-slate-500">
                {excluded.length} ENTRIES
              </span>
            </div>
          </div>

          {excluded.length === 0 ? (
            <div className="p-6 text-center font-mono text-xs text-slate-500">
              NO EXCLUDED SOURCES RECORDED
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[500px] text-sm">
                <tbody className="divide-y divide-white/[0.05]">
                  {excluded.map((entry) => (
                    <tr
                      key={entry.name}
                      className="transition-colors hover:bg-white/[0.02]"
                    >
                      <td className="py-3 pl-5 pr-3 font-medium">
                        <a
                          href={entry.source_url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-2 text-slate-300 hover:text-[#00E5FF]"
                        >
                          {entry.name}
                          <ExternalLink className="h-3 w-3 text-slate-600" />
                        </a>
                      </td>
                      <td className="px-3 py-3 text-xs leading-relaxed text-slate-500">
                        {entry.reason}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Notice>
          A dataset counts as used only when its images are present in the
          training set above. Datasets without a clear license, or behind a
          registration wall, are not downloaded.
        </Notice>
      </div>
    </>
  )
}
