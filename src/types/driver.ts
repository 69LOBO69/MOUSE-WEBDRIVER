export type Language = 'en' | 'zh';
export type ThemeMode = 'dark' | 'light';
export type ConnectionMode = 'usb' | 'wireless24' | 'bluetooth';
export type NavTab = 'keys' | 'lighting' | 'macros' | 'dpi' | 'audit' | 'settings';

export type LightingEffectConfig = {
  blMode: number; // 1..14 matching LETable Value (never 0)
  blDirection: 0 | 1; // 0 = forward, 1 = reverse
  brightness: number; // 0..3
  speed: number; // 0..3 (UI normalized: 0 = slowest, 3 = fastest)
  colorIndex: number; // 0..7 hardware palette register
  customHex: string; // #RRGGBB visual & RGB sync color
};

export type LightingEffectMeta = {
  value: number;
  langKey: string;
  originalZhName: string;
  originalConfigMask: number; // Exact Config bitmask from 0x00710199/config.json
  supportsBrightness: boolean;
  supportsSpeed: boolean;
  supportsDirection: boolean;
  supportsColor: boolean;
  isMulticolor: boolean;
  isReactive?: boolean;
  isOff?: boolean;
  descriptionEn: string;
  descriptionZh: string;
};

export type MacroActionType = 'MouseDown' | 'MouseUp' | 'KeyDown' | 'KeyUp' | 'Delay';

export type MacroStep = {
  id: string;
  type: MacroActionType;
  code: string; // '0'=Left, '1'=Middle, '2'=Right, '3'=Back, '4'=Forward, ms for Delay, key code for Key*
  label: string;
};

// Matches hardware Flash encoding: '0' = N cycles, '1' = Stop on Release (Hold), '2' = Press Again to Stop (Toggle)
export type MacroLoopType = '0' | '1' | '2';

export type MacroDefinition = {
  id: string;
  name: string;
  loopType: MacroLoopType;
  cycles: number;
  isRapidfirePreset?: boolean;
  targetCps?: number;
  steps: MacroStep[];
  createdAt: number;
  updatedAt: number;
};

export type ButtonFunctionCategory =
  | 'mouse'
  | 'macro'
  | 'dpi'
  | 'media'
  | 'shortcut'
  | 'disable';

export type ButtonBinding = {
  index: number;
  id: string;
  defaultLabelEn: string;
  defaultLabelZh: string;
  value: string; // e.g. '0x4181' Left, '0x4182' Right, '0x8000' Macro, '0x4185' Fire Key
  labelEn: string;
  labelZh: string;
  category: ButtonFunctionCategory;
  macroId?: string;
  fireSpeedMs?: number; // Hardware FiringSpeed register (bank[4]) for built-in Fire Key
};

export type DPIStage = {
  level: number;
  enabled: boolean;
  dpi: number; // 800..12000 (step 200)
  color: string;
};

export type PollingRateHz = 125 | 250 | 500 | 1000 | 133;

export type AdvanceSettings = {
  lodHeightMm: 1 | 2;
  ultraLowDelay: boolean;
  ultraLowPower: boolean;
  rippleControl: boolean;
  moveWakeUp: boolean;
  wlPrimarySleepIdx: number; // 0..6
  wlDeepSleepIdx: number; // 0..6
  blePrimarySleepIdx: number; // 0..6
  bleDeepSleepIdx: number; // 0..6
  debounceMs: number; // Key response delay 2..20ms
};

export type DriverProfile = {
  id: string;
  name: string;
  connectionMode: ConnectionMode;
  buttons: ButtonBinding[];
  lighting: LightingEffectConfig;
  macros: MacroDefinition[];
  dpiStages: DPIStage[];
  activeDpiLevel: number;
  usbPollingRate: 125 | 250 | 500 | 1000;
  wirelessPollingRate: 125 | 250 | 500 | 1000;
  advance: AdvanceSettings;
};

export type DriverPreferences = {
  language: Language;
  theme: ThemeMode;
  activeProfileId: string;
};

export type BugSeverity = 'Critical' | 'High' | 'Medium' | 'Low';
export type BugCategory = 'Lighting' | 'Macros' | 'Protocol' | 'Localization' | 'Crash & Assets' | 'UX';

export type AuditBugItem = {
  id: string;
  severity: BugSeverity;
  category: BugCategory;
  title: string;
  sourceLocation: string;
  originalBehavior: string;
  evidenceSnippet: string;
  fixedBehavior: string;
  userReported?: boolean;
};

export type DeviceConnectionState = {
  mode: 'simulated' | 'webhid' | 'electron';
  connected: boolean;
  deviceName: string;
  modelId: string;
  firmwareVersion: string;
  batteryPct: number;
  charging: boolean;
  lastError: string | null;
  lastSyncAt: number | null;
};

export type HidLogEntry = {
  id: string;
  timestamp: number;
  command: string;
  bytes: number[];
  direction: 'TX' | 'RX';
  note: string;
};
