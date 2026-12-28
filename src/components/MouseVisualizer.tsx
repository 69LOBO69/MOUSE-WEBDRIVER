import { useEffect, useState } from 'react';
import { DB40_LIGHTING_MODES, MOUSE_STUDIO_IMAGE } from '../data/db40Spec';
import { getTranslations } from '../data/i18n';
import type { ButtonBinding, Language, LightingEffectConfig } from '../types/driver';

type MouseVisualizerProps = {
  buttons: ButtonBinding[];
  selectedButtonIndex: number | null;
  onSelectButton?: (index: number) => void;
  lighting: LightingEffectConfig;
  language: Language;
  showCallouts?: boolean;
  compact?: boolean;
  onReactivePulse?: () => void;
  reactivePulseTick?: number;
};

type CalloutCoord = {
  index: number;
  dotX: number;
  dotY: number;
  label?: string;
};

// Coordinates calibrated to the user-provided 540x450 DB40 transparent top-down PNG
const CALLOUT_COORDS: CalloutCoord[] = [
  { index: 0, dotX: 222, dotY: 132 }, // Left Click
  { index: 1, dotX: 318, dotY: 132 }, // Right Click
  { index: 2, dotX: 270, dotY: 102 }, // Middle Click / Wheel
  { index: 3, dotX: 174, dotY: 184 }, // Side Forward (Key 4)
  { index: 4, dotX: 173, dotY: 228 }, // Side Back (Key 5)
  { index: 5, dotX: 214, dotY: 252 }, // DPI / Lower Switch
];

