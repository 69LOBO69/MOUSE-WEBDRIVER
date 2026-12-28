import type {
  AdvanceSettings,
  ButtonBinding,
  LightingEffectConfig,
  MacroDefinition,
  MacroLoopType,
  MacroStep,
} from '../types/driver';

export const LEFT_CLICK_VALUE = '0x4181';
export const RIGHT_CLICK_VALUE = '0x4182';
export const MIDDLE_CLICK_VALUE = '0x4184';
export const ADVANCE_BUTTON_VALUE = '0x4190';
export const BACK_BUTTON_VALUE = '0x4188';
export const MACRO_BIND_VALUE = '0x8000';
export const FIRE_KEY_VALUE = '0x4185';
export const DISABLE_VALUE = '0x0000';

export const HID_PACKET_LENGTH = 64;

const KEY_CODE_MAP: Record<string, number> = {
  KeyA: 0x04,
  KeyB: 0x05,
  KeyC: 0x06,
  KeyD: 0x07,
  KeyE: 0x08,
  KeyF: 0x09,
  KeyG: 0x0a,
  KeyH: 0x0b,
  KeyI: 0x0c,
  KeyJ: 0x0d,
  KeyK: 0x0e,
  KeyL: 0x0f,
  KeyM: 0x10,
  KeyN: 0x11,
  KeyO: 0x12,
  KeyP: 0x13,
  KeyQ: 0x14,
  KeyR: 0x15,
  KeyS: 0x16,
  KeyT: 0x17,
  KeyU: 0x18,
  KeyV: 0x19,
  KeyW: 0x1a,
  KeyX: 0x1b,
  KeyY: 0x1c,
  KeyZ: 0x1d,
  Digit1: 0x1e,
  Digit2: 0x1f,
  Digit3: 0x20,
  Digit4: 0x21,
  Digit5: 0x22,
  Digit6: 0x23,
  Digit7: 0x24,
  Digit8: 0x25,
  Digit9: 0x26,
  Digit0: 0x27,
  Enter: 0x28,
  Escape: 0x29,
  Backspace: 0x2a,
  Tab: 0x2b,
  Space: 0x2c,
  ShiftLeft: 0xe1,
  ControlLeft: 0xe0,
  AltLeft: 0xe2,
  MetaLeft: 0xe3,
};

export function clampInt(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, Math.round(value)));
}

/**
 * Normalizes a hardware LED speed byte (0=fastest..3=slowest) into UI speed (0=slowest..3=fastest).
 * Fixes the original driver bug where raw hardware values > 3 caused negative UI slider values.
 */
export function hardwareSpeedToUi(hwSpeed: number): number {
  const clamped = clampInt(hwSpeed, 0, 3);
  return 3 - clamped;
}

export function uiSpeedToHardware(uiSpeed: number): number {
  const clamped = clampInt(uiSpeed, 0, 3);
  return 3 - clamped;
}

/**
 * Encodes a 64-byte HID output report for Ant Esports DB40 / M716 RGB lighting.
 * Fixes:
 * - BLMode clamped to 1..14 (original defaulted to invalid BLMode 0)
 * - Speed safely clamped to 0..3 before inversion
 * - Brightness (0..3), Direction (0..1), and Color (0..7) strictly masked
 * - Uses report opcode 0x20 (USB wired) or 0x60 (2.4G wireless dongle)
 */
export function encodeLEDEffectPacket(
  effect: LightingEffectConfig,
  isWirelessDongle: boolean
): Uint8Array {
  const packet = new Uint8Array(HID_PACKET_LENGTH);
  const blMode = clampInt(effect.blMode, 1, 14);
  const direction = effect.blDirection === 1 ? 1 : 0;
  const brightness = clampInt(effect.brightness, 0, 3);
  const hwSpeed = uiSpeedToHardware(effect.speed);
  const color = clampInt(effect.colorIndex, 0, 7);

  packet[0] = isWirelessDongle ? 0x60 : 0x20;
  packet[7] = 0xc0 | (blMode & 0x1f) | ((direction & 0x01) << 5);
  packet[9] = 0x88 | (brightness & 0x07) | ((hwSpeed & 0x07) << 4);
  packet[10] = 0x08 | (color & 0x07);

  return packet;
}

