import type {
  AuditBugItem,
  ButtonBinding,
  ButtonFunctionCategory,
  DriverProfile,
  LightingEffectMeta,
} from '../types/driver';
import {
  ADVANCE_BUTTON_VALUE,
  BACK_BUTTON_VALUE,
  buildRapidfireMacro,
  DISABLE_VALUE,
  FIRE_KEY_VALUE,
  LEFT_CLICK_VALUE,
  MIDDLE_CLICK_VALUE,
  RIGHT_CLICK_VALUE,
} from '../lib/protocol';

export const MOUSE_STUDIO_IMAGE = '/assets/aistudio/device_91a4affc.png';

export const DB40_DPI_VALUES: number[] = Array.from({ length: 57 }, (_, i) => 800 + i * 200);

export const HARDWARE_COLOR_PALETTE = [
  { index: 0, nameEn: 'Red', nameZh: '红色', hex: '#EF4444' },
  { index: 1, nameEn: 'Orange', nameZh: '橙色', hex: '#F97316' },
  { index: 2, nameEn: 'Amber', nameZh: '琥珀黄', hex: '#F59E0B' },
  { index: 3, nameEn: 'Green', nameZh: '翠绿', hex: '#10B981' },
  { index: 4, nameEn: 'Cyan', nameZh: '冰蓝', hex: '#06B6D4' },
  { index: 5, nameEn: 'Blue', nameZh: '深蓝', hex: '#3B82F6' },
  { index: 6, nameEn: 'Violet', nameZh: '紫罗兰', hex: '#8B5CF6' },
  { index: 7, nameEn: 'White', nameZh: '纯白', hex: '#F4F4F5' },
];

export const SLEEP_IDLE_SECONDS = ['10s', '30s', '60s', '120s', '180s', '300s', '600s'];
export const DEEP_SLEEP_MINUTES = ['5m', '10m', '15m', '20m', '30m', '40m', '60m'];

/**
 * Exact 14-entry LETable from Ant Esports DB40 / M716 (`0x00710199/config.json`).
 * In the original config.json, modes 2..13 carried Config=3 (only brightness & speed),
 * which hid direction/color controls unnecessarily. Our rebuilt driver surfaces
 * accurate live preview controls while clearly displaying the firmware Config mask.
 */
