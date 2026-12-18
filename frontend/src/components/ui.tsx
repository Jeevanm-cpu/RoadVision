
import type { ComponentProps, ReactNode } from 'react'
import { motion } from 'motion/react'
import { AlertTriangle, Inbox, Loader2 } from 'lucide-react'
import { CLASS_COLORS, CLASS_NAMES, SEVERITY_COLORS, SOURCE_LABELS } from '../lib/format'
import type { ClassCode, LocationSource, SeverityLevel } from '../lib/types'

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(' ')
}

export function PageHeader({ title, subtitle, actions }: {
  title: string
  subtitle?: ReactNode
  actions?: ReactNode
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="mb-7 flex flex-wrap items-end justify-between gap-4"
    >
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-2 max-w-3xl text-sm text-slate-400">{subtitle}</p>
        )}
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2">{actions}</div>
      )}
    </motion.div>
  )
}

export function Card({ title, subtitle, actions, children, className, bodyClass }: {
  title?: ReactNode
  subtitle?: ReactNode
  actions?: ReactNode
  children: ReactNode
  className?: string
  bodyClass?: string
}) {
  return (
    <motion.section
      whileHover={{ y: -2 }}
      transition={{ duration: 0.2 }}
      className={cx(
        'overflow-hidden rounded-2xl border border-white/[0.09] bg-[#111c30]/80 shadow-[0_8px_32px_rgba(0,0,0,0.18)] backdrop-blur-xl',
        className
      )}
    >
      {(title || actions) && (
        <header className="flex items-start justify-between gap-3 border-b border-white/[0.07] px-5 py-4">
          <div>
            {title && (
              <h2 className="text-sm font-semibold text-slate-100">{title}</h2>
            )}
            {subtitle && (
              <p className="mt-1 text-xs text-slate-400">{subtitle}</p>
            )}
          </div>
          {actions}
        </header>
      )}
      <div className={cx('p-5', bodyClass)}>{children}</div>
    </motion.section>
  )
}

export function StatCard({ label, value, hint, accent, icon }: {
  label: string
  value: ReactNode
  hint?: ReactNode
  accent?: string
  icon?: ReactNode
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -4, scale: 1.01 }}
      transition={{ duration: 0.25 }}
      className="relative overflow-hidden rounded-2xl border border-white/[0.09] bg-gradient-to-br from-[#172640]/95 to-[#101a2c]/95 p-4 shadow-lg backdrop-blur-xl"
    >
      <div className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-blue-500/[0.07] blur-2xl" />
      <div className="relative flex items-center justify-between">
        <span className="text-xs font-medium text-slate-400">{label}</span>
        {icon && <span className="text-blue-400">{icon}</span>}
      </div>
      <div className="relative mt-3 flex items-baseline gap-2">
        {accent && (
          <span
            className="h-2.5 w-2.5 shrink-0 rounded-full"
            style={{ background: accent }}
          />
        )}
        <span className="text-2xl font-bold tabular-nums text-white">
          {value}
        </span>
      </div>
      {hint && (
        <div className="relative mt-1.5 text-xs text-slate-400">{hint}</div>
      )}
    </motion.div>
  )
}

export function ClassBadge({ code, showName = true }: {
  code: ClassCode
  showName?: boolean
}) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-white/10 bg-white/[0.05] px-2.5 py-1 text-xs font-medium text-slate-200">
      <span
        className="h-2 w-2 rounded-full"
        style={{ background: CLASS_COLORS[code] }}
      />
      {code}
      {showName && (
        <span className="text-slate-400">· {CLASS_NAMES[code]}</span>
      )}
    </span>
  )
}

export function SeverityBadge({ level, score }: {
  level: SeverityLevel
  score?: number
}) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-white/10 bg-white/[0.05] px-2.5 py-1 text-xs font-semibold text-slate-200">
      <span
        className="h-2 w-2 rounded-sm"
        style={{ background: SEVERITY_COLORS[level] }}
      />
      {level}
      {score !== undefined && (
        <span className="font-normal text-slate-400">
          {score.toFixed(0)}
        </span>
      )}
    </span>
  )
}