/**
 * Structural equality for lighting configs.
 * Fixes original applyProfile bug relying on JSON.stringify key ordering.
 */
export function areLEDEffectsEqual(
  a: LightingEffectConfig | null | undefined,
  b: LightingEffectConfig | null | undefined
): boolean {
  if (!a || !b) return false;
  return (
    a.blMode === b.blMode &&
    a.blDirection === b.blDirection &&
    a.brightness === b.brightness &&
    a.speed === b.speed &&
    a.colorIndex === b.colorIndex &&
    a.customHex.toLowerCase() === b.customHex.toLowerCase()
  );
}

/**
 * Encodes advanced device settings into a 64-byte HID output report.
 * Fixes original bug where MoveWakeUp wrote bit 7 (128) to byte 14 instead of byte 13!
 */
export function encodeAdvanceSettingsPacket(adv: AdvanceSettings): Uint8Array {
  const packet = new Uint8Array(HID_PACKET_LENGTH);
  packet[0] = 0x20;
  packet[1] = 0x40;
  packet[2] = 0x00;

  packet[11] = (adv.wlPrimarySleepIdx & 0x07) | ((adv.wlDeepSleepIdx & 0x07) << 4);
  packet[12] = (adv.blePrimarySleepIdx & 0x07) | ((adv.bleDeepSleepIdx & 0x07) << 4);

  let flags = (adv.lodHeightMm === 2 ? 1 : 0) & 0x03;
  if (adv.ultraLowDelay) flags |= 1 << 4; // 16
  if (adv.ultraLowPower) flags |= 1 << 5; // 32
  if (adv.rippleControl) flags |= 1 << 6; // 64
  if (adv.moveWakeUp) flags |= 1 << 7; // 128 — FIXED: byte 13, not byte 14!

  packet[13] = flags;
  packet[14] = 0; // Explicitly clean — never corrupted by MoveWakeUp
  return packet;
}

/**
 * Decodes byte 13 advance flags from a device info HID report.
 * Fixes original bug: `!0 & t[13]` coerced `true` to `1`, masking all 4 flags against bit 0!
 */
export function decodeAdvanceFlagsByte(byte13: number): {
  lodHeightMm: 1 | 2;
  ultraLowDelay: boolean;
  ultraLowPower: boolean;
  rippleControl: boolean;
  moveWakeUp: boolean;
} {
  const raw = byte13 & 0xff;
  return {
    lodHeightMm: (raw & 0x03) === 1 ? 2 : 1,
    ultraLowDelay: (raw & (1 << 4)) !== 0,
    ultraLowPower: (raw & (1 << 5)) !== 0,
    rippleControl: (raw & (1 << 6)) !== 0,
    moveWakeUp: (raw & (1 << 7)) !== 0,
  };
}

/**
 * Encodes a single macro operation to its 16-bit hardware opcode.
 * Fixes:
 * - Supports Middle Click ('1'), Side Back ('3'), and Side Forward ('4') (original dropped them to 0!)
 * - Rounds & clamps Delay ms (2..32766ms) cleanly instead of silent truncation/wraparound
 */
export function encodeMacroOp(step: MacroStep): number {
  switch (step.type) {
    case 'KeyDown': {
      const code = KEY_CODE_MAP[step.code];
      return code !== undefined ? 0x2000 | code : 0;
    }
    case 'KeyUp': {
      const code = KEY_CODE_MAP[step.code];
      return code !== undefined ? code : 0;
    }
    case 'MouseDown': {
      switch (step.code) {
        case '0':
          return 0x4181; // Left Click
        case '2':
          return 0x4182; // Right Click
        case '1':
          return 0x4184; // Middle Click (FIXED)
        case '3':
          return 0x4188; // Back / Side 5 (FIXED)
        case '4':
          return 0x4190; // Forward / Side 4 (FIXED)
        default:
          return 0;
      }
    }
    case 'MouseUp': {
      switch (step.code) {
        case '0':
          return 0x4101; // Left Release
        case '2':
          return 0x4102; // Right Release
        case '1':
          return 0x4104; // Middle Release (FIXED)
        case '3':
          return 0x4108; // Back Release (FIXED)
        case '4':
          return 0x4110; // Forward Release (FIXED)
        default:
          return 0;
      }
    }
    case 'Delay': {
      const ms = clampInt(Number(step.code), 2, 32766);
      const ticks = clampInt(Math.round(ms / 2), 1, 16383);
      return 0xc000 | ticks;
    }
  }
}