export const DB40_LIGHTING_MODES: LightingEffectMeta[] = [
  {
    value: 1,
    langKey: 'm716mouse_le_1',
    originalZhName: '呼吸',
    originalConfigMask: 11,
    supportsBrightness: true,
    supportsSpeed: true,
    supportsDirection: false,
    supportsColor: true,
    isMulticolor: false,
    descriptionEn: 'Smooth pulse fade on a single selected color.',
    descriptionZh: '单色柔和呼吸渐明渐暗。',
  },
  {
    value: 2,
    langKey: 'm716mouse_le_2',
    originalZhName: '七彩循环呼吸',
    originalConfigMask: 3,
    supportsBrightness: true,
    supportsSpeed: true,
    supportsDirection: false,
    supportsColor: false,
    isMulticolor: true,
    descriptionEn: 'Cycles smoothly across the full RGB spectrum with breathing fades.',
    descriptionZh: '全彩光谱循环呼吸渐变。',
  },
  {
    value: 3,
    langKey: 'm716mouse_le_3',
    originalZhName: '常亮',
    originalConfigMask: 9,
    supportsBrightness: true,
    supportsSpeed: false,
    supportsDirection: false,
    supportsColor: true,
    isMulticolor: false,
    descriptionEn: 'Solid static illumination in your chosen color.',
    descriptionZh: '固定单色常亮灯效。',
  },
  {
    value: 4,
    langKey: 'm716mouse_le_4',
    originalZhName: '行云流水',
    originalConfigMask: 3,
    supportsBrightness: true,
    supportsSpeed: true,
    supportsDirection: true,
    supportsColor: false,
    isMulticolor: true,
    descriptionEn: 'Continuous rainbow wave gliding along the side strip.',
    descriptionZh: '多彩流光沿机身灯带连续滑动。',
  },
  {
    value: 5,
    langKey: 'm716mouse_le_5',
    originalZhName: '单灯流水',
    originalConfigMask: 3,
    supportsBrightness: true,
    supportsSpeed: true,
    supportsDirection: true,
    supportsColor: true,
    isMulticolor: false,
    descriptionEn: 'Focused single-color chase sweeping around the mouse edge.',
    descriptionZh: '单色光点沿侧边灯带追踪流动。',
  },
  {
    value: 6,
    langKey: 'm716mouse_le_6',
    originalZhName: '彗星扫尾',
    originalConfigMask: 3,
    supportsBrightness: true,
    supportsSpeed: true,
    supportsDirection: true,
    supportsColor: true,
    isMulticolor: false,
    descriptionEn: 'High-contrast comet streak with fading luminous trail.',
    descriptionZh: '高亮光束拖曳渐隐彗星尾迹。',
  },
  {
    value: 7,
    langKey: 'm716mouse_le_7',
    originalZhName: '霓虹',
    originalConfigMask: 3,
    supportsBrightness: true,
    supportsSpeed: true,
    supportsDirection: false,
    supportsColor: false,
    isMulticolor: true,
    descriptionEn: 'Seamless full-body neon hue rotation.',
    descriptionZh: '整机同步霓虹色相旋转。',
  },
  {
    value: 8,
    langKey: 'm716mouse_le_8',
    originalZhName: '流光溢彩',
    originalConfigMask: 3,
    supportsBrightness: true,
    supportsSpeed: true,
    supportsDirection: true,
    supportsColor: false,
    isMulticolor: true,
    descriptionEn: 'Layered multi-zone color stream across wheel and base.',
    descriptionZh: '滚轮与底座多色交错流光。',
  },
  {
    value: 9,
    langKey: 'm716mouse_le_9',
    originalZhName: '闪烁',
    originalConfigMask: 3,
    supportsBrightness: true,
    supportsSpeed: true,
    supportsDirection: false,
    supportsColor: true,
    isMulticolor: false,
    descriptionEn: 'Crisp rhythmic pulse flash synced to the speed slider.',
    descriptionZh: '按速度节奏清晰闪烁。',
  },
  {
    value: 10,
    langKey: 'm716mouse_le_10',
    originalZhName: '星际迷航',
    originalConfigMask: 3,
    supportsBrightness: true,
    supportsSpeed: true,
    supportsDirection: false,
    supportsColor: true,
    isMulticolor: false,
    descriptionEn: 'Alternating shimmer between wheel rim, emblem, and edge.',
    descriptionZh: '滚轮、徽标与灯带交错星光闪烁。',
  },
  {
    value: 11,
    langKey: 'm716mouse_le_11',
    originalZhName: '水波纹',
    originalConfigMask: 3,
    supportsBrightness: true,
    supportsSpeed: true,
    supportsDirection: false,
    supportsColor: true,
    isMulticolor: false,
    descriptionEn: 'Soft expanding concentric pulse radiating from the palm.',
    descriptionZh: '从掌心位置向外扩散柔和波纹。',
  },
  {
    value: 12,
    langKey: 'm716mouse_le_12',
    originalZhName: '眉飞色舞',
    originalConfigMask: 3,
    supportsBrightness: true,
    supportsSpeed: true,
    supportsDirection: true,
    supportsColor: false,
    isMulticolor: true,
    descriptionEn: 'Energetic alternating color sweeps with brisk cadence.',
    descriptionZh: '律动多色交替扫光效果。',
  },
  {
    value: 13,
    langKey: 'm716mouse_le_13',
    originalZhName: '反应模式',
    originalConfigMask: 3,
    supportsBrightness: true,
    supportsSpeed: true,
    supportsDirection: false,
    supportsColor: true,
    isMulticolor: false,
    isReactive: true,
    descriptionEn: 'Stays dim until you click the mouse preview to trigger a flash.',
    descriptionZh: '平时微暗，点击鼠标按钮触发瞬时亮光。',
  },
  {
    value: 14,
    langKey: 'm716mouse_le_14',
    originalZhName: '关灯',
    originalConfigMask: 0,
    supportsBrightness: false,
    supportsSpeed: false,
    supportsDirection: false,
    supportsColor: false,
    isMulticolor: false,
    isOff: true,
    descriptionEn: 'Turns off all RGB zones to maximize 500mAh battery life.',
    descriptionZh: '关闭全部灯效以延长无线续航。',
  },
];