export function SourceBadge({ source }: {
  source: LocationSource | null
}) {
  if (!source) {
    return <span className="text-xs text-slate-500">No location</span>
  }

  return (
    <span className="inline-flex rounded-lg border border-sky-400/20 bg-sky-400/10 px-2.5 py-1 text-xs font-medium text-sky-300">
      {SOURCE_LABELS[source]}
    </span>
  )
}

// Motion-compatible button props
type ButtonProps = Omit<ComponentProps<typeof motion.button>, 'onDrag'> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
}

export function Button({
  children,
  variant = 'primary',
  className,
  ...p
}: ButtonProps) {
  const styles = {
    primary:
      'bg-blue-600 text-white shadow-lg shadow-blue-950/30 hover:bg-blue-500 disabled:bg-slate-700',
    secondary:
      'border border-white/10 bg-white/[0.06] text-slate-200 hover:bg-white/[0.11] disabled:text-slate-500',
    ghost:
      'text-slate-300 hover:bg-white/[0.08] hover:text-white',
    danger:
      'border border-red-400/20 bg-red-500/10 text-red-300 hover:bg-red-500/20',
  }[variant]

  return (
    <motion.button
      {...p}
      whileHover={{ scale: p.disabled ? 1 : 1.025 }}
      whileTap={{ scale: p.disabled ? 1 : 0.96 }}
      transition={{ duration: 0.15 }}
      className={cx(
        'inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors duration-200 disabled:cursor-not-allowed',
        styles,
        className
      )}
    >
      {children}
    </motion.button>
  )
}

export function Spinner({ label = 'Loading…' }: {
  label?: string
}) {
  return (
    <div className="flex items-center justify-center gap-3 py-12 text-sm text-slate-400">
      <Loader2 className="h-5 w-5 animate-spin text-blue-400" />
      {label}
    </div>
  )
}

export function ErrorState({ message, onRetry }: {
  message: string
  onRetry?: () => void
}) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-red-400/20 bg-red-500/10 p-4 text-sm text-red-200">
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
      <div className="flex-1">{message}</div>
      {onRetry && (
        <button
          onClick={onRetry}
          className="font-semibold underline hover:text-white"
        >
          Retry
        </button>
      )}
    </div>
  )
}

export function EmptyState({ title, children, icon }: {
  title: string
  children?: ReactNode
  icon?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/15 bg-white/[0.02] px-6 py-14 text-center">
      <div className="text-slate-500">
        {icon ?? <Inbox className="h-9 w-9" />}
      </div>
      <div className="mt-3 text-sm font-semibold text-slate-200">{title}</div>
      {children && (
        <div className="mt-2 max-w-md text-sm text-slate-400">{children}</div>
      )}
    </div>
  )
}

export function Notice({ children, tone = 'info' }: {
  children: ReactNode
  tone?: 'info' | 'warn'
}) {
  return (
    <div
      className={cx(
        'rounded-xl border px-4 py-3 text-sm',
        tone === 'warn'
          ? 'border-amber-400/20 bg-amber-400/10 text-amber-200'
          : 'border-sky-400/20 bg-sky-400/10 text-sky-200'
      )}
    >
      {children}
    </div>
  )
}

export function Field({ label, children, hint }: {
  label: string
  children: ReactNode
  hint?: ReactNode
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-xs font-semibold text-slate-300">
        {label}
      </span>
      {children}
      {hint && (
        <span className="mt-1.5 block text-xs text-slate-500">{hint}</span>
      )}
    </label>
  )
}

export const inputCls =
  'w-full rounded-xl border border-white/10 bg-[#0b1424]/80 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 shadow-inner focus:border-blue-400/60 focus:outline-none focus:ring-2 focus:ring-blue-500/20'