/**
 * Computes recorded step delay honoring all three modes.
 * Fixes original D5 bug where 'min' mode hardcoded `"10"` and ignored the user's minDelay setting!
 */
export function resolveRecordedDelay(
  elapsedMs: number,
  mode: 'record' | 'default' | 'min',
  defaultDelayMs: number,
  minDelayMs: number
): number {
  const safeElapsed = Math.max(2, Math.round(elapsedMs));
  const safeDefault = clampInt(defaultDelayMs, 2, 5000);
  const safeMin = clampInt(minDelayMs, 2, 5000);

  if (mode === 'default') return safeDefault;
  if (mode === 'min') return Math.max(safeElapsed, safeMin);
  return clampInt(safeElapsed, 2, 32766);
}

/**
 * Encodes a macro into its firmware header + 16-bit step payload preview.
 */
export function encodeMacroFlashPreview(macro: MacroDefinition): Uint8Array {
  const validSteps = macro.steps.filter((s) => encodeMacroOp(s) !== 0);
  const payloadBytes = 2 * (validSteps.length + 2);
  const out = new Uint8Array(16 + payloadBytes);
  out[0] = 0x5a; // Header magic 90
  out[1] = macro.loopType === '0' ? clampInt(macro.cycles, 1, 255) : 0;
  out[2] = (payloadBytes & 0xff) | (macro.loopType === '2' ? 1 : 0);
  out[3] = (payloadBytes >> 8) & 0xff;

  validSteps.forEach((step, idx) => {
    const op = encodeMacroOp(step);
    out[16 + idx * 2] = op & 0xff;
    out[16 + idx * 2 + 1] = (op >> 8) & 0xff;
  });

  const end = 16 + payloadBytes - 4;
  out[end] = 1 | ((payloadBytes - 2) & 0xff);
  out[end + 1] = (macro.loopType === '1' ? 0x68 : 0x70) | (((payloadBytes - 2) >> 8) & 0x07);
  out[end + 2] = 0;
  out[end + 3] = 0;
  return out;
}

export type RapidfireBuilderOptions = {
  id: string;
  name: string;
  pressMs: number;
  releaseMs: number;
  loopType: MacroLoopType;
  cycles: number;
};

/**
 * Builds a clean, hardware-accurate Rapidfire (Left-Click auto-fire) macro.
 * Total period = pressMs + releaseMs -> CPS = 1000 / period.
 */
export function buildRapidfireMacro(opts: RapidfireBuilderOptions): MacroDefinition {
  const pressMs = clampInt(opts.pressMs, 4, 500);
  const releaseMs = clampInt(opts.releaseMs, 4, 500);
  const cycles = clampInt(opts.cycles, 1, 255);
  const cps = Math.round((1000 / (pressMs + releaseMs)) * 10) / 10;
  const now = Date.now();

  return {
    id: opts.id,
    name: opts.name.trim() || `Rapidfire (${cps} CPS)`,
    loopType: opts.loopType,
    cycles,
    isRapidfirePreset: true,
    targetCps: cps,
    createdAt: now,
    updatedAt: now,
    steps: [
      { id: `${opts.id}-s1`, type: 'MouseDown', code: '0', label: 'Left Click' },
      { id: `${opts.id}-s2`, type: 'Delay', code: String(pressMs), label: `${pressMs} ms` },
      { id: `${opts.id}-s3`, type: 'MouseUp', code: '0', label: 'Left Click' },
      { id: `${opts.id}-s4`, type: 'Delay', code: String(releaseMs), label: `${releaseMs} ms` },
    ],
  };
}