export const LIGHTING_MODE_NAMES: Record<number, { en: string; zh: string }> = {
  1: { en: 'Breathing', zh: '呼吸' },
  2: { en: 'RGB Cycle Breathing', zh: '七彩循环呼吸' },
  3: { en: 'Steady', zh: '常亮' },
  4: { en: 'Flowing Water', zh: '行云流水' },
  5: { en: 'Single Light Flow', zh: '单灯流水' },
  6: { en: 'Comet Tail', zh: '彗星扫尾' },
  7: { en: 'Neon', zh: '霓虹' },
  8: { en: 'Flowing Colors', zh: '流光溢彩' },
  9: { en: 'Flashing', zh: '闪烁' },
  10: { en: 'Star Trek', zh: '星际迷航' },
  11: { en: 'Water Ripple', zh: '水波纹' },
  12: { en: 'Dancing Colors', zh: '眉飞色舞' },
  13: { en: 'Reactive Mode', zh: '反应模式' },
  14: { en: 'Light Off', zh: '关灯' },
};

export type FunctionOption = {
  value: string;
  labelEn: string;
  labelZh: string;
  category: ButtonFunctionCategory;
  descEn?: string;
  descZh?: string;
};

export const KEY_FUNCTION_OPTIONS: FunctionOption[] = [
  // Mouse Functions
  { value: LEFT_CLICK_VALUE, labelEn: 'Left Click', labelZh: '左键', category: 'mouse' },
  { value: RIGHT_CLICK_VALUE, labelEn: 'Right Click', labelZh: '右键', category: 'mouse' },
  { value: MIDDLE_CLICK_VALUE, labelEn: 'Middle Click', labelZh: '中键', category: 'mouse' },
  { value: ADVANCE_BUTTON_VALUE, labelEn: 'Forward', labelZh: '前进', category: 'mouse' },
  { value: BACK_BUTTON_VALUE, labelEn: 'Back', labelZh: '后退', category: 'mouse' },
  {
    value: FIRE_KEY_VALUE,
    labelEn: 'Rapidfire Key',
    labelZh: '火力连发键',
    category: 'mouse',
    descEn: 'Built-in hardware rapid left-click while held (uses FiringSpeed register).',
    descZh: '硬件内置按住左键高速连点（使用 FiringSpeed 寄存器）。',
  },
  { value: '0x4186', labelEn: 'Double Left Click', labelZh: '左键双击', category: 'mouse' },
  { value: '0x4201', labelEn: 'Scroll Up', labelZh: '滚轮上滚', category: 'mouse' },
  { value: '0x4202', labelEn: 'Scroll Down', labelZh: '滚轮下滚', category: 'mouse' },
  // DPI Functions
  { value: '0x5001', labelEn: 'DPI Loop', labelZh: 'DPI 循环', category: 'dpi' },
  { value: '0x5002', labelEn: 'DPI +', labelZh: 'DPI +', category: 'dpi' },
  { value: '0x5003', labelEn: 'DPI -', labelZh: 'DPI -', category: 'dpi' },
  { value: '0x5004', labelEn: 'Sniper DPI (Hold)', labelZh: '狙击低 DPI', category: 'dpi' },
  // Media Functions
  { value: '0x6001', labelEn: 'Play / Pause', labelZh: '播放/暂停', category: 'media' },
  { value: '0x6002', labelEn: 'Volume +', labelZh: '音量 +', category: 'media' },
  { value: '0x6003', labelEn: 'Volume -', labelZh: '音量 -', category: 'media' },
  { value: '0x6004', labelEn: 'Mute', labelZh: '静音', category: 'media' },
  { value: '0x6005', labelEn: 'Next Track', labelZh: '下一曲', category: 'media' },
  { value: '0x6006', labelEn: 'Previous Track', labelZh: '上一曲', category: 'media' },
  // Shortcuts
  { value: '0x7001', labelEn: 'Copy (Ctrl+C)', labelZh: '复制 (Ctrl+C)', category: 'shortcut' },
  { value: '0x7002', labelEn: 'Paste (Ctrl+V)', labelZh: '粘贴 (Ctrl+V)', category: 'shortcut' },
  { value: '0x7003', labelEn: 'Cut (Ctrl+X)', labelZh: '剪切 (Ctrl+X)', category: 'shortcut' },
  { value: '0x7004', labelEn: 'Screenshot', labelZh: '截图', category: 'shortcut' },
  { value: '0x7005', labelEn: 'Show Desktop', labelZh: '显示桌面', category: 'shortcut' },
  // Disable
  { value: DISABLE_VALUE, labelEn: 'Disabled', labelZh: '禁用按键', category: 'disable' },
];

