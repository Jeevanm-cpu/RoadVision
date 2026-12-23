
import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import {
  Activity, BarChart3, Brain, Camera, Database, FlaskConical,
  HardDrive, History, LayoutDashboard, Map, Menu, ScanSearch,
  Settings, Video, ShieldCheck, Zap, Cpu, Radio,
  Terminal, ChevronRight
} from 'lucide-react'
import { apiGet } from '../lib/api'
import { STATIC } from '../lib/staticMode'
import type { Health } from '../lib/types'
import { cx } from './ui'

const NAV = [
  { to: '/', label: 'Dashboard', code: '00', icon: LayoutDashboard },
  { to: '/detect', label: 'Image Detection', code: '01', icon: ScanSearch },
  { to: '/video', label: 'Video Detection', code: '02', icon: Video },
  { to: '/live', label: 'Live Camera', code: '03', icon: Camera },
  { to: '/map', label: 'Damage Map', code: '04', icon: Map },
  { to: '/analytics', label: 'Analytics', code: '05', icon: BarChart3 },
  { to: '/history', label: 'Detection History', code: '06', icon: History },
  { to: '/model', label: 'Model Engine', code: '07', icon: Brain },
  { to: '/training', label: 'Training Lab', code: '08', icon: FlaskConical },
  { to: '/datasets', label: 'Datasets', code: '09', icon: Database },
  { to: '/storage', label: 'Storage', code: '10', icon: HardDrive },
  { to: '/settings', label: 'Settings', code: '11', icon: Settings },
]

