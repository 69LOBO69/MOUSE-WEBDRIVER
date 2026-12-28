import { useCallback, useEffect, useState } from 'react';
import {
  Bug,
  Check,
  Gauge,
  Menu,
  MousePointerClick,
  Settings,
  SunMedium,
  Usb,
  X,
  Zap,
} from 'lucide-react';
import { AuditView } from './components/AuditView';
import { DpiView } from './components/DpiView';
import { KeysView } from './components/KeysView';
import { LightingView } from './components/LightingView';
import { MacrosView } from './components/MacrosView';
import { SettingsView } from './components/SettingsView';
import { createDefaultProfile } from './data/db40Spec';
import { getTranslations } from './data/i18n';
import {
  connectPhysicalMouse,
  disconnectPhysicalMouse,
  getElectronBridge,
  sendHidReport,
} from './lib/deviceBridge';
import {
  areLEDEffectsEqual,
  buildRapidfireMacro,
  encodeAdvanceSettingsPacket,
  encodeDpiPacket,
  encodeLEDEffectPacket,
  MACRO_BIND_VALUE,
} from './lib/protocol';
import {
  loadPreferences,
  loadProfile,
  savePreferences,
  saveProfile,
} from './lib/storage';
import type {
  AdvanceSettings,
  ButtonFunctionCategory,
  ConnectionMode,
  DeviceConnectionState,
  DriverPreferences,
  DriverProfile,
  HidLogEntry,
  Language,
  LightingEffectConfig,
  MacroDefinition,
  NavTab,
  ThemeMode,
} from './types/driver';

const NAV_ITEMS: Array<{ id: NavTab; icon: typeof MousePointerClick }> = [
  { id: 'keys', icon: MousePointerClick },
  { id: 'lighting', icon: SunMedium },
  { id: 'macros', icon: Zap },
  { id: 'dpi', icon: Gauge },
  { id: 'audit', icon: Bug },
  { id: 'settings', icon: Settings },
];