export function createDefaultButtons(): ButtonBinding[] {
  return [
    {
      index: 0,
      id: 'key-1',
      defaultLabelEn: 'Left Click',
      defaultLabelZh: '左键',
      value: LEFT_CLICK_VALUE,
      labelEn: 'Left Click',
      labelZh: '左键',
      category: 'mouse',
    },
    {
      index: 1,
      id: 'key-2',
      defaultLabelEn: 'Right Click',
      defaultLabelZh: '右键',
      value: RIGHT_CLICK_VALUE,
      labelEn: 'Right Click',
      labelZh: '右键',
      category: 'mouse',
    },
    {
      index: 2,
      id: 'key-3',
      defaultLabelEn: 'Middle Click',
      defaultLabelZh: '中键',
      value: MIDDLE_CLICK_VALUE,
      labelEn: 'Middle Click',
      labelZh: '中键',
      category: 'mouse',
    },
    {
      index: 3,
      id: 'key-4',
      defaultLabelEn: 'Side Forward (Key 4)',
      defaultLabelZh: '侧键前进 (键 4)',
      value: ADVANCE_BUTTON_VALUE,
      labelEn: 'Forward',
      labelZh: '前进',
      category: 'mouse',
    },
    {
      index: 4,
      id: 'key-5',
      defaultLabelEn: 'Side Back (Key 5)',
      defaultLabelZh: '侧键后退 (键 5)',
      value: BACK_BUTTON_VALUE,
      labelEn: 'Back',
      labelZh: '后退',
      category: 'mouse',
    },
    {
      index: 5,
      id: 'key-6',
      defaultLabelEn: 'DPI Button',
      defaultLabelZh: 'DPI 按键',
      value: '0x5001',
      labelEn: 'DPI Loop',
      labelZh: 'DPI 循环',
      category: 'dpi',
    },
    {
      index: 6,
      id: 'key-7',
      defaultLabelEn: 'Scroll Up',
      defaultLabelZh: '滚轮上滚',
      value: '0x4201',
      labelEn: 'Scroll Up',
      labelZh: '滚轮上滚',
      category: 'mouse',
    },
    {
      index: 7,
      id: 'key-8',
      defaultLabelEn: 'Scroll Down',
      defaultLabelZh: '滚轮下滚',
      value: '0x4202',
      labelEn: 'Scroll Down',
      labelZh: '滚轮下滚',
      category: 'mouse',
    },
  ];
}

export function createDefaultProfile(): DriverProfile {
  const defaultRapidfire = buildRapidfireMacro({
    id: 'macro-rapidfire-20cps',
    name: 'Rapidfire (20 CPS)',
    pressMs: 24,
    releaseMs: 26,
    loopType: '1', // Stop on release (Hold to rapidfire)
    cycles: 1,
  });

  const buttons = createDefaultButtons();
  return {
    id: 'profile-1',
    name: 'Profile 1',
    connectionMode: 'wireless24',
    buttons,
    lighting: {
      blMode: 3, // Steady Amber
      blDirection: 0,
      brightness: 3,
      speed: 2,
      colorIndex: 2,
      customHex: '#F59E0B',
    },
    macros: [defaultRapidfire],
    dpiStages: [
      { level: 1, enabled: true, dpi: 800, color: '#EF4444' },
      { level: 2, enabled: true, dpi: 1600, color: '#F59E0B' },
      { level: 3, enabled: true, dpi: 2400, color: '#10B981' },
      { level: 4, enabled: true, dpi: 3200, color: '#3B82F6' },
      { level: 5, enabled: true, dpi: 6400, color: '#8B5CF6' },
      { level: 6, enabled: true, dpi: 12000, color: '#F4F4F5' },
    ],
    activeDpiLevel: 2,
    usbPollingRate: 1000,
    wirelessPollingRate: 1000,
    advance: {
      lodHeightMm: 1,
      ultraLowDelay: true,
      ultraLowPower: false,
      rippleControl: false,
      moveWakeUp: true,
      wlPrimarySleepIdx: 2,
      wlDeepSleepIdx: 2,
      blePrimarySleepIdx: 2,
      bleDeepSleepIdx: 2,
      debounceMs: 4,
    },
  };
}