/**
 * Computes effective clicks-per-second for a macro that performs at least one Left Click press.
 */
export function calculateMacroCps(macro: MacroDefinition): number {
  const leftClicks = macro.steps.filter((s) => s.type === 'MouseDown' && s.code === '0').length;
  const totalDelayMs = macro.steps
    .filter((s) => s.type === 'Delay')
    .reduce((sum, s) => sum + Math.max(0, Number(s.code) || 0), 0);
  if (leftClicks === 0 || totalDelayMs <= 0) return 0;
  return Math.round((leftClicks / (totalDelayMs / 1000)) * 10) / 10;
}

/**
 * Converts a target CPS (2..50) into balanced press/release delays in ms (even numbers for 2ms hardware resolution).
 */
export function cpsToBalancedDelays(targetCps: number): { pressMs: number; releaseMs: number; actualCps: number } {
  const safeCps = Math.max(2, Math.min(50, targetCps));
  const totalMs = Math.round(1000 / safeCps);
  const pressMs = Math.max(4, Math.round(totalMs / 4) * 2);
  const releaseMs = Math.max(4, Math.round((totalMs - pressMs) / 2) * 2);
  const actualCps = Math.round((1000 / (pressMs + releaseMs)) * 10) / 10;
  return { pressMs, releaseMs, actualCps };
}

/**
 * Ensures at least one button remains bound to Left Click (0x4181).
 * Fixes confusing variable naming (`rightClientOnlyOne`) in the original driver.
 */
export function canRemapButton(
  buttons: ButtonBinding[],
  targetIndex: number,
  nextValue: string
): { allowed: boolean; reason?: 'mustKeepLeftClick' } {
  const target = buttons.find((b) => b.index === targetIndex);
  if (!target) return { allowed: false };
  if (target.value === LEFT_CLICK_VALUE && nextValue !== LEFT_CLICK_VALUE) {
    const leftCount = buttons.filter((b) => b.value === LEFT_CLICK_VALUE).length;
    if (leftCount <= 1) {
      return { allowed: false, reason: 'mustKeepLeftClick' };
    }
  }
  return { allowed: true };
}

/**
 * Fixes the off-by-one selection bug in the original macro delete handler:
 * original used `k - 1 <= 0 ? c[k + 1] : c[k - 1]`, which skipped index 0 when deleting index 1!
 */
export function getNextSelectedMacroAfterDelete(
  macros: MacroDefinition[],
  deletingId: string,
  activeId: string | null
): string | null {
  const remaining = macros.filter((m) => m.id !== deletingId);
  if (remaining.length === 0) return null;
  if (activeId !== deletingId) return activeId;
  const oldIndex = macros.findIndex((m) => m.id === deletingId);
  const nextIndex = Math.min(oldIndex, remaining.length - 1);
  return remaining[Math.max(0, nextIndex)].id;
}

export function formatHexPacket(bytes: Uint8Array | number[], limit = 16): string {
  const slice = Array.from(bytes).slice(0, limit);
  return slice.map((b) => b.toString(16).toUpperCase().padStart(2, '0')).join(' ');
}

export function encodeDpiPacket(dpiStages: number[], activeLevel: number, isWirelessDongle: boolean): Uint8Array {
  const packet = new Uint8Array(HID_PACKET_LENGTH);
  packet[0] = isWirelessDongle ? 0x62 : 0x22;
  packet[1] = 0x80 | clampInt(activeLevel - 1, 0, 7);
  for (let i = 0; i < Math.min(dpiStages.length, 8); i++) {
    const regVal = clampInt(Math.round((dpiStages[i] - 200) / 200), 3, 59);
    packet[2 + i] = regVal;
  }
  return packet;
}

export function sanitizeMacroName(name: string, existingNames: string[]): string {
  const base = name.trim() || 'Macro';
  const taken = new Set(existingNames.map((n) => n.toLowerCase()));
  if (!taken.has(base.toLowerCase())) return base;
  let counter = 2;
  while (taken.has(`${base} ${counter}`.toLowerCase())) {
    counter++;
  }
  return `${base} ${counter}`;
}
