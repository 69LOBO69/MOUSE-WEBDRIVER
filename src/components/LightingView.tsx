import { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Sparkles } from 'lucide-react';
import {
  DB40_LIGHTING_MODES,
  HARDWARE_COLOR_PALETTE,
  LIGHTING_MODE_NAMES,
} from '../data/db40Spec';
import { getTranslations } from '../data/i18n';
import { encodeLEDEffectPacket, formatHexPacket } from '../lib/protocol';
import type { DriverProfile, Language, LightingEffectConfig } from '../types/driver';
import { MouseVisualizer } from './MouseVisualizer';

type LightingViewProps = {
  profile: DriverProfile;
  language: Language;
  onUpdateLighting: (patch: Partial<LightingEffectConfig>) => void;
};

export function LightingView({ profile, language, onUpdateLighting }: LightingViewProps) {
  const t = getTranslations(language);
  const { lighting } = profile;
  const [pulseTick, setPulseTick] = useState(0);

  const activeMode =
    DB40_LIGHTING_MODES.find((m) => m.value === lighting.blMode) ?? DB40_LIGHTING_MODES[2];

  const encodedPacket = encodeLEDEffectPacket(
    lighting,
    profile.connectionMode === 'wireless24'
  );

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
          {t.lighting.title}
        </h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400 max-w-2xl">
          {t.lighting.description}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Live RGB Mouse Preview & Encoded HID Packet */}
        <div className="lg:col-span-5 lg:sticky lg:top-24 bg-white dark:bg-[#14171C] border border-zinc-200 dark:border-white/8 rounded-2xl p-6 flex flex-col items-center">
          <div className="w-full flex items-center justify-between gap-2 pb-4 border-b border-zinc-200 dark:border-white/8">
            <div className="min-w-0">
              <div className="text-xs text-zinc-500 dark:text-zinc-400">
                Mode {activeMode.value} / 14
              </div>
              <div className="text-base font-semibold text-zinc-900 dark:text-zinc-50 truncate">
                {LIGHTING_MODE_NAMES[activeMode.value]?.[language]}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setPulseTick((n) => n + 1)}
              className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeMode.isReactive
                  ? 'border-amber-500 text-amber-600 dark:text-amber-300 bg-amber-500/10 hover:bg-amber-500/20'
                  : 'border-zinc-200 dark:border-white/10 text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-white/5'
              }`}
            >
              {language === 'en' ? 'Trigger Flash' : '触发闪光'}
            </button>
          </div>

          <div className="py-5 w-full flex justify-center">
            <MouseVisualizer
              buttons={profile.buttons}
              selectedButtonIndex={null}
              lighting={lighting}
              language={language}
              showCallouts={false}
              compact
              reactivePulseTick={pulseTick}
              onReactivePulse={() => setPulseTick((n) => n + 1)}
            />
          </div>

          {!activeMode.isOff && (
            <p className="text-xs text-zinc-500 dark:text-zinc-400 text-center max-w-xs">
              {language === 'en' ? activeMode.descriptionEn : activeMode.descriptionZh}
            </p>
          )}

          {/* Encoded 64-byte HID output packet readout */}
          <div className="mt-6 pt-5 border-t border-zinc-200 dark:border-white/8 w-full space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-zinc-500 dark:text-zinc-400">{t.lighting.packetLabel}</span>
              <span className="font-mono text-zinc-400">
                {profile.connectionMode === 'wireless24' ? '0x60 Dongle' : '0x20 USB'}
              </span>
            </div>
            <div
              data-testid="lighting-packet-hex"
              className="font-mono text-[11px] leading-relaxed p-3 rounded-lg bg-zinc-100 dark:bg-[#0D0F12] text-zinc-800 dark:text-amber-300 overflow-x-auto tabular-nums"
            >
              {formatHexPacket(encodedPacket, 12)}
            </div>
            <div className="flex items-center justify-between text-[11px] text-zinc-500 dark:text-zinc-400 font-mono tabular-nums">
              <span>b[7]=0x{encodedPacket[7].toString(16).toUpperCase().padStart(2, '0')}</span>
              <span>b[9]=0x{encodedPacket[9].toString(16).toUpperCase().padStart(2, '0')}</span>
              <span>b[10]=0x{encodedPacket[10].toString(16).toUpperCase().padStart(2, '0')}</span>
              <span>mask={activeMode.originalConfigMask}</span>
            </div>
          </div>
        </div>

        {/* Right: All 14 Lighting Modes + Controls */}
        <div className="lg:col-span-7 space-y-6">
          {/* 14 Modes Grid */}
          <div className="bg-white dark:bg-[#14171C] border border-zinc-200 dark:border-white/8 rounded-2xl p-5 sm:p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
                {t.lighting.modeLabel}
              </h2>
              <span className="text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
                14 hardware modes
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {DB40_LIGHTING_MODES.map((mode) => {
                const isSelected = lighting.blMode === mode.value;
                return (
                  <button
                    key={mode.value}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => onUpdateLighting({ blMode: mode.value })}
                    className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border text-left transition-all duration-150 ${
                      isSelected
                        ? 'bg-amber-500/12 border-amber-500 text-zinc-900 dark:text-amber-100'
                        : 'bg-zinc-50 dark:bg-[#1A1E25] border-zinc-200 dark:border-white/8 text-zinc-700 dark:text-zinc-300 hover:border-amber-500/50'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-[11px] font-mono text-zinc-400 tabular-nums">
                        {String(mode.value).padStart(2, '0')}
                        {mode.isMulticolor ? ' · RGB' : mode.isOff ? ' · OFF' : ''}
                      </div>
                      <div className="text-xs font-semibold truncate">
                        {LIGHTING_MODE_NAMES[mode.value]?.[language]}
                      </div>
                    </div>
                    {isSelected && <Check size={14} className="text-amber-500 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Parameters Card */}
          <div className="bg-white dark:bg-[#14171C] border border-zinc-200 dark:border-white/8 rounded-2xl p-5 sm:p-6 space-y-6">
            {/* Brightness */}
            <div className={activeMode.supportsBrightness ? '' : 'opacity-40 pointer-events-none'}>
              <div className="flex items-center justify-between mb-2">
                <div>
                  <label htmlFor="led-brightness" className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
                    {t.lighting.brightness}
                  </label>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    {t.lighting.brightnessDesc}
                  </p>
                </div>
                <span className="font-mono text-sm font-semibold text-amber-600 dark:text-amber-400 tabular-nums">
                  {lighting.brightness} / 3
                </span>
              </div>
              <input
                id="led-brightness"
                type="range"
                min={0}
                max={3}
                step={1}
                value={lighting.brightness}
                onChange={(e) => onUpdateLighting({ brightness: Number(e.target.value) })}
                className="w-full db40-slider bg-zinc-200 dark:bg-zinc-700"
              />
            </div>

            {/* Speed */}
            <div
              className={`pt-5 border-t border-zinc-200 dark:border-white/8 ${
                activeMode.supportsSpeed ? '' : 'opacity-40 pointer-events-none'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <div>
                  <label htmlFor="led-speed" className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
                    {t.lighting.speed}
                  </label>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    {t.lighting.speedDesc}
                  </p>
                </div>
                <span className="font-mono text-sm font-semibold text-amber-600 dark:text-amber-400 tabular-nums">
                  {lighting.speed} / 3
                </span>
              </div>
              <input
                id="led-speed"
                type="range"
                min={0}
                max={3}
                step={1}
                value={lighting.speed}
                onChange={(e) => onUpdateLighting({ speed: Number(e.target.value) })}
                className="w-full db40-slider bg-zinc-200 dark:bg-zinc-700"
              />
            </div>

            {/* Direction */}
            <div
              className={`pt-5 border-t border-zinc-200 dark:border-white/8 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                activeMode.supportsDirection ? '' : 'opacity-40 pointer-events-none'
              }`}
            >
              <div>
                <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
                  {t.lighting.direction}
                </div>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  {t.lighting.directionDesc}
                </p>
              </div>
              <div className="inline-flex items-center p-1 rounded-lg bg-zinc-100 dark:bg-[#1A1E25] border border-zinc-200 dark:border-white/8 shrink-0">
                <button
                  type="button"
                  onClick={() => onUpdateLighting({ blDirection: 0 })}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                    lighting.blDirection === 0
                      ? 'bg-white dark:bg-[#2A303B] text-zinc-900 dark:text-zinc-50 shadow-sm'
                      : 'text-zinc-500 dark:text-zinc-400'
                  }`}
                >
                  <ArrowRight size={13} />
                  <span>{t.lighting.forward}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateLighting({ blDirection: 1 })}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                    lighting.blDirection === 1
                      ? 'bg-white dark:bg-[#2A303B] text-zinc-900 dark:text-zinc-50 shadow-sm'
                      : 'text-zinc-500 dark:text-zinc-400'
                  }`}
                >
                  <ArrowLeft size={13} />
                  <span>{t.lighting.reverse}</span>
                </button>
              </div>
            </div>

            {/* Color Palette + Hex Picker */}
            <div
              className={`pt-5 border-t border-zinc-200 dark:border-white/8 ${
                activeMode.supportsColor ? '' : 'opacity-45'
              }`}
            >
              <div className="flex items-center justify-between gap-3 mb-3">
                <div>
                  <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
                    {t.lighting.color}
                  </div>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    {activeMode.isMulticolor
                      ? language === 'en'
                        ? 'Multicolor spectrum active for this mode.'
                        : '当前模式为全彩光谱循环。'
                      : t.lighting.colorDesc}
                  </p>
                </div>
                <label className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#1A1E25] text-xs font-mono text-zinc-700 dark:text-zinc-300 shrink-0">
                  <input
                    type="color"
                    aria-label="Custom RGB color"
                    value={lighting.customHex}
                    disabled={!activeMode.supportsColor}
                    onChange={(e) => onUpdateLighting({ customHex: e.target.value })}
                    className="w-5 h-5 rounded border-0 bg-transparent p-0 cursor-pointer"
                  />
                  <span>{lighting.customHex.toUpperCase()}</span>
                </label>
              </div>

              <div className="flex flex-wrap gap-2.5">
                {HARDWARE_COLOR_PALETTE.map((swatch) => {
                  const selected =
                    lighting.colorIndex === swatch.index &&
                    lighting.customHex.toLowerCase() === swatch.hex.toLowerCase();
                  return (
                    <button
                      key={swatch.index}
                      type="button"
                      disabled={!activeMode.supportsColor}
                      aria-label={`${swatch.nameEn} (register ${swatch.index})`}
                      onClick={() =>
                        onUpdateLighting({ colorIndex: swatch.index, customHex: swatch.hex })
                      }
                      className={`group flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-xs transition-all ${
                        selected
                          ? 'border-amber-500 bg-amber-500/12 text-zinc-900 dark:text-amber-100'
                          : 'border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#1A1E25] text-zinc-700 dark:text-zinc-300 hover:border-zinc-400 dark:hover:border-white/25'
                      }`}
                    >
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-black/20 shrink-0"
                        style={{ backgroundColor: swatch.hex }}
                      />
                      <span>{language === 'en' ? swatch.nameEn : swatch.nameZh}</span>
                    </button>
                  );
                })}
              </div>

              {activeMode.isMulticolor && (
                <div className="mt-3 flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                  <Sparkles size={13} className="text-amber-500 shrink-0" />
                  <span>
                    {language === 'en'
                      ? 'Tip: Choose Breathing, Steady, Single Light Flow, or Comet Tail for single-color control.'
                      : '提示：切换至呼吸、常亮、单灯流水或彗星扫尾可指定单色。'}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