export default function Layout() {
  const [health, setHealth] = useState<Health | null>(null)
  const [down, setDown] = useState(false)
  const [open, setOpen] = useState(false)
  const location = useLocation()

  useEffect(() => {
    const poll = () =>
      apiGet<Health>('/health')
        .then((h) => {
          setHealth(h)
          setDown(false)
        })
        .catch(() => setDown(true))

    poll()
    const timer = setInterval(poll, 15000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    setOpen(false)
  }, [location.pathname])

  const status = down
    ? { color: 'bg-[#ff334f]', text: 'BACKEND OFFLINE', glow: 'shadow-[0_0_9px_#ff334f]' }
    : !health
      ? { color: 'bg-[#ffb020]', text: 'INITIALIZING', glow: 'shadow-[0_0_9px_#ffb020]' }
      : health.model_loaded
        ? { color: 'bg-[#39ff14]', text: 'MODEL ONLINE', glow: 'shadow-[0_0_9px_#39ff14]' }
        : { color: 'bg-[#ffb020]', text: 'MODEL NOT LOADED', glow: 'shadow-[0_0_9px_#ffb020]' }

  const sidebar = (
    <nav className="flex h-full flex-col bg-[#070b0d]">

      {/* Brand / identity */}
      <div className="relative overflow-hidden border-b border-[#1b3034] px-5 py-5">
        <div className="pointer-events-none absolute -right-12 -top-16 h-40 w-40 rounded-full bg-[#39ff14]/[0.07] blur-[65px]" />

        <div className="relative flex items-center gap-3">
          <div className="relative flex h-11 w-11 shrink-0 items-center justify-center border border-[#39ff14]/40 bg-[#39ff14]/[0.07]">
            <Activity className="h-6 w-6 text-[#39ff14]" />
            <span className="absolute -right-1 -top-1 h-2.5 w-2.5 border border-[#070b0d] bg-[#39ff14] shadow-[0_0_9px_#39ff14]" />
            <span className="absolute -bottom-1 -left-1 h-2 w-2 border border-[#070b0d] bg-[#00e5ff]" />
          </div>

          <div className="min-w-0">
            <div className="text-[16px] font-black tracking-[0.08em] text-white">
              ROAD<span className="text-[#39ff14]">VISION</span>
            </div>
            <div className="mt-1 font-mono text-[9px] tracking-[0.22em] text-[#66817a]">
              ARTIFICIAL INTELLIGENCE
            </div>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between font-mono text-[9px] tracking-[0.13em]">
          <span className="text-[#55716a]">SYSTEM ID / RV-2026</span>
          <span className="text-[#39ff14]">[ ACTIVE ]</span>
        </div>
      </div>

      {/* Navigation label */}
      <div className="flex items-center justify-between px-5 pb-2 pt-5">
        <span className="font-mono text-[9px] font-bold tracking-[0.2em] text-[#5c7770]">
          {'//'} COMMAND DIRECTORY
        </span>
        <span className="font-mono text-[9px] text-[#36524b]">12 MOD</span>
      </div>

      {/* Navigation */}
      <div className="flex-1 space-y-[3px] overflow-y-auto px-3 pb-4">
        {NAV.map(({ to, label, code, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              cx(
                'group relative flex min-h-[39px] items-center gap-3 border px-3 py-2 font-mono text-[11px] transition-all duration-150',
                isActive
                  ? 'border-[#39ff14]/30 bg-[#39ff14]/[0.075] text-[#d9ffce]'
                  : 'border-transparent text-[#71827e] hover:border-[#00e5ff]/15 hover:bg-[#00e5ff]/[0.035] hover:text-[#c8e8e2]'
              )
            }
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <motion.span
                    layoutId="rv-active-route"
                    className="absolute bottom-1 left-0 top-1 w-[2px] bg-[#39ff14] shadow-[0_0_9px_#39ff14]"
                    transition={{ type: 'spring', stiffness: 350, damping: 30 }}
                  />
                )}

                <span className={cx(
                  'w-5 shrink-0 text-[9px] tracking-tighter',
                  isActive ? 'text-[#39ff14]' : 'text-[#405a53] group-hover:text-[#00e5ff]'
                )}>
                  {code}
                </span>

                <Icon className={cx(
                  'h-[15px] w-[15px] shrink-0',
                  isActive ? 'text-[#39ff14]' : 'text-[#71827e] group-hover:text-[#00e5ff]'
                )} />

                <span className="min-w-0 flex-1 truncate">{label}</span>

                {isActive && (
                  <motion.span
                    initial={{ opacity: 0, x: -4 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="font-mono text-[9px] text-[#39ff14]"
                  >
                    ACTIVE
                  </motion.span>
                )}
              </>
            )}
          </NavLink>
        ))}
      </div>

      {/* Repository link */}
      <div className="border-t border-[#1b3034] px-3 py-3">
        <a
          href="https://github.com/Jeevanm-cpu/RoadVision"
          target="_blank"
          rel="noreferrer"
          className="group flex items-center gap-3 px-3 py-2 font-mono text-[10px] text-[#70827d] transition-colors hover:text-[#00e5ff]"
        >
          <svg viewBox="0 0 16 16" className="h-4 w-4" fill="currentColor" aria-hidden="true">
            <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
          </svg>
          <span className="flex-1">SOURCE REPOSITORY</span>
          <ChevronRight className="h-3 w-3 opacity-0 transition-opacity group-hover:opacity-100" />
        </a>
      </div>

      {/* System status */}
      <div className="mx-3 mb-3 border border-[#1b3931] bg-[#09110f]">
        <div className="flex items-center justify-between border-b border-[#1b3034] px-3 py-2">
          <span className="font-mono text-[9px] font-bold tracking-[0.18em] text-[#7a938b]">
            SYSTEM DIAGNOSTICS
          </span>
          <ShieldCheck className="h-3.5 w-3.5 text-[#39ff14]" />
        </div>

        <div className="space-y-3 p-3">
          <div className="flex items-center gap-2">
            <span className={cx('h-1.5 w-1.5 shrink-0 rounded-full', status.color, status.glow)} />
            <span className="truncate font-mono text-[10px] font-bold tracking-wide text-[#d0e5dc]">
              {status.text}
            </span>
            <span className="ml-auto font-mono text-[8px] text-[#4f7063]">API</span>
          </div>

          {health && (
            <>
              <div className="flex items-center justify-between border-t border-[#1b3034] pt-2">
                <div className="flex items-center gap-2">
                  <Cpu className="h-3 w-3 text-[#00e5ff]" />
                  <span className="font-mono text-[9px] text-[#78918a]">COMPUTE</span>
                </div>
                <span className="font-mono text-[10px] text-[#c1d5cd]">
                  {health.cuda_available ? 'CUDA GPU' : 'CPU'}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Database className="h-3 w-3 text-[#00e5ff]" />
                  <span className="font-mono text-[9px] text-[#78918a]">DATABASE</span>
                </div>
                <span className={cx(
                  'font-mono text-[10px]',
                  health.database === 'ok' ? 'text-[#39ff14]' : 'text-[#ff334f]'
                )}>
                  {health.database?.toUpperCase() ?? 'UNKNOWN'}
                </span>
              </div>

              <div className="border-t border-[#1b3034] pt-2">
                <p className="font-mono text-[8px] tracking-wider text-[#506c63]">MODEL VERSION</p>
                <p className="mt-1 truncate font-mono text-[10px] text-[#a6c0b6]" title={health.model_version}>
                  {health.model_version || 'NOT DETECTED'}
                </p>
              </div>
            </>
          )}

          {!health && !down && (
            <p className="font-mono text-[9px] text-[#8a9a92]">Awaiting system response...</p>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-[#1b3034] px-5 py-3 font-mono text-[9px]">
        <span className="text-[#49645b]">ROADVISION / BUILD 1.0</span>
        <span className="text-[#39ff14]">v{health?.version ?? '1.0.0'}</span>
      </div>
    </nav>
  )

  return (
    <div className="flex h-full overflow-hidden bg-[#050709] text-[#dce8e5]">

      {/* Desktop sidebar */}
      <aside className="relative z-30 hidden w-[260px] shrink-0 border-r border-[#1b3034] lg:block">
        <div className="absolute inset-0 bg-[#070b0d]" />
        <div className="relative h-full">{sidebar}</div>
      </aside>

      {/* Mobile sidebar */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[2000] flex lg:hidden"
          >
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              className="relative z-10 w-72 max-w-[85vw] border-r border-[#39ff14]/20 shadow-2xl"
            >
              {sidebar}
            </motion.aside>

            <button
              aria-label="Close navigation"
              onClick={() => setOpen(false)}
              className="flex-1 bg-black/80 backdrop-blur-sm"
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main application */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">

        {/* Command header */}
        <header className="relative z-20 flex min-h-[54px] shrink-0 items-center justify-between border-b border-[#1b3034] bg-[#080d10] px-4 sm:px-6">

          <div className="flex min-w-0 items-center gap-3">
            <button
              onClick={() => setOpen(true)}
              aria-label="Open navigation"
              className="flex h-8 w-8 items-center justify-center border border-[#294039] text-[#39ff14] hover:border-[#39ff14]/60 hover:bg-[#39ff14]/[0.07] lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>

            <div className="hidden items-center gap-2 font-mono text-[10px] sm:flex">
              <Terminal className="h-3.5 w-3.5 text-[#39ff14]" />
              <span className="text-[#506b62]">ROOT</span>
              <span className="text-[#36534a">/</span>
              <span className="truncate text-[#b3c9bf]">
                {NAV.find((n) => n.to === location.pathname)?.label?.toUpperCase() ?? 'ROADVISION'}
              </span>
            </div>

            <div className="sm:hidden">
              <span className="font-mono text-[11px] font-bold tracking-wider text-white">
                ROAD<span className="text-[#39ff14]">VISION</span>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 sm:gap-5">
            <div className="hidden items-center gap-2 md:flex">
              <Radio className="h-3.5 w-3.5 text-[#00e5ff]" />
              <span className="font-mono text-[9px] tracking-wider text-[#6b8980]">
                AI SURVEILLANCE NETWORK
              </span>
            </div>

            <div className="h-4 w-px bg-[#243a34]" />

            <div className="flex items-center gap-2">
              <span className={cx(
                'h-1.5 w-1.5 rounded-full',
                status.color,
                status.glow
              )} />
              <span className="font-mono text-[9px] tracking-wider text-[#a7bcb3]">
                {down ? 'OFFLINE' : health?.model_loaded ? 'ONLINE' : 'CONNECTING'}
              </span>
            </div>

            <div className="hidden h-4 w-px bg-[#243a34] sm:block" />

            <div className="hidden items-center gap-2 sm:flex">
              <Zap className="h-3 w-3 text-[#39ff14]" />
              <span className="font-mono text-[9px] text-[#6b8980]">
                {STATIC ? 'BROWSER ENGINE' : 'LOCAL ENGINE'}
              </span>
            </div>
          </div>
        </header>

        {/* Secondary system strip */}
        <div className="flex h-[26px] shrink-0 items-center justify-between border-b border-[#142a25] bg-[#080e0d] px-4 sm:px-6">
          <div className="flex items-center gap-3 font-mono text-[8px] tracking-[0.12em] sm:gap-5">
            <span className="text-[#526e63]">RV // COMMAND INTERFACE</span>
            <span className="hidden text-[#355148] sm:inline">SECURE SESSION</span>
            <span className="hidden text-[#355148] md:inline">VISION ENGINE</span>
          </div>
          <span className="font-mono text-[8px] tracking-wider text-[#39ff14]/70">
            {health?.model_loaded ? 'ENGINE READY' : down ? 'CONNECTION LOST' : 'ESTABLISHING LINK'}
          </span>
        </div>

        {/* Main scroll area */}
        <main className="relative min-w-0 flex-1 overflow-y-auto">
          <div className="pointer-events-none fixed inset-0 z-0 bg-[radial-gradient(ellipse_at_70%_0%,rgba(0,229,255,0.035),transparent_45%)]" />

          <div className="relative z-[1] mx-auto max-w-[1800px] px-4 py-5 sm:px-6 lg:px-8 lg:py-7">

            {STATIC && (
              <div className="mb-5 flex items-start gap-3 border border-[#00e5ff]/25 bg-[#00e5ff]/[0.055] px-4 py-3 font-mono text-[11px] text-[#a9eaf1]">
                <Zap className="mt-0.5 h-4 w-4 shrink-0 text-[#00e5ff]" />
                <div>
                  <b className="text-[#00e5ff]">BROWSER DEMO MODE</b>
                  <p className="mt-1 leading-relaxed text-[#8daeb0]">
                    The trained YOLO26s model runs in your browser using WebGPU / WebAssembly.
                    Images and detections stay in this browser. First use downloads the 38 MB model.
                    For the Python backend, run the project locally.{' '}
                    <a
                      className="text-[#39ff14] underline underline-offset-4 hover:text-white"
                      href="https://github.com/Jeevanm-cpu/RoadVision"
                      target="_blank"
                      rel="noreferrer"
                    >
                      SOURCE REPOSITORY
                    </a>
                  </p>
                </div>
              </div>
            )}

            {health && !health.model_loaded && (
              <div className="mb-5 flex items-start gap-3 border border-[#ffb020]/30 bg-[#ffb020]/[0.055] px-4 py-3 font-mono text-[11px] text-[#f6d18b]">
                <Activity className="mt-0.5 h-4 w-4 shrink-0 text-[#ffb020]" />
                <div>
                  <b className="text-[#ffb020]">INFERENCE ENGINE UNAVAILABLE</b>
                  <p className="mt-1 text-[#b8a47c]">
                    {health.model_error || 'No model is currently loaded.'}
                  </p>
                </div>
              </div>
            )}

            {down && (
              <div className="mb-5 flex items-start gap-3 border border-[#ff334f]/30 bg-[#ff334f]/[0.055] px-4 py-3 font-mono text-[11px] text-[#ff9aa7]">
                <Activity className="mt-0.5 h-4 w-4 shrink-0 text-[#ff334f]" />
                <div>
                  <b className="text-[#ff5268]">BACKEND CONNECTION LOST</b>
                  <p className="mt-1 text-[#bd8990]">
                    The API health endpoint is unreachable. Check that the backend server is running.
                  </p>
                </div>
              </div>
            )}

            <AnimatePresence mode="wait">
              <motion.div
                key={location.pathname}
                initial={{ opacity: 0, y: 7 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.18 }}
              >
                <Outlet />
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Bottom interface marker */}
          <div className="pointer-events-none flex items-center justify-between border-t border-[#162923] px-5 py-2 font-mono text-[8px] tracking-widest text-[#3b594e]">
            <span>ROADVISION AI // COMPUTER VISION SYSTEM</span>
            <span className="hidden sm:block">END OF VIEWPORT</span>
          </div>
        </main>
      </div>
    </div>
  )
}

