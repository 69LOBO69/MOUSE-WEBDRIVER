import { useState } from 'react';
import { AlertTriangle, Check, RotateCcw, Zap } from 'lucide-react';
import { createDefaultButtons, KEY_FUNCTION_OPTIONS } from '../data/db40Spec';
import { getTranslations } from '../data/i18n';
import { canRemapButton, MACRO_BIND_VALUE } from '../lib/protocol';
import type {
  ButtonFunctionCategory,
  ConnectionMode,
  DriverProfile,
  Language,
} from '../types/driver';
import { MouseVisualizer } from './MouseVisualizer';

type KeysViewProps = {
  profile: DriverProfile;
  language: Language;
  selectedButtonIndex: number;
  onSelectButton: (idx: number) => void;
  onUpdateButton: (
    index: number,
    patch: {
      value: string;
      labelEn: string;
      labelZh: string;
      category: ButtonFunctionCategory;
      macroId?: string;
    }
  ) => void;
  onChangeConnectionMode: (mode: ConnectionMode) => void;
  onQuickAssignRapidfire: () => void;
  onNavigateToMacros: () => void;
};

const CATEGORIES: ButtonFunctionCategory[] = ['mouse', 'macro', 'dpi', 'media', 'shortcut', 'disable'];

export function KeysView({
  profile,
  language,
  selectedButtonIndex,
  onSelectButton,
  onUpdateButton,
  onChangeConnectionMode,
  onQuickAssignRapidfire,
  onNavigateToMacros,
}: KeysViewProps) {
  const t = getTranslations(language);
  const [activeCategory, setActiveCategory] = useState<ButtonFunctionCategory>('mouse');
  const [guardError, setGuardError] = useState<string | null>(null);

  const selectedBtn =
    profile.buttons.find((b) => b.index === selectedButtonIndex) ?? profile.buttons[3] ?? profile.buttons[0];

  const sideForwardBtn = profile.buttons.find((b) => b.index === 3);
  const isSideForwardRapidfire =
    sideForwardBtn?.value === MACRO_BIND_VALUE || sideForwardBtn?.value === '0x4185';

  const handleAssignOption = (
    value: string,
    labelEn: string,
    labelZh: string,
    category: ButtonFunctionCategory,
    macroId?: string
  ) => {
    const check = canRemapButton(profile.buttons, selectedBtn.index, value);
    if (!check.allowed) {
      setGuardError(t.keys.mustKeepLeftClick);
      return;
    }
    setGuardError(null);
    onUpdateButton(selectedBtn.index, { value, labelEn, labelZh, category, macroId });
  };

  const handleResetSelected = () => {
    const defaults = createDefaultButtons();
    const def = defaults.find((d) => d.index === selectedBtn.index);
    if (!def) return;
    setGuardError(null);
    onUpdateButton(selectedBtn.index, {
      value: def.value,
      labelEn: def.labelEn,
      labelZh: def.labelZh,
      category: def.category,
      macroId: undefined,
    });
  };

  const filteredOptions = KEY_FUNCTION_OPTIONS.filter((o) => o.category === activeCategory);

  return (
    <div className="space-y-8">
      {/* Header row */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
            {t.keys.title}
          </h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400 max-w-2xl">
            {t.keys.description}
          </p>
        </div>

        {/* Connection mode segmented toggle */}
        <div
          role="group"
          aria-label={t.keys.connectionMode}
          className="grid grid-cols-3 md:inline-flex items-center p-1 rounded-lg bg-zinc-200/80 dark:bg-[#16191F] border border-zinc-200 dark:border-white/10 shrink-0 w-full md:w-auto"
        >
          {(['usb', 'wireless24', 'bluetooth'] as ConnectionMode[]).map((mode) => {
            const active = profile.connectionMode === mode;
            return (
              <button
                key={mode}
                type="button"
                onClick={() => onChangeConnectionMode(mode)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 text-center ${
                  active
                    ? 'bg-white dark:bg-[#262B35] text-zinc-900 dark:text-zinc-50 shadow-sm'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
                }`}
              >
                {t.topbar[mode]}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main 2-column hardware studio */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Interactive DB40 Mouse Preview */}
        <div className="lg:col-span-7 bg-white dark:bg-[#14171C] border border-zinc-200 dark:border-white/8 rounded-2xl p-6 sm:p-8 flex flex-col items-center">
          <MouseVisualizer
            buttons={profile.buttons}
            selectedButtonIndex={selectedBtn.index}
            onSelectButton={(idx) => {
              setGuardError(null);
              onSelectButton(idx);
            }}
            lighting={profile.lighting}
            language={language}
          />

          {/* Quiet hardware spec footer row */}
          <div className="mt-6 pt-5 border-t border-zinc-200 dark:border-white/8 w-full flex flex-wrap items-center justify-between gap-3 text-xs text-zinc-500 dark:text-zinc-400">
            <span>
              Model 0x00710199 · {profile.activeDpiLevel} DPI Stage (
              <span className="font-mono tabular-nums text-zinc-800 dark:text-zinc-200">
                {profile.dpiStages.find((s) => s.level === profile.activeDpiLevel)?.dpi ?? 1600}
              </span>
              )
            </span>
            <span className="font-mono tabular-nums">
              {profile.connectionMode === 'bluetooth'
                ? '133 Hz'
                : `${
                    profile.connectionMode === 'usb'
                      ? profile.usbPollingRate
                      : profile.wirelessPollingRate
                  } Hz`}
            </span>
          </div>
        </div>

        {/* Right: Quick Rapidfire action + Key Function Assignment */}
        <div className="lg:col-span-5 space-y-6">
          {/* Direct 1-click Rapidfire shortcut addressing user's #3 request */}
          <div className="bg-amber-500/8 dark:bg-amber-500/10 border border-amber-500/30 rounded-2xl p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-sm font-semibold text-zinc-900 dark:text-amber-200">
                  <Zap size={16} className="text-amber-500 shrink-0" />
                  <span>{t.keys.quickRapidfire}</span>
                </div>
                <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">
                  {t.keys.quickRapidfireDesc}
                </p>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onQuickAssignRapidfire}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                {isSideForwardRapidfire ? <Check size={14} /> : <Zap size={14} />}
                <span>{isSideForwardRapidfire ? t.keys.assignedBadge : t.keys.assignBtn}</span>
              </button>
              <button
                type="button"
                onClick={onNavigateToMacros}
                className="text-xs font-medium text-amber-700 dark:text-amber-300 hover:underline whitespace-nowrap shrink-0"
              >
                {language === 'en' ? 'Customize CPS →' : '调整连发射速 →'}
              </button>
            </div>
          </div>

          {/* Remap Panel */}
          <div className="bg-white dark:bg-[#14171C] border border-zinc-200 dark:border-white/8 rounded-2xl p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3 pb-4 border-b border-zinc-200 dark:border-white/8">
              <div className="min-w-0">
                <div className="text-xs text-zinc-500 dark:text-zinc-400">
                  {t.keys.selectedButton} · #{selectedBtn.index + 1}
                </div>
                <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-50 truncate">
                  {language === 'en' ? selectedBtn.defaultLabelEn : selectedBtn.defaultLabelZh}
                </h2>
              </div>
              <button
                type="button"
                onClick={handleResetSelected}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-white/10 text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/5 transition-colors whitespace-nowrap shrink-0"
              >
                <RotateCcw size={13} />
                <span>{t.keys.resetButton}</span>
              </button>
            </div>

            {guardError && (
              <div
                role="alert"
                className="mt-4 flex items-center gap-2 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-700 dark:text-red-300"
              >
                <AlertTriangle size={14} className="shrink-0" />
                <span>{guardError}</span>
              </div>
            )}

            {/* Category tabs */}
            <div className="mt-4 flex items-center gap-1 overflow-x-auto pb-1">
              {CATEGORIES.map((cat) => {
                const active = activeCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setActiveCategory(cat)}
                    className={`px-2.5 py-1.5 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-zinc-900 text-white dark:bg-amber-500 dark:text-zinc-950'
                        : 'bg-zinc-100 text-zinc-600 hover:text-zinc-900 dark:bg-white/5 dark:text-zinc-400 dark:hover:text-zinc-100'
                    }`}
                  >
                    {t.keys.categories[cat]}
                  </button>
                );
              })}
            </div>

            {/* Assignment options */}
            <div className="mt-4 space-y-2 max-h-[300px] overflow-y-auto pr-1">
              {activeCategory === 'macro' ? (
                profile.macros.length === 0 ? (
                  <div className="py-6 text-center space-y-3">
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">{t.keys.noMacros}</p>
                    <button
                      type="button"
                      onClick={onNavigateToMacros}
                      className="px-3 py-1.5 rounded-lg bg-amber-500 text-zinc-950 text-xs font-semibold"
                    >
                      {t.macros.newRapidfire}
                    </button>
                  </div>
                ) : (
                  profile.macros.map((m) => {
                    const isAssigned =
                      selectedBtn.value === MACRO_BIND_VALUE && selectedBtn.macroId === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() =>
                          handleAssignOption(MACRO_BIND_VALUE, m.name, m.name, 'macro', m.id)
                        }
                        className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg border text-left transition-colors ${
                          isAssigned
                            ? 'bg-amber-500/12 border-amber-500 text-zinc-900 dark:text-amber-100'
                            : 'bg-zinc-50 dark:bg-[#1A1E25] border-zinc-200 dark:border-white/8 text-zinc-800 dark:text-zinc-200 hover:border-amber-500/50'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-semibold truncate">{m.name}</div>
                          <div className="text-[11px] text-zinc-500 dark:text-zinc-400 font-mono tabular-nums">
                            {m.steps.length} {t.macros.stepCount} ·{' '}
                            {m.loopType === '1'
                              ? 'Hold'
                              : m.loopType === '2'
                              ? 'Toggle'
                              : `${m.cycles}x`}
                          </div>
                        </div>
                        {isAssigned && <Check size={14} className="text-amber-500 shrink-0" />}
                      </button>
                    );
                  })
                )
              ) : (
                filteredOptions.map((opt) => {
                  const isAssigned = selectedBtn.value === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() =>
                        handleAssignOption(opt.value, opt.labelEn, opt.labelZh, opt.category)
                      }
                      className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg border text-left transition-colors ${
                        isAssigned
                          ? 'bg-amber-500/12 border-amber-500 text-zinc-900 dark:text-amber-100'
                          : 'bg-zinc-50 dark:bg-[#1A1E25] border-zinc-200 dark:border-white/8 text-zinc-800 dark:text-zinc-200 hover:border-amber-500/50'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold">
                          {language === 'en' ? opt.labelEn : opt.labelZh}
                        </div>
                        {(opt.descEn || opt.descZh) && (
                          <div className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                            {language === 'en' ? opt.descEn : opt.descZh}
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono text-[11px] text-zinc-400">{opt.value}</span>
                        {isAssigned && <Check size={14} className="text-amber-500" />}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