/**
 * Real bugs verified directly against the live site:
 * https://portal.antesports.com/webdriver/db40/#/profile
 * Bundle: assets/index-DmZwvek2.js + device/0x00710199/config.json + locales/i18n.json
 */
export const VERIFIED_BUG_AUDIT: AuditBugItem[] = [
  {
    id: 'BUG-01',
    severity: 'Critical',
    category: 'Lighting',
    userReported: true,
    title: 'Lighting saves silently swallow errors and use brittle JSON.stringify diffing',
    sourceLocation: 'assets/index-DmZwvek2.js (setProfile / applyProfile / Lighting UI)',
    originalBehavior:
      'setProfile() returns an Error object instead of throwing, so the Lighting UI try/catch never catches failures and updates state anyway. applyProfile() compares JSON.stringify(t.LEDEffect) !== JSON.stringify(n.LEDEffect), which fails or skips writes whenever key order matches or drifts.',
    evidenceSnippet:
      'if (JSON.stringify(t.LEDEffect) !== JSON.stringify(n.LEDEffect)) { ... } // setProfile returns new K(...) instead of throwing',
    fixedBehavior:
      'Lighting changes use structural equality (areLEDEffectsEqual), immediately update live animated SVG preview + exact 64-byte HID output reports, and surface explicit transport errors.',
  },
  {
    id: 'BUG-02',
    severity: 'High',
    category: 'Lighting',
    userReported: true,
    title: 'BLMode defaults to invalid 0 and inverted Speed can produce negative slider values',
    sourceLocation: 'assets/index-DmZwvek2.js (Lighting component @861031)',
    originalBehavior:
      'Fallback uses BLMode: b?.BLMode ?? 0 even though LETable defines valid modes strictly as 1..14. Speed is converted via 3 - (b.Speed ?? 0) with no clamp, producing negative UI values if hardware returns > 3. Hook dependency array [n,a,b,c] omits settings config and route pathname.',
    evidenceSnippet: 'BLMode: b?.BLMode ?? 0, _(3 - (b.Speed ?? 0)) // deps: [n,a,b,c]',
    fixedBehavior:
      'BLMode is strictly clamped to 1..14, speed conversion clamps cleanly to 0..3 in both directions (hardwareSpeedToUi / uiSpeedToHardware), and React callbacks stay synchronized.',
  },
  {
    id: 'BUG-03',
    severity: 'High',
    category: 'Localization',
    userReported: true,
    title: 'Default language is hardcoded to Chinese (zh) ignoring English users',
    sourceLocation: 'webdriver/db40/locales/i18n.json',
    originalBehavior:
      'i18n.json sets "defaultLang": "zh" and ignores navigator.language, booting the entire driver in Chinese (设备, 设置, 新增设备) even though locales/en/common.json is present.',
    evidenceSnippet: '{ "defaultLang": "zh", "supportedLangs": [{ "code": "en" }, { "code": "zh" }] }',
    fixedBehavior:
      'Defaults strictly to English ("en") with clean, complete translations and an optional instant toggle to Chinese in Settings.',
  },
  {
    id: 'BUG-04',
    severity: 'Critical',
    category: 'Macros',
    userReported: true,
    title: 'Macro key assignment is disabled in DB40 device config (KeySettingsEnabled: false)',
    sourceLocation: 'device/0x00710199/config.json',
    originalBehavior:
      'The device configuration explicitly sets "Macro": { "KeySettingsEnabled": false }, preventing users from selecting and binding macros to side buttons inside the Macro page.',
    evidenceSnippet: '"Macro": { "KeySettingsEnabled": false }',
    fixedBehavior:
      'Direct button assignment is enabled on both the Macro Studio and Keys views, allowing 1-click binding of any macro (including Rapidfire) to Side Forward (Key 4) or Side Back (Key 5).',
  },
  {
    id: 'BUG-05',
    severity: 'Critical',
    category: 'Macros',
    userReported: true,
    title: 'Macro recorder ignores "Minimum Delay" input and hardcodes 10ms',
    sourceLocation: 'assets/index-DmZwvek2.js (function D5 @813149)',
    originalBehavior:
      'When the user selects the "Minimum Delay" radio mode and enters a custom value, D5 ignores the input completely and always writes code: "10".',
    evidenceSnippet: 'code: n === "record" ? String(E) : n === "default" ? String(r) : "10"',
    fixedBehavior:
      'resolveRecordedDelay() properly applies Math.max(elapsedMs, minDelayMs) in min-delay mode, verified by unit tests.',
  },
  {
    id: 'BUG-06',
    severity: 'High',
    category: 'Macros',
    userReported: true,
    title: 'No Rapidfire builder despite firmware having FiringSpeed register & Fire Key locale',
    sourceLocation: 'assets/index-DmZwvek2.js (encodeConfigData / bank[4])',
    originalBehavior:
      'Users have to manually record MouseDown/Delay/MouseUp steps just to make a Rapidfire side button, even though the firmware defines FiringSpeed at bank[4] and locales include mouse_kf_mouse_fire_key.',
    evidenceSnippet: 'n[4] = r.FiringSpeed; // "mouse_kf_mouse_fire_key": "Fire Key"',
    fixedBehavior:
      'Includes a dedicated 1-click Rapidfire Builder with CPS slider (2–50 CPS), Hold-to-Repeat / Toggle / Burst modes, 1-click Side Button assignment, and a live click-rate tester.',
  },
  {
    id: 'BUG-07',
    severity: 'High',
    category: 'Protocol',
    title: 'parseDeviceInfo uses !0 & t[13] breaking all 4 advanced feature flags',
    sourceLocation: 'assets/index-DmZwvek2.js (parseDeviceInfo @453205 & @474114)',
    originalBehavior:
      '!0 evaluates to true (coerced to 1), so UltraLowDelay, UltraLowPower, RippleControl, and MoveWakeUp ALL read bit 0 instead of bits 4, 5, 6, and 7.',
    evidenceSnippet: 'UltraLowDelay:!0&t[13], UltraLowPower:!0&t[13], RippleControl:!0&t[13], MoveWakeUp:!0&t[13]',
    fixedBehavior:
      'decodeAdvanceFlagsByte() masks the exact bit positions: (1<<4), (1<<5), (1<<6), and (1<<7).',
  },
  {
    id: 'BUG-08',
    severity: 'High',
    category: 'Protocol',
    title: 'MoveWakeUp writes bit 7 to byte 14 instead of byte 13',
    sourceLocation: 'assets/index-DmZwvek2.js (cmdSetAdvanceSetting)',
    originalBehavior:
      'Writing MoveWakeUp corrupts packet byte n[14] |= 128 instead of setting bit 7 of byte n[13], leaving Move to Wake ineffective on hardware.',
    evidenceSnippet: 't.RippleControl && (n[13] |= 64), t.MoveWakeUp && (n[14] |= 128)',
    fixedBehavior:
      'encodeAdvanceSettingsPacket() writes MoveWakeUp cleanly to packet[13] |= (1 << 7) and keeps packet[14] at 0.',
  },
  {
    id: 'BUG-09',
    severity: 'High',
    category: 'Macros',
    title: 'encodeMacroOP drops Middle Click and Side Buttons, and wraps large delays',
    sourceLocation: 'assets/index-DmZwvek2.js (encodeMacroOP @455042)',
    originalBehavior:
      'MouseDown/MouseUp switch statements only handle "0" (Left) and "2" (Right); Middle ("1"), Back ("3"), and Forward ("4") silently encode as 0. Delays use Number(code)/2 & 16383 with no rounding or clamping.',
    evidenceSnippet: 'case "MouseDown": switch(t.Code){ case "0": n=16769; break; case "2": n=16770 }',
    fixedBehavior:
      'Encodes Left (0), Middle (1), Right (2), Back (3), and Forward (4) opcodes properly, and rounds/clamps delays safely to 2–32766ms.',
  },
  {
    id: 'BUG-10',
    severity: 'Critical',
    category: 'Crash & Assets',
    title: 'Uncaught TypeError crashes /#/profile when no device is connected',
    sourceLocation: 'assets/index-DmZwvek2.js (Route /profile @266:234049)',
    originalBehavior:
      'Navigating directly to /#/profile throws TypeError: Cannot read properties of null (reading "DeviceID") and triggers a 404 fetch to device/undefined/img/device.png.',
    evidenceSnippet: "TypeError: Cannot read properties of null (reading 'DeviceID') + GET .../device/undefined/img/device.png 404",
    fixedBehavior:
      'Never dereferences null devices; boots directly into a full interactive DB40 Simulator when no physical USB mouse is attached, with real WebHID / Electron connection controls.',
  },
  {
    id: 'BUG-11',
    severity: 'High',
    category: 'Crash & Assets',
    title: 'Broken root-relative theme CSS & skin image paths return 404',
    sourceLocation: 'assets/index-DmZwvek2.js (o$ theme loader)',
    originalBehavior:
      'Fetches /theme/themes.css and /theme/images/skin.jpg from domain root instead of /webdriver/db40/, returning 404 and leaving the main canvas a blank white void next to a dark sidebar.',
    evidenceSnippet: 'const t = "/theme/themes.css"; // 404 Not Found on portal.antesports.com',
    fixedBehavior:
      'Uses bundled Tailwind v4 CSS with dual dark/light semantic tokens and properly bundled assets—zero external theme 404s.',
  },
  {
    id: 'BUG-12',
    severity: 'Medium',
    category: 'Macros',
    title: 'Macro deletion handler has an off-by-one selection bug',
    sourceLocation: 'assets/index-DmZwvek2.js (Macro list component qP @790101)',
    originalBehavior:
      'When deleting index 1 (k=1), `k - 1 <= 0` evaluates true so it jumps forward to index 2 instead of index 0, and deleting the last item can select undefined.',
    evidenceSnippet: 'r === N && a(k - 1 <= 0 ? c[k + 1] : c[k - 1])',
    fixedBehavior:
      'getNextSelectedMacroAfterDelete() clamps selection safely within the remaining macro list and handles empty states cleanly.',
  },
  {
    id: 'BUG-13',
    severity: 'Medium',
    category: 'Crash & Assets',
    title: 'Production build ships with debug: true and 3x redundant getAppConfig calls',
    sourceLocation: 'Console trace on portal.antesports.com/webdriver/db40/',
    originalBehavior:
      'Smurfs initializes with { debug: true }, spamming dozens of internal logs and invoking getAppConfig three times consecutively on startup.',
    evidenceSnippet: 'Smurfs.constructor Call: { debug: true, adapter: WebApp, ... } // getAppConfig x3',
    fixedBehavior:
      'Clean production startup with zero debug log spam and instant synchronous state hydration from localStorage.',
  },
  {
    id: 'BUG-14',
    severity: 'Low',
    category: 'Localization',
    title: 'Sensor & locale mismatches (SG8925 vs PAW3311, rightClientOnlyOne typo, leaked English in zh)',
    sourceLocation: 'device/0x00710199/config.json & locales/*/common.json',
    originalBehavior:
      'The config identifies the sensor as SG8925 (M716) even though DB40 is marketed with PixArt PAW3311. Locale key rightClientOnlyOne actually displays "Keep at least one left key".',
    evidenceSnippet: '"SensorInfo": { "Name": "SG8925" } · "rightClientOnlyOne": "Keep at least one left key"',
    fixedBehavior:
      'Uses clear, accurate copy (mustKeepLeftClick) and transparently notes the hardware model ID (0x00710199 / M716 firmware table) alongside DB40 retail specs.',
  },
];
