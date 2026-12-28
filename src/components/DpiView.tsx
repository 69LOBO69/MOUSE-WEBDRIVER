import { DEEP_SLEEP_MINUTES, SLEEP_IDLE_SECONDS } from '../data/db40Spec';
import { getTranslations } from '../data/i18n';
import { encodeAdvanceSettingsPacket, formatHexPacket } from '../lib/protocol';
import type { AdvanceSettings, DriverProfile, Language } from '../types/driver';

type DpiViewProps = {
  profile: DriverProfile;
  language: Language;
  onUpdateDpiStage: (level: number, patch: { dpi?: number; color?: string; enabled?: boolean }) => void;
  onSetActiveDpiLevel: (level: number) => void;
  onUpdatePollingRate: (rate: 125 | 250 | 500 | 1000) => void;
  onUpdateAdvance: (patch: Partial<AdvanceSettings>) => void;
};

const POLLING_RATES: Array<125 | 250 | 500 | 1000> = [125, 250, 500, 1000];

export function DpiView({
  profile,
  language,
  onUpdateDpiStage,
  onSetActiveDpiLevel,
  onUpdatePollingRate,
  onUpdateAdvance,
}: DpiViewProps) {
  const t = getTranslations(language);
  const { advance } = profile;
  const isBluetooth = profile.connectionMode === 'bluetooth';
  const currentPolling =
    profile.connectionMode === 'usb' ? profile.usbPollingRate : profile.wirelessPollingRate;

  const advPacket = encodeAdvanceSettingsPacket(advance);
  const byte13 = advPacket[13];
  const bitLabels = [
    { bit: 7, name: 'Wake', active: (byte13 & 128) !== 0 },
    { bit: 6, name: 'Ripple', active: (byte13 & 64) !== 0 },
    { bit: 5, name: 'LowPwr', active: (byte13 & 32) !== 0 },
    { bit: 4, name: 'LowLat', active: (byte13 & 16) !== 0 },
    { bit: 3, name: 'Rsv', active: (byte13 & 8) !== 0 },
    { bit: 2, name: 'Rsv', active: (byte13 & 4) !== 0 },
    { bit: 1, name: 'LOD1', active: (byte13 & 2) !== 0 },
    { bit: 0, name: 'LOD0', active: (byte13 & 1) !== 0 },
  ];

  const toggles: Array<{
    key: 'ultraLowDelay' | 'ultraLowPower' | 'rippleControl' | 'moveWakeUp';
    label: string;
    desc: string;
    checked: boolean;
  }> = [
    {
      key: 'ultraLowDelay',
      label: t.dpi.ultraLowDelay,
      desc: t.dpi.ultraLowDelayDesc,
      checked: advance.ultraLowDelay,
    },
    {
      key: 'ultraLowPower',
      label: t.dpi.ultraLowPower,
      desc: t.dpi.ultraLowPowerDesc,
      checked: advance.ultraLowPower,
    },
    {
      key: 'rippleControl',
      label: t.dpi.rippleControl,
      desc: t.dpi.rippleControlDesc,
      checked: advance.rippleControl,
    },
    {
      key: 'moveWakeUp',
      label: t.dpi.moveWakeUp,
      desc: t.dpi.moveWakeUpDesc,
      checked: advance.moveWakeUp,
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
          {t.dpi.title}
        </h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400 max-w-2xl">
          {t.dpi.description}
        </p>
      </div>

      {/* DPI Stages Grid */}
      <section className="bg-white dark:bg-[#14171C] border border-zinc-200 dark:border-white/8 rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
            {t.dpi.stagesTitle}
          </h2>
          <span className="font-mono text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
            800 – 12,000 DPI (step 200)
          </span>
        </div>

        <div className="divide-y divide-zinc-200 dark:divide-white/8">
          {profile.dpiStages.map((stage) => {
            const isActive = profile.activeDpiLevel === stage.level;
            return (
              <div
                key={stage.level}
                className="py-4 flex flex-col sm:flex-row sm:items-center gap-4"
              >
                <div className="flex items-center gap-3 sm:w-44 shrink-0">
                  <button
                    type="button"
                    onClick={() => onSetActiveDpiLevel(stage.level)}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'bg-amber-500 text-zinc-950'
                        : 'bg-zinc-100 dark:bg-white/8 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-white/15'
                    }`}
                  >
                    {isActive ? `${t.dpi.activeStage} ${stage.level}` : `Stage ${stage.level}`}
                  </button>
                  <label className="inline-flex items-center gap-1.5 shrink-0">
                    <input
                      type="color"
                      aria-label={`Stage ${stage.level} indicator color`}
                      value={stage.color}
                      onChange={(e) => onUpdateDpiStage(stage.level, { color: e.target.value })}
                      className="w-6 h-6 rounded border-0 bg-transparent p-0 cursor-pointer"
                    />
                  </label>
                  <span className="font-mono text-sm font-semibold text-zinc-900 dark:text-zinc-50 tabular-nums">
                    {stage.dpi}
                  </span>
                </div>

                <input
                  type="range"
                  aria-label={`DPI stage ${stage.level} value`}
                  min={800}
                  max={12000}
                  step={200}
                  value={stage.dpi}
                  onChange={(e) => onUpdateDpiStage(stage.level, { dpi: Number(e.target.value) })}
                  className="flex-1 db40-slider bg-zinc-200 dark:bg-zinc-700"
                />
              </div>
            );
          })}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Polling Rate + LOD + Debounce + Sleep */}
        <section className="lg:col-span-5 bg-white dark:bg-[#14171C] border border-zinc-200 dark:border-white/8 rounded-2xl p-5 sm:p-6 space-y-6">
          <div>
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50 mb-3">
              {t.dpi.pollingTitle}
            </h2>
            {isBluetooth ? (
              <div className="p-3 rounded-lg bg-zinc-100 dark:bg-[#0D0F12] text-xs text-zinc-600 dark:text-zinc-400">
                <span className="font-mono font-semibold text-amber-600 dark:text-amber-400 mr-2">
                  133 Hz
                </span>
                {t.dpi.bluetoothNote}
              </div>
            ) : (
              <div className="grid grid-cols-4 gap-2">
                {POLLING_RATES.map((rate) => (
                  <button
                    key={rate}
                    type="button"
                    onClick={() => onUpdatePollingRate(rate)}
                    className={`py-2 rounded-lg border font-mono text-xs font-semibold transition-colors tabular-nums ${
                      currentPolling === rate
                        ? 'bg-amber-500 border-amber-500 text-zinc-950'
                        : 'bg-zinc-50 dark:bg-[#1A1E25] border-zinc-200 dark:border-white/10 text-zinc-700 dark:text-zinc-300 hover:border-amber-500/50'
                    }`}
                  >
                    {rate}Hz
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="pt-5 border-t border-zinc-200 dark:border-white/8">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
                {t.dpi.lodHeight}
              </span>
              <div className="inline-flex p-1 rounded-lg bg-zinc-100 dark:bg-[#1A1E25] border border-zinc-200 dark:border-white/8">
                {([1, 2] as const).map((mm) => (
                  <button
                    key={mm}
                    type="button"
                    onClick={() => onUpdateAdvance({ lodHeightMm: mm })}
                    className={`px-3 py-1 rounded-md font-mono text-xs font-semibold transition-colors ${
                      advance.lodHeightMm === mm
                        ? 'bg-white dark:bg-[#2A303B] text-zinc-900 dark:text-zinc-50 shadow-sm'
                        : 'text-zinc-500 dark:text-zinc-400'
                    }`}
                  >
                    {mm} mm
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="pt-5 border-t border-zinc-200 dark:border-white/8">
            <div className="flex items-center justify-between mb-2">
              <label htmlFor="debounce-ms" className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
                {t.dpi.debounce}
              </label>
              <span className="font-mono text-xs font-semibold text-amber-600 dark:text-amber-400 tabular-nums">
                {advance.debounceMs} ms
              </span>
            </div>
            <input
              id="debounce-ms"
              type="range"
              min={2}
              max={20}
              step={2}
              value={advance.debounceMs}
              onChange={(e) => onUpdateAdvance({ debounceMs: Number(e.target.value) })}
              className="w-full db40-slider bg-zinc-200 dark:bg-zinc-700"
            />
          </div>

          <div className="pt-5 border-t border-zinc-200 dark:border-white/8 space-y-3">
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
              {t.dpi.sleepTitle}
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="sleep-idle" className="block text-xs text-zinc-500 dark:text-zinc-400 mb-1">
                  {t.dpi.idleSleep}
                </label>
                <select
                  id="sleep-idle"
                  value={advance.wlPrimarySleepIdx}
                  onChange={(e) =>
                    onUpdateAdvance({ wlPrimarySleepIdx: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-zinc-50 dark:bg-[#0D0F12] border border-zinc-200 dark:border-white/12 font-mono text-xs text-zinc-900 dark:text-zinc-100"
                >
                  {SLEEP_IDLE_SECONDS.map((s, idx) => (
                    <option key={s} value={idx}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="sleep-deep" className="block text-xs text-zinc-500 dark:text-zinc-400 mb-1">
                  {t.dpi.deepSleep}
                </label>
                <select
                  id="sleep-deep"
                  value={advance.wlDeepSleepIdx}
                  onChange={(e) =>
                    onUpdateAdvance({ wlDeepSleepIdx: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-zinc-50 dark:bg-[#0D0F12] border border-zinc-200 dark:border-white/12 font-mono text-xs text-zinc-900 dark:text-zinc-100"
                >
                  {DEEP_SLEEP_MINUTES.map((m, idx) => (
                    <option key={m} value={idx}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </section>

        {/* Fixed Advanced Bitwise Features + Live Byte 13 Inspector */}
        <section className="lg:col-span-7 bg-white dark:bg-[#14171C] border border-zinc-200 dark:border-white/8 rounded-2xl p-5 sm:p-6 space-y-5">
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
            {t.dpi.advanceTitle}
          </h2>

          <div className="divide-y divide-zinc-200 dark:divide-white/8">
            {toggles.map((item) => (
              <div
                key={item.key}
                className="py-4 flex items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
                    {item.label}
                  </div>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                    {item.desc}
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={item.checked}
                  aria-label={item.label}
                  onClick={() => onUpdateAdvance({ [item.key]: !item.checked })}
                  className={`relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors duration-150 ${
                    item.checked ? 'bg-amber-500' : 'bg-zinc-300 dark:bg-zinc-700'
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 rounded-full bg-white shadow transform transition-transform duration-150 mt-0.5 ${
                      item.checked ? 'translate-x-5.5' : 'translate-x-0.5'
                    }`}
                  />
                </button>
              </div>
            ))}
          </div>

          {/* Byte 13 Bitfield Visualizer */}
          <div className="pt-5 border-t border-zinc-200 dark:border-white/8 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-zinc-800 dark:text-zinc-200">
                {t.dpi.bitfieldTitle}
              </span>
              <span
                data-testid="byte13-hex"
                className="font-mono text-amber-600 dark:text-amber-400 tabular-nums"
              >
                b[13]=0x{byte13.toString(16).toUpperCase().padStart(2, '0')} · b[14]=0x
                {advPacket[14].toString(16).toUpperCase().padStart(2, '0')}
              </span>
            </div>

            <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5">
              {bitLabels.map((b) => (
                <div
                  key={b.bit}
                  className={`px-2 py-2 rounded-lg border text-center font-mono text-[11px] tabular-nums ${
                    b.active
                      ? 'bg-amber-500/15 border-amber-500 text-amber-700 dark:text-amber-300'
                      : 'bg-zinc-50 dark:bg-[#0D0F12] border-zinc-200 dark:border-white/8 text-zinc-400'
                  }`}
                >
                  <div className="text-[10px]">b{b.bit}</div>
                  <div className="font-semibold">{b.active ? '1' : '0'}</div>
                  <div className="text-[10px] truncate">{b.name}</div>
                </div>
              ))}
            </div>

            <div className="font-mono text-[11px] p-2.5 rounded-lg bg-zinc-100 dark:bg-[#0D0F12] text-zinc-700 dark:text-zinc-300 overflow-x-auto tabular-nums">
              {formatHexPacket(advPacket, 16)}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