export function MouseVisualizer({
  buttons,
  selectedButtonIndex,
  onSelectButton,
  lighting,
  language,
  showCallouts = true,
  compact = false,
  onReactivePulse,
  reactivePulseTick = 0,
}: MouseVisualizerProps) {
  const t = getTranslations(language);
  const modeMeta =
    DB40_LIGHTING_MODES.find((m) => m.value === lighting.blMode) ?? DB40_LIGHTING_MODES[2];
  const [localPulse, setLocalPulse] = useState(0);
  const [reactiveLit, setReactiveLit] = useState(false);
  const [imgError, setImgError] = useState(false);

  const pulseKey = reactivePulseTick + localPulse;

  useEffect(() => {
    if (!modeMeta.isReactive || pulseKey === 0) return;
    setReactiveLit(true);
    const timer = setTimeout(() => setReactiveLit(false), 680);
    return () => clearTimeout(timer);
  }, [pulseKey, modeMeta.isReactive]);

  const brightnessAlpha = modeMeta.isOff
    ? 0
    : [0.24, 0.5, 0.76, 1][Math.max(0, Math.min(3, lighting.brightness))];
  const durationSec = [4.8, 3.0, 1.85, 0.9][Math.max(0, Math.min(3, lighting.speed))];
  const isReverse = lighting.blDirection === 1;

  const baseColor = modeMeta.isOff ? '#27272a' : lighting.customHex;
  const gradientId = `db40-photo-grad-${compact ? 'c' : 'f'}`;
  const glowFilterId = `db40-photo-glow-${compact ? 'c' : 'f'}`;
  const stripUsesRainbow = modeMeta.isMulticolor;
  const strokeColor = stripUsesRainbow ? `url(#${gradientId})` : baseColor;

  let animStyle: React.CSSProperties = {};
  let stripDashArray: string | undefined;

  if (!modeMeta.isOff) {
    switch (lighting.blMode) {
      case 1: // Breathing
        animStyle = { animation: `db40-breath ${durationSec}s ease-in-out infinite` };
        break;
      case 2: // RGB Cycle Breathing
        animStyle = {
          animation: `db40-breath ${durationSec}s ease-in-out infinite, db40-hue-cycle ${durationSec * 2.2}s linear infinite`,
        };
        break;
      case 3: // Steady
        animStyle = {};
        break;
      case 4: // Flowing Water
        stripDashArray = '120 28';
        animStyle = {
          animation: `${isReverse ? 'db40-wave-shift-rev' : 'db40-wave-shift'} ${durationSec}s linear infinite`,
        };
        break;
      case 5: // Single Light Flow
        stripDashArray = '70 280';
        animStyle = {
          animation: `${isReverse ? 'db40-wave-shift-rev' : 'db40-wave-shift'} ${durationSec}s linear infinite`,
        };
        break;
      case 6: // Comet Tail
        stripDashArray = '105 245';
        animStyle = {
          animation: `${isReverse ? 'db40-wave-shift-rev' : 'db40-wave-shift'} ${durationSec * 0.85}s linear infinite`,
        };
        break;
      case 7: // Neon
        animStyle = {
          animation: `db40-hue-cycle ${durationSec * 1.6}s linear infinite`,
        };
        break;
      case 8: // Flowing Colors
        stripDashArray = '60 20';
        animStyle = {
          animation: `${isReverse ? 'db40-wave-shift-rev' : 'db40-wave-shift'} ${durationSec * 0.9}s linear infinite, db40-hue-cycle ${durationSec * 2.4}s linear infinite`,
        };
        break;
      case 9: // Flashing
        animStyle = {
          animation: `db40-flash ${durationSec * 0.75}s steps(1, end) infinite`,
        };
        break;
      case 10: // Star Trek
        animStyle = {
          animation: `db40-star-twinkle ${durationSec * 1.1}s ease-in-out infinite`,
        };
        break;
      case 11: // Water Ripple
        animStyle = {
          animation: `db40-breath ${durationSec * 0.95}s ease-out infinite`,
        };
        break;
      case 12: // Dancing Colors
        stripDashArray = '42 22';
        animStyle = {
          animation: `${isReverse ? 'db40-wave-shift-rev' : 'db40-wave-shift'} ${durationSec * 0.7}s linear infinite, db40-flash ${durationSec * 0.8}s ease-in-out infinite`,
        };
        break;
      case 13: // Reactive Mode
        animStyle = reactiveLit
          ? { animation: 'db40-reactive-flash 0.65s ease-out forwards' }
          : { opacity: 0.14 };
        break;
      default:
        break;
    }
  }

  // Dim/desaturate the built-in rainbow cutout on the PNG when Light Off or dimmed
  const photoBrightness = modeMeta.isOff
    ? 0.72
    : [0.85, 0.92, 0.98, 1.04][Math.max(0, Math.min(3, lighting.brightness))];
  const photoSaturate = modeMeta.isOff ? 0 : modeMeta.isMulticolor ? 1.15 : 0.35;

  const handleHotspotClick = (index: number) => {
    setLocalPulse((n) => n + 1);
    onReactivePulse?.();
    onSelectButton?.(index);
  };

  const getBtn = (idx: number) => buttons.find((b) => b.index === idx);

  return (
    <div
      data-testid="mouse-visualizer"
      data-bl-mode={lighting.blMode}
      data-led-color={modeMeta.isOff ? 'off' : lighting.customHex}
      className="relative flex flex-col items-center justify-center select-none w-full"
    >
      <div
        className={`relative w-full ${
          compact ? 'max-w-[340px]' : 'max-w-[680px]'
        } flex items-center justify-center`}
      >
        {/* Left interactive callout column (desktop) */}
        {showCallouts && !compact && (
          <div className="hidden sm:flex flex-col gap-5 w-44 pr-2 z-10 shrink-0">
            {[0, 6, 3, 4].map((btnIdx) => {
              const b = getBtn(btnIdx);
              if (!b) return null;
              const isSelected = selectedButtonIndex === btnIdx;
              const isMacro = b.value === '0x8000' || b.value === '0x4185';
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => handleHotspotClick(btnIdx)}
                  className={`text-right px-3 py-2 rounded-lg border transition-all duration-150 ${
                    isSelected
                      ? 'bg-amber-500/15 border-amber-500 text-zinc-900 dark:text-amber-100'
                      : 'bg-white/90 dark:bg-[#16191F] border-zinc-200 dark:border-white/10 text-zinc-700 dark:text-zinc-300 hover:border-amber-500/50'
                  }`}
                >
                  <div className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 truncate">
                    {language === 'en' ? b.defaultLabelEn : b.defaultLabelZh}
                  </div>
                  <div
                    className={`text-xs font-semibold truncate ${
                      isMacro ? 'text-amber-600 dark:text-amber-400' : ''
                    }`}
                  >
                    {language === 'en' ? b.labelEn : b.labelZh}
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* Center real DB40 mouse photo with live RGB lighting & clickable hotspot overlay */}
        <div
          className={`relative shrink-0 aspect-[540/450] ${
            compact ? 'w-[280px] sm:w-[310px]' : 'w-[280px] sm:w-[330px]'
          } flex items-center justify-center`}
        >
          {/* Ambient glow radiating beneath the mouse */}
          {!modeMeta.isOff && (
            <div
              aria-hidden="true"
              className="db40-led-anim absolute inset-[12%] rounded-full pointer-events-none"
              style={{
                background: stripUsesRainbow
                  ? 'conic-gradient(from 0deg, #ef4444, #f59e0b, #10b981, #06b6d4, #3b82f6, #ec4899, #ef4444)'
                  : baseColor,
                opacity: brightnessAlpha * 0.34,
                filter: 'blur(38px)',
                ...animStyle,
              }}
            />
          )}

          {/* Real user-provided DB40 PNG */}
          {!imgError ? (
            <img
              src={MOUSE_STUDIO_IMAGE}
              alt="Ant Esports DB40 interactive gaming mouse preview"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="relative z-10 w-full h-full object-contain pointer-events-none transition-all duration-200 drop-shadow-[0_18px_28px_rgba(0,0,0,0.55)]"
              style={{
                filter: `brightness(${photoBrightness}) saturate(${photoSaturate})`,
              }}
            />
          ) : (
            <div className="relative z-10 w-full h-full rounded-2xl bg-zinc-800/80 border border-white/10 flex items-center justify-center text-xs text-zinc-400">
              Ant Esports DB40
            </div>
          )}

          {/* Live RGB honeycomb palm cutout color & animation overlay */}
          {!modeMeta.isOff && (
            <div
              aria-hidden="true"
              className="db40-led-anim absolute z-20 pointer-events-none"
              style={{
                left: '34%',
                top: '51%',
                width: '32%',
                height: '38%',
                borderRadius: '38% 38% 48% 48%',
                background: stripUsesRainbow
                  ? 'linear-gradient(135deg, #ef4444, #f59e0b, #10b981, #06b6d4, #3b82f6, #ec4899)'
                  : baseColor,
                mixBlendMode: stripUsesRainbow ? 'screen' : 'color',
                opacity: brightnessAlpha * (stripUsesRainbow ? 0.55 : 0.92),
                filter: 'blur(6px)',
                ...animStyle,
              }}
            />
          )}

          {/* Precision SVG overlay for animated contour accent & clickable hotspots */}
          <svg
            viewBox="0 0 540 450"
            className="absolute inset-0 z-30 w-full h-full pointer-events-none"
            aria-hidden={!onSelectButton}
          >
            <defs>
              <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#EF4444" />
                <stop offset="22%" stopColor="#F59E0B" />
                <stop offset="45%" stopColor="#10B981" />
                <stop offset="68%" stopColor="#06B6D4" />
                <stop offset="86%" stopColor="#3B82F6" />
                <stop offset="100%" stopColor="#EC4899" />
              </linearGradient>

              <filter id={glowFilterId} x="-30%" y="-30%" width="160%" height="160%">
                <feGaussianBlur stdDeviation={lighting.brightness >= 2 ? 5 : 3} result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* Subtle contour halo synced to active lighting mode */}
            {!modeMeta.isOff && (
              <path
                d="M 270 30 C 206 30, 174 52, 172 130 L 170 288 C 170 374, 210 423, 270 425 C 330 423, 370 374, 370 288 L 368 130 C 366 52, 334 30, 270 30 Z"
                fill="none"
                stroke={strokeColor}
                strokeWidth="3.5"
                strokeDasharray={stripDashArray}
                strokeLinecap="round"
                opacity={brightnessAlpha * 0.85}
                filter={`url(#${glowFilterId})`}
                className="db40-led-anim"
                style={animStyle}
              />
            )}

            {/* Expanding ripple rings for Water Ripple mode (11) */}
            {lighting.blMode === 11 && !modeMeta.isOff && (
              <>
                <circle
                  cx="270"
                  cy="315"
                  r="48"
                  fill="none"
                  stroke={baseColor}
                  strokeWidth="2.5"
                  style={{
                    transformOrigin: '270px 315px',
                    animation: `db40-ripple ${durationSec}s ease-out infinite`,
                    opacity: brightnessAlpha,
                  }}
                />
                <circle
                  cx="270"
                  cy="315"
                  r="48"
                  fill="none"
                  stroke={baseColor}
                  strokeWidth="2"
                  style={{
                    transformOrigin: '270px 315px',
                    animation: `db40-ripple ${durationSec}s ease-out ${durationSec * 0.45}s infinite`,
                    opacity: brightnessAlpha,
                  }}
                />
              </>
            )}

            {/* Clickable hotspot pins */}
            {onSelectButton &&
              CALLOUT_COORDS.map((c) => {
                const isSelected = selectedButtonIndex === c.index;
                const b = getBtn(c.index);
                const isBoundMacro = b?.value === '0x8000' || b?.value === '0x4185';
                return (
                  <g
                    key={c.index}
                    role="button"
                    tabIndex={0}
                    aria-label={`Select button ${c.index + 1}: ${
                      b ? (language === 'en' ? b.defaultLabelEn : b.defaultLabelZh) : ''
                    }`}
                    className="cursor-pointer pointer-events-auto focus:outline-none"
                    onClick={() => handleHotspotClick(c.index)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleHotspotClick(c.index);
                      }
                    }}
                  >
                    <circle
                      cx={c.dotX}
                      cy={c.dotY}
                      r={isSelected ? 15 : 12}
                      fill={
                        isSelected
                          ? '#F59E0B'
                          : isBoundMacro
                          ? 'rgba(245, 158, 11, 0.85)'
                          : 'rgba(13, 15, 18, 0.86)'
                      }
                      stroke={isSelected ? '#FFFBEB' : 'rgba(255,255,255,0.65)'}
                      strokeWidth={isSelected ? 2.5 : 1.5}
                      className="transition-all duration-150"
                    />
                    <text
                      x={c.dotX}
                      y={c.dotY + 4.5}
                      textAnchor="middle"
                      fontSize="13"
                      fontWeight="700"
                      fill={isSelected || isBoundMacro ? '#0D0F12' : '#F4F4F5'}
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {c.index + 1}
                    </text>
                  </g>
                );
              })}
          </svg>
        </div>

        {/* Right interactive callout column (desktop) */}
        {showCallouts && !compact && (
          <div className="hidden sm:flex flex-col gap-5 w-44 pl-2 z-10 shrink-0">
            {[1, 2, 7, 5].map((btnIdx) => {
              const b = getBtn(btnIdx);
              if (!b) return null;
              const isSelected = selectedButtonIndex === btnIdx;
              const isMacro = b.value === '0x8000' || b.value === '0x4185';
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => handleHotspotClick(btnIdx)}
                  className={`text-left px-3 py-2 rounded-lg border transition-all duration-150 ${
                    isSelected
                      ? 'bg-amber-500/15 border-amber-500 text-zinc-900 dark:text-amber-100'
                      : 'bg-white/90 dark:bg-[#16191F] border-zinc-200 dark:border-white/10 text-zinc-700 dark:text-zinc-300 hover:border-amber-500/50'
                  }`}
                >
                  <div className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 truncate">
                    {language === 'en' ? b.defaultLabelEn : b.defaultLabelZh}
                  </div>
                  <div
                    className={`text-xs font-semibold truncate ${
                      isMacro ? 'text-amber-600 dark:text-amber-400' : ''
                    }`}
                  >
                    {language === 'en' ? b.labelEn : b.labelZh}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Mode hint caption */}
      {modeMeta.isReactive && (
        <p className="mt-2 text-xs text-amber-600 dark:text-amber-400 text-center">
          {t.lighting.reactiveHint}
        </p>
      )}
      {modeMeta.isOff && (
        <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400 text-center">
          {t.lighting.offHint}
        </p>
      )}

      {/* Mobile button selector strip */}
      {showCallouts && !compact && onSelectButton && (
        <div className="grid grid-cols-2 gap-2 w-full mt-4 sm:hidden">
          {buttons.map((b) => {
            const isSelected = selectedButtonIndex === b.index;
            return (
              <button
                key={b.id}
                type="button"
                onClick={() => handleHotspotClick(b.index)}
                className={`text-left px-3 py-2 rounded-lg border text-xs transition-colors ${
                  isSelected
                    ? 'bg-amber-500/15 border-amber-500 text-zinc-900 dark:text-amber-100'
                    : 'bg-white dark:bg-[#16191F] border-zinc-200 dark:border-white/10 text-zinc-700 dark:text-zinc-300'
                }`}
              >
                <div className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                  {b.index + 1}. {language === 'en' ? b.defaultLabelEn : b.defaultLabelZh}
                </div>
                <div className="font-semibold truncate">
                  {language === 'en' ? b.labelEn : b.labelZh}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