export default function App() {
  const [prefs, setPrefs] = useState<DriverPreferences>(() => loadPreferences());
  const [profile, setProfile] = useState<DriverProfile>(() => loadProfile());
  const [activeTab, setActiveTab] = useState<NavTab>('keys');
  const [selectedButtonIndex, setSelectedButtonIndex] = useState<number>(3); // Default focus: Side Forward (Key 4)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [hidLog, setHidLog] = useState<HidLogEntry[]>([]);
  const [toast, setToast] = useState<{ kind: 'success' | 'error'; message: string } | null>(null);

  const [device, setDevice] = useState<DeviceConnectionState>(() => ({
    mode: getElectronBridge() ? 'electron' : 'simulated',
    connected: true,
    deviceName: 'Ant Esports DB40',
    modelId: '0x00710199',
    firmwareVersion: '1.902',
    batteryPct: 86,
    charging: false,
    lastError: null,
    lastSyncAt: null,
  }));

  const t = getTranslations(prefs.language);

  // Sync Tailwind v4 `.dark` class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (prefs.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.lang = prefs.language;
    savePreferences(prefs);
  }, [prefs]);

  useEffect(() => {
    saveProfile(profile);
  }, [profile]);

  const showToast = useCallback((kind: 'success' | 'error', message: string) => {
    setToast({ kind, message });
    const timer = setTimeout(() => {
      setToast((curr) => (curr?.message === message ? null : curr));
    }, 3200);
    return () => clearTimeout(timer);
  }, []);

  const appendLog = useCallback((command: string, packet: Uint8Array, note: string) => {
    setHidLog((prev) => [
      {
        id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: Date.now(),
        command,
        bytes: Array.from(packet).slice(0, 16),
        direction: 'TX',
        note,
      },
      ...prev.slice(0, 29),
    ]);
  }, []);

  const dispatchReport = useCallback(
    async (command: string, packet: Uint8Array, note: string) => {
      appendLog(command, packet, note);
      const res = await sendHidReport(0x01, packet);
      if (!res.ok) {
        const msg = res.error || 'Failed to send report to mouse.';
        setDevice((d) => ({ ...d, lastError: msg }));
        showToast('error', msg);
        return false;
      }
      setDevice((d) => ({ ...d, lastError: null, lastSyncAt: Date.now() }));
      return true;
    },
    [appendLog, showToast]
  );

  const handleUpdateLighting = useCallback(
    (patch: Partial<LightingEffectConfig>) => {
      setProfile((prev) => {
        const nextLighting: LightingEffectConfig = { ...prev.lighting, ...patch };
        if (areLEDEffectsEqual(prev.lighting, nextLighting)) {
          return prev;
        }
        const packet = encodeLEDEffectPacket(
          nextLighting,
          prev.connectionMode === 'wireless24'
        );
        void dispatchReport(
          'SetLEDEffect',
          packet,
          `mode=${nextLighting.blMode} br=${nextLighting.brightness} sp=${nextLighting.speed} dir=${nextLighting.blDirection}`
        );
        return { ...prev, lighting: nextLighting };
      });
    },
    [dispatchReport]
  );

  const handleUpdateButton = useCallback(
    (
      index: number,
      patch: {
        value: string;
        labelEn: string;
        labelZh: string;
        category: ButtonFunctionCategory;
        macroId?: string;
      }
    ) => {
      setProfile((prev) => ({
        ...prev,
        buttons: prev.buttons.map((b) =>
          b.index === index
            ? {
                ...b,
                value: patch.value,
                labelEn: patch.labelEn,
                labelZh: patch.labelZh,
                category: patch.category,
                macroId: patch.macroId,
              }
            : b
        ),
      }));
    },
    []
  );

  const handleAssignMacroToButton = useCallback(
    (buttonIndex: number, macro: MacroDefinition) => {
      handleUpdateButton(buttonIndex, {
        value: MACRO_BIND_VALUE,
        labelEn: macro.name,
        labelZh: macro.name,
        category: 'macro',
        macroId: macro.id,
      });
      showToast(
        'success',
        prefs.language === 'en'
          ? `Assigned "${macro.name}" to Key ${buttonIndex + 1}.`
          : `已将“${macro.name}”绑定至按键 ${buttonIndex + 1}。`
      );
    },
    [handleUpdateButton, prefs.language, showToast]
  );

  const handleQuickAssignRapidfire = useCallback(() => {
    let rfMacro = profile.macros.find((m) => m.isRapidfirePreset);
    if (!rfMacro) {
      rfMacro = buildRapidfireMacro({
        id: `macro-rf-${Date.now()}`,
        name: 'Rapidfire (20 CPS)',
        pressMs: 24,
        releaseMs: 26,
        loopType: '1',
        cycles: 1,
      });
      setProfile((prev) => ({
        ...prev,
        macros: [rfMacro!, ...prev.macros],
        buttons: prev.buttons.map((b) =>
          b.index === 3
            ? {
                ...b,
                value: MACRO_BIND_VALUE,
                labelEn: rfMacro!.name,
                labelZh: rfMacro!.name,
                category: 'macro',
                macroId: rfMacro!.id,
              }
            : b
        ),
      }));
    } else {
      handleAssignMacroToButton(3, rfMacro);
    }
    setSelectedButtonIndex(3);
  }, [profile.macros, handleAssignMacroToButton]);

  const handleUpdateMacros = useCallback((nextMacros: MacroDefinition[]) => {
    setProfile((prev) => {
      const validIds = new Set(nextMacros.map((m) => m.id));
      const updatedButtons = prev.buttons.map((b) => {
        if (b.value === MACRO_BIND_VALUE && b.macroId) {
          if (!validIds.has(b.macroId)) {
            return {
              ...b,
              value: b.index === 3 ? '0x4190' : b.index === 4 ? '0x4188' : '0x0000',
              labelEn: b.index === 3 ? 'Forward' : b.index === 4 ? 'Back' : 'Disabled',
              labelZh: b.index === 3 ? '前进' : b.index === 4 ? '后退' : '禁用按键',
              category: (b.index === 3 || b.index === 4 ? 'mouse' : 'disable') as ButtonFunctionCategory,
              macroId: undefined,
            };
          }
          const matched = nextMacros.find((m) => m.id === b.macroId);
          if (matched && matched.name !== b.labelEn) {
            return { ...b, labelEn: matched.name, labelZh: matched.name };
          }
        }
        return b;
      });
      return { ...prev, macros: nextMacros, buttons: updatedButtons };
    });
  }, []);

  const handleUpdateDpiStage = useCallback(
    (level: number, patch: { dpi?: number; color?: string; enabled?: boolean }) => {
      setProfile((prev) => {
        const nextStages = prev.dpiStages.map((s) =>
          s.level === level ? { ...s, ...patch } : s
        );
        const packet = encodeDpiPacket(
          nextStages.map((s) => s.dpi),
          prev.activeDpiLevel,
          prev.connectionMode === 'wireless24'
        );
        void dispatchReport('SetDPI', packet, `stage=${level} dpi=${patch.dpi ?? 'color'}`);
        return { ...prev, dpiStages: nextStages };
      });
    },
    [dispatchReport]
  );

  const handleSetActiveDpiLevel = useCallback(
    (level: number) => {
      setProfile((prev) => {
        const packet = encodeDpiPacket(
          prev.dpiStages.map((s) => s.dpi),
          level,
          prev.connectionMode === 'wireless24'
        );
        void dispatchReport('SetActiveDPI', packet, `activeStage=${level}`);
        return { ...prev, activeDpiLevel: level };
      });
    },
    [dispatchReport]
  );

  const handleUpdatePollingRate = useCallback((rate: 125 | 250 | 500 | 1000) => {
    setProfile((prev) =>
      prev.connectionMode === 'usb'
        ? { ...prev, usbPollingRate: rate }
        : { ...prev, wirelessPollingRate: rate }
    );
  }, []);

  const handleUpdateAdvance = useCallback(
    (patch: Partial<AdvanceSettings>) => {
      setProfile((prev) => {
        const nextAdv = { ...prev.advance, ...patch };
        const packet = encodeAdvanceSettingsPacket(nextAdv);
        void dispatchReport('SetAdvanceSetting', packet, `b[13]=0x${packet[13].toString(16).toUpperCase().padStart(2, '0')}`);
        return { ...prev, advance: nextAdv };
      });
    },
    [dispatchReport]
  );

  const handleChangeConnectionMode = useCallback((mode: ConnectionMode) => {
    setProfile((prev) => ({ ...prev, connectionMode: mode }));
  }, []);

  const handleConnectMouse = useCallback(async () => {
    const res = await connectPhysicalMouse();
    if (res.ok) {
      setDevice((d) => ({
        ...d,
        mode: res.mode,
        connected: true,
        deviceName: res.deviceName || d.deviceName,
        modelId: res.modelId || d.modelId,
        lastError: null,
      }));
      showToast('success', `Connected to ${res.deviceName || 'Ant Esports DB40'}.`);
    } else {
      setDevice((d) => ({ ...d, lastError: res.error || null }));
      showToast('error', res.error || 'Could not connect physical mouse.');
    }
  }, [showToast]);

  const handleDisconnectMouse = useCallback(async () => {
    await disconnectPhysicalMouse();
    setDevice((d) => ({
      ...d,
      mode: 'simulated',
      connected: true,
      deviceName: 'Ant Esports DB40',
      modelId: '0x00710199',
      lastError: null,
    }));
  }, []);

  const handleApplyAll = useCallback(async () => {
    const isWireless = profile.connectionMode === 'wireless24';
    const ledPkt = encodeLEDEffectPacket(profile.lighting, isWireless);
    const dpiPkt = encodeDpiPacket(
      profile.dpiStages.map((s) => s.dpi),
      profile.activeDpiLevel,
      isWireless
    );
    const advPkt = encodeAdvanceSettingsPacket(profile.advance);

    const ok1 = await dispatchReport('ApplyLED', ledPkt, `mode=${profile.lighting.blMode}`);
    const ok2 = await dispatchReport('ApplyDPI', dpiPkt, `level=${profile.activeDpiLevel}`);
    const ok3 = await dispatchReport('ApplyAdvance', advPkt, `b[13]=0x${advPkt[13].toString(16).toUpperCase().padStart(2, '0')}`);

    if (ok1 && ok2 && ok3) {
      showToast(
        'success',
        device.mode === 'simulated'
          ? prefs.language === 'en'
            ? 'Profile saved & HID packets verified in Simulator Mode.'
            : '配置已保存，模拟模式 HID 报文校验通过。'
          : t.topbar.applied
      );
    }
  }, [profile, device.mode, prefs.language, t.topbar.applied, dispatchReport, showToast]);

  const handleFactoryReset = useCallback(() => {
    setProfile(createDefaultProfile());
    showToast('success', prefs.language === 'en' ? 'Factory defaults restored.' : '已恢复出厂默认设置。');
  }, [prefs.language, showToast]);

  const changeLanguage = (language: Language) => setPrefs((p) => ({ ...p, language }));
  const changeTheme = (theme: ThemeMode) => setPrefs((p) => ({ ...p, theme }));

  const activeNavLabel = t.nav[activeTab];

  return (
    <div className="min-h-screen flex bg-zinc-50 dark:bg-[#0D0F12] text-zinc-900 dark:text-zinc-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-60 shrink-0 bg-white dark:bg-[#111419] border-r border-zinc-200 dark:border-white/8 sticky top-0 h-screen">
        <div className="px-6 py-6 border-b border-zinc-200 dark:border-white/8">
          <div className="text-base font-bold tracking-tight text-zinc-900 dark:text-zinc-50 whitespace-nowrap">
            {t.brand}
          </div>
          <div className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
            {t.subtitle}
          </div>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1" aria-label="Driver sections">
          {NAV_ITEMS.map(({ id, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-amber-500/14 text-amber-700 dark:text-amber-300'
                    : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-white/5 hover:text-zinc-900 dark:hover:text-zinc-100'
                }`}
              >
                <Icon size={17} className={active ? 'text-amber-500 shrink-0' : 'shrink-0'} />
                <span className="truncate">{t.nav[id]}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-zinc-200 dark:border-white/8 space-y-3">
          <div className="text-xs text-zinc-500 dark:text-zinc-400 flex items-center justify-between">
            <span>{device.mode === 'simulated' ? t.topbar.simulator : t.topbar.connected}</span>
            <span className="font-mono tabular-nums">{device.batteryPct}%</span>
          </div>
          <button
            type="button"
            onClick={() => changeLanguage(prefs.language === 'en' ? 'zh' : 'en')}
            className="w-full py-2 px-3 rounded-lg border border-zinc-200 dark:border-white/10 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/5 transition-colors whitespace-nowrap"
          >
            {prefs.language === 'en' ? 'Language: English' : '语言：中文'}
          </button>
        </div>
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/60"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-64 max-w-[82vw] bg-white dark:bg-[#111419] h-full flex flex-col border-r border-zinc-200 dark:border-white/10">
            <div className="px-5 py-5 flex items-center justify-between border-b border-zinc-200 dark:border-white/8">
              <span className="text-sm font-bold text-zinc-900 dark:text-zinc-50">{t.brand}</span>
              <button
                type="button"
                aria-label="Close navigation"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 rounded-lg text-zinc-500 hover:bg-zinc-100 dark:hover:bg-white/10"
              >
                <X size={18} />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1">
              {NAV_ITEMS.map(({ id, icon: Icon }) => {
                const active = activeTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      setActiveTab(id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-amber-500/14 text-amber-700 dark:text-amber-300'
                        : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-white/5'
                    }`}
                  >
                    <Icon size={17} className="shrink-0" />
                    <span>{t.nav[id]}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar Contract: Breadcrumb + 1-2 Actions */}
        <header className="sticky top-0 z-30 h-16 px-4 sm:px-8 flex items-center justify-between gap-4 bg-zinc-50/90 dark:bg-[#0D0F12]/90 backdrop-blur-md border-b border-zinc-200 dark:border-white/8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Open navigation menu"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200/70 dark:hover:bg-white/10 shrink-0"
            >
              <Menu size={18} />
            </button>
            <div className="text-sm font-medium text-zinc-500 dark:text-zinc-400 truncate">
              <span className="hidden sm:inline">{t.brand}</span>
              <span className="hidden sm:inline mx-2 text-zinc-300 dark:text-zinc-700">/</span>
              <span className="text-zinc-900 dark:text-zinc-50 font-semibold">
                {activeNavLabel}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {device.mode === 'simulated' && (
              <button
                type="button"
                onClick={handleConnectMouse}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-zinc-300 dark:border-white/15 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-white/5 transition-colors whitespace-nowrap shrink-0"
              >
                <Usb size={14} />
                <span>{t.topbar.connect}</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleApplyAll}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              <Check size={14} />
              <span>{t.topbar.apply}</span>
            </button>
          </div>
        </header>

        {/* Feedback Toast */}
        {toast && (
          <div
            role="status"
            className={`mx-4 sm:mx-8 mt-4 px-4 py-2.5 rounded-xl border text-xs font-medium flex items-center justify-between gap-3 ${
              toast.kind === 'error'
                ? 'bg-red-500/10 border-red-500/30 text-red-700 dark:text-red-300'
                : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
            }`}
          >
            <span>{toast.message}</span>
            <button
              type="button"
              aria-label="Dismiss notification"
              onClick={() => setToast(null)}
              className="opacity-70 hover:opacity-100"
            >
              <X size={14} />
            </button>
          </div>
        )}

        {/* Active View Viewport */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-8 py-8">
          {activeTab === 'keys' && (
            <KeysView
              profile={profile}
              language={prefs.language}
              selectedButtonIndex={selectedButtonIndex}
              onSelectButton={setSelectedButtonIndex}
              onUpdateButton={handleUpdateButton}
              onChangeConnectionMode={handleChangeConnectionMode}
              onQuickAssignRapidfire={handleQuickAssignRapidfire}
              onNavigateToMacros={() => setActiveTab('macros')}
            />
          )}

          {activeTab === 'lighting' && (
            <LightingView
              profile={profile}
              language={prefs.language}
              onUpdateLighting={handleUpdateLighting}
            />
          )}

          {activeTab === 'macros' && (
            <MacrosView
              profile={profile}
              language={prefs.language}
              onUpdateMacros={handleUpdateMacros}
              onAssignMacroToButton={handleAssignMacroToButton}
            />
          )}

          {activeTab === 'dpi' && (
            <DpiView
              profile={profile}
              language={prefs.language}
              onUpdateDpiStage={handleUpdateDpiStage}
              onSetActiveDpiLevel={handleSetActiveDpiLevel}
              onUpdatePollingRate={handleUpdatePollingRate}
              onUpdateAdvance={handleUpdateAdvance}
            />
          )}

          {activeTab === 'audit' && <AuditView language={prefs.language} />}

          {activeTab === 'settings' && (
            <SettingsView
              profile={profile}
              prefs={prefs}
              device={device}
              hidLog={hidLog}
              onChangeLanguage={changeLanguage}
              onChangeTheme={changeTheme}
              onImportProfile={(next) => {
                setProfile(next);
                showToast('success', 'Profile imported.');
              }}
              onFactoryReset={handleFactoryReset}
              onConnectMouse={handleConnectMouse}
              onDisconnectMouse={handleDisconnectMouse}
              onClearLog={() => setHidLog([])}
            />
          )}
        </main>
      </div>
    </div>
  );
}
