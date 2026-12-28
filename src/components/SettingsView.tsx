import { useRef, useState } from 'react';
import { Download, Moon, RotateCcw, Sun, Upload, Usb } from 'lucide-react';
import { MOUSE_STUDIO_IMAGE } from '../data/db40Spec';
import { getTranslations } from '../data/i18n';
import { formatHexPacket } from '../lib/protocol';
import type {
  DeviceConnectionState,
  DriverPreferences,
  DriverProfile,
  HidLogEntry,
  Language,
  ThemeMode,
} from '../types/driver';

type SettingsViewProps = {
  profile: DriverProfile;
  prefs: DriverPreferences;
  device: DeviceConnectionState;
  hidLog: HidLogEntry[];
  onChangeLanguage: (lang: Language) => void;
  onChangeTheme: (theme: ThemeMode) => void;
  onImportProfile: (next: DriverProfile) => void;
  onFactoryReset: () => void;
  onConnectMouse: () => void;
  onDisconnectMouse: () => void;
  onClearLog: () => void;
};

export function SettingsView({
  profile,
  prefs,
  device,
  hidLog,
  onChangeLanguage,
  onChangeTheme,
  onImportProfile,
  onFactoryReset,
  onConnectMouse,
  onDisconnectMouse,
  onClearLog,
}: SettingsViewProps) {
  const t = getTranslations(prefs.language);
  const fileRef = useRef<HTMLInputElement>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [importFeedback, setImportFeedback] = useState<string | null>(null);
  const [imgError, setImgError] = useState(false);

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(profile, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `antesports-db40-${profile.name.toLowerCase().replace(/\s+/g, '-')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as DriverProfile;
      if (!parsed.buttons || !parsed.lighting || !parsed.dpiStages) {
        setImportFeedback('Invalid profile JSON structure.');
        return;
      }
      onImportProfile(parsed);
      setImportFeedback('Profile imported successfully.');
    } catch {
      setImportFeedback('Could not read JSON file.');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
          {t.settings.title}
        </h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400 max-w-2xl">
          {t.settings.description}
        </p>
      </div>

      {/* Hardware showcase card with generated studio photo */}
      <section className="bg-white dark:bg-[#14171C] border border-zinc-200 dark:border-white/8 rounded-2xl overflow-hidden grid grid-cols-1 md:grid-cols-12 items-stretch">
        <div className="md:col-span-5 bg-zinc-100 dark:bg-[#0B0D10] min-h-[240px] p-6 flex items-center justify-center relative overflow-hidden">
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(245,158,11,0.16),transparent_68%)] pointer-events-none"
          />
          {!imgError ? (
            <img
              src={MOUSE_STUDIO_IMAGE}
              alt="Ant Esports DB40 wireless gaming mouse"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="relative z-10 max-h-[220px] w-auto object-contain drop-shadow-2xl"
            />
          ) : (
            <div className="relative z-10 w-full h-full flex items-center justify-center text-zinc-400 text-xs">
              Ant Esports DB40
            </div>
          )}
        </div>
        <div className="md:col-span-7 p-6 flex flex-col justify-between gap-5">
          <div className="space-y-2">
            <div className="text-xs text-zinc-500 dark:text-zinc-400">
              {device.mode === 'electron'
                ? 'Electron IPC'
                : device.mode === 'webhid'
                ? 'WebHID Direct'
                : t.topbar.simulator}{' '}
              · {device.modelId} · FW {device.firmwareVersion}
            </div>
            <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-50">
              {t.settings.deviceBridgeTitle}
            </h2>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed max-w-lg">
              {t.settings.deviceBridgeDesc}
            </p>
            {device.lastError && (
              <p className="text-xs text-amber-600 dark:text-amber-400 pt-1">
                {device.lastError}
              </p>
            )}
          </div>
          <div className="flex flex-wrap gap-3">
            {device.mode === 'simulated' ? (
              <button
                type="button"
                onClick={onConnectMouse}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                <Usb size={14} />
                <span>{t.topbar.connect}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onDisconnectMouse}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-zinc-300 dark:border-white/15 text-xs font-semibold text-zinc-800 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-white/5 transition-colors whitespace-nowrap shrink-0"
              >
                <span>{t.topbar.disconnect}</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Preferences */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="bg-white dark:bg-[#14171C] border border-zinc-200 dark:border-white/8 rounded-2xl p-6 space-y-4">
          <div>
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
              {t.settings.languageTitle}
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
              {t.settings.languageDesc}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {([
              { code: 'en', label: 'English' },
              { code: 'zh', label: '中文' },
            ] as const).map((lang) => (
              <button
                key={lang.code}
                type="button"
                onClick={() => onChangeLanguage(lang.code)}
                className={`py-2.5 px-4 rounded-xl border text-xs font-semibold transition-colors ${
                  prefs.language === lang.code
                    ? 'bg-amber-500 border-amber-500 text-zinc-950'
                    : 'bg-zinc-50 dark:bg-[#1A1E25] border-zinc-200 dark:border-white/10 text-zinc-700 dark:text-zinc-300 hover:border-amber-500/50'
                }`}
              >
                {lang.label}
              </button>
            ))}
          </div>
        </section>

        <section className="bg-white dark:bg-[#14171C] border border-zinc-200 dark:border-white/8 rounded-2xl p-6 space-y-4">
          <div>
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
              {t.settings.themeTitle}
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
              {t.settings.themeDesc}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onChangeTheme('dark')}
              className={`inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border text-xs font-semibold transition-colors ${
                prefs.theme === 'dark'
                  ? 'bg-amber-500 border-amber-500 text-zinc-950'
                  : 'bg-zinc-50 dark:bg-[#1A1E25] border-zinc-200 dark:border-white/10 text-zinc-700 dark:text-zinc-300'
              }`}
            >
              <Moon size={14} />
              <span>{t.settings.dark}</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeTheme('light')}
              className={`inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border text-xs font-semibold transition-colors ${
                prefs.theme === 'light'
                  ? 'bg-amber-500 border-amber-500 text-zinc-950'
                  : 'bg-zinc-50 dark:bg-[#1A1E25] border-zinc-200 dark:border-white/10 text-zinc-700 dark:text-zinc-300'
              }`}
            >
              <Sun size={14} />
              <span>{t.settings.light}</span>
            </button>
          </div>
        </section>
      </div>

      {/* Backup & Reset */}
      <section className="bg-white dark:bg-[#14171C] border border-zinc-200 dark:border-white/8 rounded-2xl p-6 space-y-4">
        <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
          {t.settings.backupTitle}
        </h2>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-zinc-300 dark:border-white/15 text-xs font-medium text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-white/5 whitespace-nowrap shrink-0"
          >
            <Download size={14} />
            <span>{t.settings.exportJson}</span>
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-zinc-300 dark:border-white/15 text-xs font-medium text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-white/5 whitespace-nowrap shrink-0"
          >
            <Upload size={14} />
            <span>{t.settings.importJson}</span>
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            onChange={handleImportFile}
            className="hidden"
          />

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-red-500/40 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-500/10 whitespace-nowrap shrink-0"
            >
              <RotateCcw size={14} />
              <span>{t.settings.factoryReset}</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <span className="text-xs text-red-600 dark:text-red-400">{t.settings.resetConfirm}</span>
              <button
                type="button"
                onClick={() => {
                  onFactoryReset();
                  setConfirmReset(false);
                }}
                className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-3 py-1.5 rounded-lg border border-zinc-300 dark:border-white/15 text-xs"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
        {importFeedback && (
          <p className="text-xs text-amber-600 dark:text-amber-400">{importFeedback}</p>
        )}
      </section>

      {/* HID TX Packet Log */}
      <section className="bg-white dark:bg-[#14171C] border border-zinc-200 dark:border-white/8 rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
            {t.settings.hidLogTitle}
          </h2>
          {hidLog.length > 0 && (
            <button
              type="button"
              onClick={onClearLog}
              className="text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
            >
              {t.settings.clearLog}
            </button>
          )}
        </div>
        {hidLog.length === 0 ? (
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Adjust lighting, DPI, or advanced switches to inspect encoded 64-byte HID packets sent to the transport bridge.
          </p>
        ) : (
          <div className="divide-y divide-zinc-200 dark:divide-white/8 max-h-[240px] overflow-y-auto">
            {hidLog.map((entry) => (
              <div key={entry.id} className="py-2.5 space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-zinc-800 dark:text-zinc-200">
                    {entry.command} · {entry.note}
                  </span>
                  <span className="font-mono text-[11px] text-zinc-400 tabular-nums">
                    {new Date(entry.timestamp).toLocaleTimeString()}
                  </span>
                </div>
                <div className="font-mono text-[11px] text-zinc-600 dark:text-amber-300/90 overflow-x-auto tabular-nums">
                  {formatHexPacket(entry.bytes, 16)}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
