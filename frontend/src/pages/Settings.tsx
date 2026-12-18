
import { useState } from 'react'
import {
  CheckCircle2,
  Crosshair,
  RotateCcw,
  Save,
  ShieldCheck,
  SlidersHorizontal,
  Target,
  MapPin,
  Database,
} from 'lucide-react'
import { DEFAULTS, loadSettings, saveSettings, type Settings as S } from '../lib/settings'
import { Button, Card, Field, Notice, PageHeader } from '../components/ui'

export default function Settings() {
  const [s, setS] = useState<S>(loadSettings)
  const [saved, setSaved] = useState(false)

  const set = (patch: Partial<S>) => {
    setS({ ...s, ...patch })
    setSaved(false)
  }

  return (
    <>
      <PageHeader
        title="Settings"
        subtitle="SYSTEM CONFIGURATION // Browser preferences used as defaults across detection modules."
      />

      <div className="max-w-3xl space-y-6">
        <Card title="Detection defaults">
          <div className="mb-5 flex items-center gap-2 border border-[#20343a] bg-[#080f12] px-3 py-3">
            <SlidersHorizontal size={15} className="text-[#39FF14]" />
            <div>
              <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#c5d5d8]">
                Inference configuration
              </div>
              <div className="mt-0.5 text-[11px] text-[#71878d]">
                These preferences are stored locally in this browser.
              </div>
            </div>
            <span className="ml-auto border border-[#39FF14]/30 bg-[#39FF14]/5 px-2 py-1 font-mono text-[9px] text-[#8cff70]">
              LOCAL
            </span>
          </div>

          <div className="space-y-6">
            <section className="border border-[#20343a] bg-[#080f12] p-4">
              <div className="mb-4 flex items-start justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Target size={16} className="text-[#39FF14]" />
                  <div>
                    <div className="text-sm font-semibold text-[#dce8e9]">
                      Confidence threshold
                    </div>
                    <div className="mt-1 text-xs text-[#82979c]">
                      Minimum confidence required to accept a detection.
                    </div>
                  </div>
                </div>

                <div className="border border-[#39FF14]/30 bg-[#39FF14]/5 px-3 py-1.5">
                  <span className="font-mono text-lg font-semibold tabular-nums text-[#39FF14]">
                    {s.defaultConf.toFixed(2)}
                  </span>
                </div>
              </div>

              <Field
                label={`Default confidence threshold: ${s.defaultConf.toFixed(2)}`}
                hint="Lower values find more damage but add false alarms. The precision and recall figures in the reports use 0.25."
              >
                <input
                  type="range"
                  min={0.05}
                  max={0.9}
                  step={0.05}
                  value={s.defaultConf}
                  onChange={(e) => set({ defaultConf: Number(e.target.value) })}
                  className="w-full cursor-pointer accent-[#39FF14]"
                />
              </Field>

              <div className="mt-2 flex justify-between font-mono text-[9px] text-[#71878d]">
                <span>0.05 // MORE DETECTIONS</span>
                <span>0.90 // FEWER FALSE ALARMS</span>
              </div>
            </section>

            <section className="space-y-3">
              <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-[#71878d]">
                <Crosshair size={13} className="text-[#00E5FF]" />
                Location preferences
              </div>

              <label className="flex cursor-pointer items-start gap-3 border border-[#20343a] bg-[#080f12] p-4 transition-colors hover:border-[#00E5FF]/40">
                <input
                  type="checkbox"
                  checked={s.preferExif}
                  onChange={(e) => set({ preferExif: e.target.checked })}
                  className="mt-1 h-4 w-4 shrink-0 accent-[#39FF14]"
                />

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <MapPin size={14} className="text-[#00E5FF]" />
                    <span className="text-sm font-semibold text-[#dce8e9]">
                      Prefer the photo's EXIF GPS
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-5 text-[#82979c]">
                    Use GPS coordinates embedded in the photo instead of the location chosen on the page when both exist.
                  </p>
                </div>

                <span className="font-mono text-[9px] text-[#71878d]">
                  {s.preferExif ? 'ON' : 'OFF'}
                </span>
              </label>
            </section>

            <section className="space-y-3">
              <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-[#71878d]">
                <Database size={13} className="text-[#FFB020]" />
                Storage preferences
              </div>

              <label className="flex cursor-pointer items-start gap-3 border border-[#20343a] bg-[#080f12] p-4 transition-colors hover:border-[#39FF14]/40">
                <input
                  type="checkbox"
                  checked={s.saveResults}
                  onChange={(e) => set({ saveResults: e.target.checked })}
                  className="mt-1 h-4 w-4 shrink-0 accent-[#39FF14]"
                />

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <ShieldCheck size={14} className="text-[#39FF14]" />
                    <span className="text-sm font-semibold text-[#dce8e9]">
                      Save image results
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-5 text-[#82979c]">
                    Save image detections to the history and map by default.
                  </p>
                </div>

                <span className="font-mono text-[9px] text-[#71878d]">
                  {s.saveResults ? 'ON' : 'OFF'}
                </span>
              </label>
            </section>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-[#20343a] pt-5">
            <Button
              onClick={() => {
                saveSettings(s)
                setSaved(true)
              }}
            >
              <Save size={14} className="mr-2 inline" />
              Save settings
            </Button>

            <Button
              variant="secondary"
              onClick={() => set({ ...DEFAULTS })}
            >
              <RotateCcw size={14} className="mr-2 inline" />
              Reset to defaults
            </Button>

            {saved && (
              <span className="inline-flex items-center gap-1.5 border border-[#39FF14]/30 bg-[#39FF14]/5 px-3 py-2 font-mono text-[10px] uppercase tracking-wider text-[#8cff70]">
                <CheckCircle2 size={13} />
                Settings saved
              </span>
            )}
          </div>
        </Card>

        <Notice>
          <b>Model configuration locked.</b> Non-maximum suppression uses a fixed IoU of 0.7, the value the model was validated with. It is not adjustable, because changing it would change what the reported metrics mean.
        </Notice>

        <div className="flex items-center justify-between border-t border-[#20343a] pt-3 font-mono text-[9px] uppercase tracking-wider text-[#61777d]">
          <span>ROADVISION // CONFIGURATION</span>
          <span>USER PREFERENCES</span>
        </div>
      </div>
    </>
  )
}
