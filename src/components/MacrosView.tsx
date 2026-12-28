import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Circle,
  Plus,
  RotateCcw,
  Square,
  Trash2,
  Zap,
} from 'lucide-react';
import { getTranslations } from '../data/i18n';
import {
  buildRapidfireMacro,
  calculateMacroCps,
  cpsToBalancedDelays,
  encodeMacroFlashPreview,
  formatHexPacket,
  getNextSelectedMacroAfterDelete,
  MACRO_BIND_VALUE,
  resolveRecordedDelay,
  sanitizeMacroName,
} from '../lib/protocol';
import type {
  DriverProfile,
  Language,
  MacroDefinition,
  MacroLoopType,
  MacroStep,
} from '../types/driver';

type MacrosViewProps = {
  profile: DriverProfile;
  language: Language;
  onUpdateMacros: (macros: MacroDefinition[]) => void;
  onAssignMacroToButton: (buttonIndex: number, macro: MacroDefinition) => void;
};

export function MacrosView({
  profile,
  language,
  onUpdateMacros,
  onAssignMacroToButton,
}: MacrosViewProps) {
  const t = getTranslations(language);
  const [selectedId, setSelectedId] = useState<string | null>(
    profile.macros[0]?.id ?? null
  );
  const [isRecording, setIsRecording] = useState(false);
  const [delayMode, setDelayMode] = useState<'record' | 'default' | 'min'>('min');
  const [defaultDelayMs, setDefaultDelayMs] = useState(20);
  const [minDelayMs, setMinDelayMs] = useState(25);

  // Live Rapidfire tester state
  const [testFiring, setTestFiring] = useState(false);
  const [testClicks, setTestClicks] = useState(0);
  const [testStartTs, setTestStartTs] = useState<number | null>(null);
  const [testMeasuredCps, setTestMeasuredCps] = useState(0);
  const lastRecordTsRef = useRef<number | null>(null);
  const testTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const selectedMacro =
    profile.macros.find((m) => m.id === selectedId) ?? profile.macros[0] ?? null;

  useEffect(() => {
    if (selectedMacro && selectedMacro.id !== selectedId) {
      setSelectedId(selectedMacro.id);
    }
  }, [selectedMacro, selectedId]);

  const effectiveCps = selectedMacro ? calculateMacroCps(selectedMacro) : 0;

  // Derived press & release delay for Rapidfire Builder
  const firstDelay = Number(
    selectedMacro?.steps.find((s) => s.type === 'Delay')?.code ?? 24
  );
  const secondDelay = Number(
    selectedMacro?.steps.filter((s) => s.type === 'Delay')[1]?.code ?? 26
  );

  // Live keyboard recording (uses fixed resolveRecordedDelay!)
  useEffect(() => {
    if (!isRecording || !selectedMacro) return;
    lastRecordTsRef.current = Date.now();

    const appendStep = (step: Omit<MacroStep, 'id'>) => {
      const now = Date.now();
      const newSteps: MacroStep[] = [];
      if (lastRecordTsRef.current !== null) {
        const elapsed = now - lastRecordTsRef.current;
        if (elapsed > 0) {
          const delayMs = resolveRecordedDelay(
            elapsed,
            delayMode,
            defaultDelayMs,
            minDelayMs
          );
          newSteps.push({
            id: `st-${now}-d`,
            type: 'Delay',
            code: String(delayMs),
            label: `${delayMs} ms`,
          });
        }
      }
      lastRecordTsRef.current = now;
      newSteps.push({ ...step, id: `st-${now}-${Math.random().toString(36).slice(2, 6)}` });

      onUpdateMacros(
        profile.macros.map((m) =>
          m.id === selectedMacro.id
            ? { ...m, steps: [...m.steps, ...newSteps], updatedAt: Date.now() }
            : m
        )
      );
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      appendStep({ type: 'KeyDown', code: e.code, label: e.key === ' ' ? 'Space' : e.key });
    };
    const onKeyUp = (e: KeyboardEvent) => {
      appendStep({ type: 'KeyUp', code: e.code, label: e.key === ' ' ? 'Space' : e.key });
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [isRecording, selectedMacro, delayMode, defaultDelayMs, minDelayMs, profile.macros, onUpdateMacros]);

  // Live Rapidfire tester interval
  useEffect(() => {
    if (!testFiring || !selectedMacro) {
      if (testTimerRef.current) {
        clearInterval(testTimerRef.current);
        testTimerRef.current = null;
      }
      return;
    }
    const target = Math.max(2, Math.min(50, effectiveCps || 20));
    const intervalMs = Math.max(20, Math.round(1000 / target));
    const start = Date.now();
    setTestStartTs(start);
    setTestClicks((c) => c + 1);
    let localCount = 1;

    testTimerRef.current = setInterval(() => {
      localCount += 1;
      setTestClicks((c) => c + 1);
      const elapsedSec = Math.max(0.05, (Date.now() - start) / 1000);
      setTestMeasuredCps(Math.round((localCount / elapsedSec) * 10) / 10);
      if (selectedMacro.loopType === '0' && localCount >= selectedMacro.cycles) {
        setTestFiring(false);
      }
    }, intervalMs);

    return () => {
      if (testTimerRef.current) {
        clearInterval(testTimerRef.current);
        testTimerRef.current = null;
      }
    };
  }, [testFiring, selectedMacro, effectiveCps]);

  const stopTestFire = () => {
    setTestFiring(false);
    if (testStartTs) {
      setTestStartTs(null);
    }
  };

  const handleCreateRapidfire = () => {
    const id = `macro-rf-${Date.now()}`;
    const name = sanitizeMacroName(
      'Rapidfire 20 CPS',
      profile.macros.map((m) => m.name)
    );
    const created = buildRapidfireMacro({
      id,
      name,
      pressMs: 24,
      releaseMs: 26,
      loopType: '1',
      cycles: 1,
    });
    onUpdateMacros([...profile.macros, created]);
    setSelectedId(created.id);
  };

  const handleCreateCustom = () => {
    const id = `macro-${Date.now()}`;
    const name = sanitizeMacroName(
      'Custom Macro',
      profile.macros.map((m) => m.name)
    );
    const created: MacroDefinition = {
      id,
      name,
      loopType: '0',
      cycles: 1,
      steps: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    onUpdateMacros([...profile.macros, created]);
    setSelectedId(created.id);
  };

  const handleDeleteMacro = (id: string) => {
    const nextId = getNextSelectedMacroAfterDelete(profile.macros, id, selectedId);
    onUpdateMacros(profile.macros.filter((m) => m.id !== id));
    setSelectedId(nextId);
  };

  const updateSelected = (patch: Partial<MacroDefinition>) => {
    if (!selectedMacro) return;
    onUpdateMacros(
      profile.macros.map((m) =>
        m.id === selectedMacro.id ? { ...m, ...patch, updatedAt: Date.now() } : m
      )
    );
  };

  const applyRapidfireDelays = (pressMs: number, releaseMs: number) => {
    if (!selectedMacro) return;
    const updated = buildRapidfireMacro({
      id: selectedMacro.id,
      name: selectedMacro.name,
      pressMs,
      releaseMs,
      loopType: selectedMacro.loopType,
      cycles: selectedMacro.cycles,
    });
    updateSelected({
      isRapidfirePreset: true,
      targetCps: updated.targetCps,
      steps: updated.steps,
    });
  };

  const handleCpsSlider = (targetCps: number) => {
    const { pressMs, releaseMs } = cpsToBalancedDelays(targetCps);
    applyRapidfireDelays(pressMs, releaseMs);
  };

  const addQuickStep = (type: 'left' | 'right' | 'middle' | 'delay') => {
    if (!selectedMacro) return;
    const stamp = Date.now();
    let newSteps: MacroStep[] = [];
    if (type === 'delay') {
      newSteps = [{ id: `d-${stamp}`, type: 'Delay', code: '20', label: '20 ms' }];
    } else {
      const code = type === 'left' ? '0' : type === 'middle' ? '1' : '2';
      const label =
        type === 'left' ? 'Left Click' : type === 'middle' ? 'Middle Click' : 'Right Click';
      newSteps = [
        { id: `md-${stamp}`, type: 'MouseDown', code, label },
        { id: `dl-${stamp}`, type: 'Delay', code: '20', label: '20 ms' },
        { id: `mu-${stamp}`, type: 'MouseUp', code, label },
      ];
    }
    updateSelected({ steps: [...selectedMacro.steps, ...newSteps] });
  };

  const removeStep = (stepId: string) => {
    if (!selectedMacro) return;
    updateSelected({ steps: selectedMacro.steps.filter((s) => s.id !== stepId) });
  };

  const updateStepDelay = (stepId: string, ms: number) => {
    if (!selectedMacro) return;
    const safeMs = Math.max(2, Math.min(32766, Math.round(ms) || 2));
    updateSelected({
      steps: selectedMacro.steps.map((s) =>
        s.id === stepId ? { ...s, code: String(safeMs), label: `${safeMs} ms` } : s
      ),
    });
  };

  const flashPreview = selectedMacro ? encodeMacroFlashPreview(selectedMacro) : new Uint8Array();
  const sideForwardAssigned =
    selectedMacro &&
    profile.buttons.some(
      (b) => b.index === 3 && b.value === MACRO_BIND_VALUE && b.macroId === selectedMacro.id
    );
  const sideBackAssigned =
    selectedMacro &&
    profile.buttons.some(
      (b) => b.index === 4 && b.value === MACRO_BIND_VALUE && b.macroId === selectedMacro.id
    );

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
            {t.macros.title}
          </h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400 max-w-2xl">
            {t.macros.description}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCreateRapidfire}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <Zap size={14} />
            <span>{t.macros.newRapidfire}</span>
          </button>
          <button
            type="button"
            onClick={handleCreateCustom}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-zinc-300 dark:border-white/15 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-white/5 text-xs font-medium transition-colors whitespace-nowrap shrink-0"
          >
            <Plus size={14} />
            <span>{t.macros.newMacro}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Saved Macro List */}
        <aside className="lg:col-span-4 bg-white dark:bg-[#14171C] border border-zinc-200 dark:border-white/8 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between pb-3 border-b border-zinc-200 dark:border-white/8">
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
              {t.macros.listTitle}
            </h2>
            <span className="font-mono text-xs text-zinc-400 tabular-nums">
              {profile.macros.length}
            </span>
          </div>

          {profile.macros.length === 0 ? (
            <div className="py-8 text-center text-xs text-zinc-500 dark:text-zinc-400">
              {t.macros.emptyList}
            </div>
          ) : (
            <div className="space-y-2">
              {profile.macros.map((m) => {
                const isSelected = selectedMacro?.id === m.id;
                const boundButtons = profile.buttons.filter(
                  (b) => b.value === MACRO_BIND_VALUE && b.macroId === m.id
                );
                const cps = calculateMacroCps(m);
                return (
                  <div
                    key={m.id}
                    className={`flex items-center justify-between gap-2 p-3 rounded-xl border transition-colors ${
                      isSelected
                        ? 'bg-amber-500/12 border-amber-500'
                        : 'bg-zinc-50 dark:bg-[#1A1E25] border-zinc-200 dark:border-white/8 hover:border-amber-500/40'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setIsRecording(false);
                        setSelectedId(m.id);
                      }}
                      className="flex-1 text-left min-w-0"
                    >
                      <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                        {m.name}
                      </div>
                      <div className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400 font-mono tabular-nums truncate">
                        {m.steps.length} {t.macros.stepCount}
                        {cps > 0 ? ` · ${cps} CPS` : ''}
                        {boundButtons.length > 0
                          ? ` · ${boundButtons.map((b) => `#${b.index + 1}`).join(',')}`
                          : ''}
                      </div>
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete macro ${m.name}`}
                      onClick={() => handleDeleteMacro(m.id)}
                      className="p-1.5 rounded-md text-zinc-400 hover:text-red-500 hover:bg-red-500/10 transition-colors shrink-0"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </aside>

        {/* Right: Active Macro Studio */}
        <div className="lg:col-span-8 space-y-6">
          {!selectedMacro ? (
            <div className="bg-white dark:bg-[#14171C] border border-zinc-200 dark:border-white/8 rounded-2xl p-10 text-center space-y-4">
              <p className="text-sm text-zinc-500 dark:text-zinc-400">{t.macros.emptyList}</p>
              <button
                type="button"
                onClick={handleCreateRapidfire}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-500 text-zinc-950 text-xs font-semibold"
              >
                <Zap size={14} />
                <span>{t.macros.newRapidfire}</span>
              </button>
            </div>
          ) : (
            <>
              {/* Macro Identity + Direct Side-Button Assignment (fixes KeySettingsEnabled: false!) */}
              <div className="bg-white dark:bg-[#14171C] border border-zinc-200 dark:border-white/8 rounded-2xl p-5 sm:p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                  <div className="flex-1 min-w-0">
                    <label htmlFor="macro-name" className="block text-xs text-zinc-500 dark:text-zinc-400 mb-1">
                      {t.macros.rename}
                    </label>
                    <input
                      id="macro-name"
                      type="text"
                      value={selectedMacro.name}
                      onChange={(e) => updateSelected({ name: e.target.value })}
                      className="w-full px-3.5 py-2 rounded-lg bg-zinc-50 dark:bg-[#0D0F12] border border-zinc-200 dark:border-white/12 text-sm font-semibold text-zinc-900 dark:text-zinc-50 focus:outline-none focus:border-amber-500"
                    />
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-xs text-zinc-500 dark:text-zinc-400">Effective Speed</div>
                    <div className="font-mono text-xl font-bold text-amber-600 dark:text-amber-400 tabular-nums">
                      {effectiveCps > 0 ? `${effectiveCps} CPS` : '—'}
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-zinc-200 dark:border-white/8 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <span className="text-xs font-medium text-zinc-600 dark:text-zinc-300">
                    {t.macros.assignTarget}
                  </span>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => onAssignMacroToButton(3, selectedMacro)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        sideForwardAssigned
                          ? 'bg-amber-500 border-amber-500 text-zinc-950'
                          : 'bg-zinc-50 dark:bg-[#1A1E25] border-zinc-200 dark:border-white/12 text-zinc-800 dark:text-zinc-200 hover:border-amber-500'
                      }`}
                    >
                      {sideForwardAssigned && <Check size={13} />}
                      <span>Key 4 · Side Forward</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onAssignMacroToButton(4, selectedMacro)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        sideBackAssigned
                          ? 'bg-amber-500 border-amber-500 text-zinc-950'
                          : 'bg-zinc-50 dark:bg-[#1A1E25] border-zinc-200 dark:border-white/12 text-zinc-800 dark:text-zinc-200 hover:border-amber-500'
                      }`}
                    >
                      {sideBackAssigned && <Check size={13} />}
                      <span>Key 5 · Side Back</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Rapidfire Builder & Live Tester */}
              <div className="bg-white dark:bg-[#14171C] border border-zinc-200 dark:border-white/8 rounded-2xl p-5 sm:p-6 space-y-6">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Zap size={16} className="text-amber-500" />
                    <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
                      {t.macros.rapidfireBuilder}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => applyRapidfireDelays(24, 26)}
                    className="text-xs font-medium text-amber-600 dark:text-amber-400 hover:underline whitespace-nowrap shrink-0"
                  >
                    Apply 20 CPS Preset
                  </button>
                </div>

                <div className="space-y-4">
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label htmlFor="rf-cps" className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                        {t.macros.targetCps}
                      </label>
                      <span className="font-mono text-xs font-semibold text-amber-600 dark:text-amber-400 tabular-nums">
                        {Math.max(2, Math.min(50, Math.round(effectiveCps || 20)))} CPS
                      </span>
                    </div>
                    <input
                      id="rf-cps"
                      type="range"
                      min={2}
                      max={40}
                      step={1}
                      value={Math.max(2, Math.min(40, Math.round(effectiveCps || 20)))}
                      onChange={(e) => handleCpsSlider(Number(e.target.value))}
                      className="w-full db40-slider bg-zinc-200 dark:bg-zinc-700"
                    />
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    <div>
                      <label htmlFor="rf-press" className="block text-xs text-zinc-500 dark:text-zinc-400 mb-1">
                        {t.macros.pressDelay}
                      </label>
                      <input
                        id="rf-press"
                        type="number"
                        min={4}
                        max={500}
                        value={firstDelay}
                        onChange={(e) =>
                          applyRapidfireDelays(Number(e.target.value) || 10, secondDelay || 10)
                        }
                        className="w-full px-3 py-2 rounded-lg bg-zinc-50 dark:bg-[#0D0F12] border border-zinc-200 dark:border-white/12 font-mono text-xs text-zinc-900 dark:text-zinc-100 tabular-nums"
                      />
                    </div>
                    <div>
                      <label htmlFor="rf-release" className="block text-xs text-zinc-500 dark:text-zinc-400 mb-1">
                        {t.macros.releaseDelay}
                      </label>
                      <input
                        id="rf-release"
                        type="number"
                        min={4}
                        max={500}
                        value={secondDelay}
                        onChange={(e) =>
                          applyRapidfireDelays(firstDelay || 10, Number(e.target.value) || 10)
                        }
                        className="w-full px-3 py-2 rounded-lg bg-zinc-50 dark:bg-[#0D0F12] border border-zinc-200 dark:border-white/12 font-mono text-xs text-zinc-900 dark:text-zinc-100 tabular-nums"
                      />
                    </div>
                    <div className="col-span-2">
                      <label htmlFor="rf-loop" className="block text-xs text-zinc-500 dark:text-zinc-400 mb-1">
                        {t.macros.loopMode}
                      </label>
                      <select
                        id="rf-loop"
                        value={selectedMacro.loopType}
                        onChange={(e) =>
                          updateSelected({ loopType: e.target.value as MacroLoopType })
                        }
                        className="w-full px-3 py-2 rounded-lg bg-zinc-50 dark:bg-[#0D0F12] border border-zinc-200 dark:border-white/12 text-xs text-zinc-900 dark:text-zinc-100"
                      >
                        <option value="1">{t.macros.loopHold}</option>
                        <option value="2">{t.macros.loopToggle}</option>
                        <option value="0">{t.macros.loopBurst}</option>
                      </select>
                    </div>
                  </div>

                  {selectedMacro.loopType === '0' && (
                    <div className="max-w-[180px]">
                      <label htmlFor="rf-cycles" className="block text-xs text-zinc-500 dark:text-zinc-400 mb-1">
                        {t.macros.cycles}
                      </label>
                      <input
                        id="rf-cycles"
                        type="number"
                        min={1}
                        max={255}
                        value={selectedMacro.cycles}
                        onChange={(e) =>
                          updateSelected({
                            cycles: Math.max(1, Math.min(255, Number(e.target.value) || 1)),
                          })
                        }
                        className="w-full px-3 py-2 rounded-lg bg-zinc-50 dark:bg-[#0D0F12] border border-zinc-200 dark:border-white/12 font-mono text-xs text-zinc-900 dark:text-zinc-100 tabular-nums"
                      />
                    </div>
                  )}
                </div>

                {/* Live Rapidfire Test Pad */}
                <div className="pt-5 border-t border-zinc-200 dark:border-white/8 flex flex-col sm:flex-row items-stretch gap-4">
                  <button
                    type="button"
                    onMouseDown={() => {
                      if (selectedMacro.loopType === '2') {
                        setTestFiring((f) => !f);
                      } else {
                        setTestFiring(true);
                      }
                    }}
                    onMouseUp={() => {
                      if (selectedMacro.loopType !== '2') stopTestFire();
                    }}
                    onMouseLeave={() => {
                      if (selectedMacro.loopType !== '2') stopTestFire();
                    }}
                    onTouchStart={() => {
                      if (selectedMacro.loopType === '2') setTestFiring((f) => !f);
                      else setTestFiring(true);
                    }}
                    onTouchEnd={() => {
                      if (selectedMacro.loopType !== '2') stopTestFire();
                    }}
                    className={`flex-1 py-5 px-4 rounded-xl border text-center transition-all select-none ${
                      testFiring
                        ? 'bg-amber-500 border-amber-400 text-zinc-950 font-bold'
                        : 'bg-zinc-50 dark:bg-[#0D0F12] border-zinc-300 dark:border-white/12 text-zinc-700 dark:text-zinc-200 hover:border-amber-500/60'
                    }`}
                  >
                    <div className="text-xs font-semibold">{t.macros.testPadTitle}</div>
                    <div className="mt-1 text-[11px] opacity-80">
                      {testFiring
                        ? t.macros.testPadActive
                        : selectedMacro.loopType === '2'
                        ? t.macros.testPadToggle
                        : t.macros.testPadIdle}
                    </div>
                  </button>

                  <div className="sm:w-48 flex flex-col justify-between gap-2 bg-zinc-50 dark:bg-[#0D0F12] border border-zinc-200 dark:border-white/8 rounded-xl p-4">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-zinc-500 dark:text-zinc-400">{t.macros.clicksFired}</span>
                      <span data-testid="test-clicks" className="font-mono font-semibold text-zinc-900 dark:text-zinc-50 tabular-nums">
                        {testClicks}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-zinc-500 dark:text-zinc-400">{t.macros.measuredCps}</span>
                      <span className="font-mono font-semibold text-amber-600 dark:text-amber-400 tabular-nums">
                        {testMeasuredCps.toFixed(1)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setTestClicks(0);
                        setTestMeasuredCps(0);
                        setTestFiring(false);
                      }}
                      className="inline-flex items-center justify-center gap-1.5 text-[11px] font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 pt-1"
                    >
                      <RotateCcw size={12} />
                      <span>{t.macros.clearTest}</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Recorder & Step Timeline */}
              <div className="bg-white dark:bg-[#14171C] border border-zinc-200 dark:border-white/8 rounded-2xl p-5 sm:p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
                    {t.macros.recorderTitle}
                  </h2>

                  <button
                    type="button"
                    onClick={() => setIsRecording((r) => !r)}
                    className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      isRecording
                        ? 'bg-red-500 text-white hover:bg-red-400'
                        : 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950 hover:opacity-90'
                    }`}
                  >
                    {isRecording ? <Square size={12} fill="currentColor" /> : <Circle size={12} fill="currentColor" />}
                    <span>{isRecording ? t.macros.stopRecord : t.macros.startRecord}</span>
                  </button>
                </div>

                {/* Fixed Delay Recording Mode controls */}
                <div className="flex flex-wrap items-center gap-4 text-xs pb-4 border-b border-zinc-200 dark:border-white/8">
                  <label className="inline-flex items-center gap-1.5 text-zinc-700 dark:text-zinc-300">
                    <input
                      type="radio"
                      name="delay-mode"
                      checked={delayMode === 'record'}
                      onChange={() => setDelayMode('record')}
                      className="accent-amber-500"
                    />
                    <span>{t.macros.delayRecord}</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 text-zinc-700 dark:text-zinc-300">
                    <input
                      type="radio"
                      name="delay-mode"
                      checked={delayMode === 'default'}
                      onChange={() => setDelayMode('default')}
                      className="accent-amber-500"
                    />
                    <span>{t.macros.delayDefault}</span>
                    <input
                      type="number"
                      aria-label="Default delay milliseconds"
                      min={2}
                      max={5000}
                      value={defaultDelayMs}
                      onChange={(e) => setDefaultDelayMs(Number(e.target.value) || 10)}
                      className="w-16 px-2 py-1 rounded bg-zinc-100 dark:bg-[#0D0F12] border border-zinc-200 dark:border-white/10 font-mono text-[11px] tabular-nums"
                    />
                    <span className="text-zinc-400">ms</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 text-zinc-700 dark:text-zinc-300">
                    <input
                      type="radio"
                      name="delay-mode"
                      checked={delayMode === 'min'}
                      onChange={() => setDelayMode('min')}
                      className="accent-amber-500"
                    />
                    <span>{t.macros.delayMin}</span>
                    <input
                      type="number"
                      aria-label="Minimum delay milliseconds"
                      min={2}
                      max={5000}
                      value={minDelayMs}
                      onChange={(e) => setMinDelayMs(Number(e.target.value) || 10)}
                      className="w-16 px-2 py-1 rounded bg-zinc-100 dark:bg-[#0D0F12] border border-zinc-200 dark:border-white/10 font-mono text-[11px] tabular-nums"
                    />
                    <span className="text-zinc-400">ms</span>
                  </label>
                </div>

                {/* Quick insert step toolbar */}
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => addQuickStep('left')}
                    className="px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-white/10 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/5"
                  >
                    {t.macros.addLeftClick}
                  </button>
                  <button
                    type="button"
                    onClick={() => addQuickStep('right')}
                    className="px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-white/10 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/5"
                  >
                    {t.macros.addRightClick}
                  </button>
                  <button
                    type="button"
                    onClick={() => addQuickStep('middle')}
                    className="px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-white/10 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/5"
                  >
                    {t.macros.addMiddleClick}
                  </button>
                  <button
                    type="button"
                    onClick={() => addQuickStep('delay')}
                    className="px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-white/10 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/5"
                  >
                    {t.macros.addDelay}
                  </button>
                </div>

                {/* Step rows */}
                <div className="divide-y divide-zinc-200 dark:divide-white/8 max-h-[240px] overflow-y-auto">
                  {selectedMacro.steps.length === 0 ? (
                    <div className="py-6 text-center text-xs text-zinc-500 dark:text-zinc-400">
                      Press Start Recording and type keys, or insert mouse clicks above.
                    </div>
                  ) : (
                    selectedMacro.steps.map((step, i) => (
                      <div
                        key={step.id}
                        className="flex items-center justify-between gap-3 py-2 text-xs"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="font-mono text-zinc-400 w-6 tabular-nums">
                            {String(i + 1).padStart(2, '0')}
                          </span>
                          <span
                            className={`font-semibold w-24 shrink-0 ${
                              step.type === 'Delay'
                                ? 'text-zinc-500 dark:text-zinc-400'
                                : step.type.endsWith('Down')
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'text-zinc-700 dark:text-zinc-300'
                            }`}
                          >
                            {step.type}
                          </span>
                          {step.type === 'Delay' ? (
                            <div className="flex items-center gap-1.5">
                              <input
                                type="number"
                                aria-label={`Step ${i + 1} delay ms`}
                                min={2}
                                max={32766}
                                value={Number(step.code) || 2}
                                onChange={(e) => updateStepDelay(step.id, Number(e.target.value))}
                                className="w-20 px-2 py-1 rounded bg-zinc-100 dark:bg-[#0D0F12] border border-zinc-200 dark:border-white/10 font-mono tabular-nums"
                              />
                              <span className="text-zinc-400">ms</span>
                            </div>
                          ) : (
                            <span className="font-mono text-zinc-800 dark:text-zinc-200 truncate">
                              {step.label}
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          aria-label={`Remove step ${i + 1}`}
                          onClick={() => removeStep(step.id)}
                          className="p-1 text-zinc-400 hover:text-red-500 transition-colors shrink-0"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    ))
                  )}
                </div>

                {/* Encoded Flash bytes preview */}
                <div className="pt-4 border-t border-zinc-200 dark:border-white/8 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] text-zinc-500 dark:text-zinc-400">
                    <span>{t.macros.flashBytes}</span>
                    <span className="font-mono tabular-nums">{flashPreview.length} bytes</span>
                  </div>
                  <div className="font-mono text-[11px] p-2.5 rounded-lg bg-zinc-100 dark:bg-[#0D0F12] text-zinc-700 dark:text-amber-300 overflow-x-auto tabular-nums">
                    {formatHexPacket(flashPreview, 24)}
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
