import test from 'node:test';
import assert from 'node:assert/strict';
import {
  areLEDEffectsEqual,
  buildRapidfireMacro,
  calculateMacroCps,
  canRemapButton,
  cpsToBalancedDelays,
  decodeAdvanceFlagsByte,
  encodeAdvanceSettingsPacket,
  encodeLEDEffectPacket,
  encodeMacroOp,
  getNextSelectedMacroAfterDelete,
  hardwareSpeedToUi,
  LEFT_CLICK_VALUE,
  resolveRecordedDelay,
  RIGHT_CLICK_VALUE,
} from './protocol';
import type { ButtonBinding, LightingEffectConfig, MacroDefinition } from '../types/driver';

test('encodeLEDEffectPacket clamps invalid BLMode 0 to 1 and packs bytes correctly', () => {
  const effect: LightingEffectConfig = {
    blMode: 0, // invalid mode from original driver fallback
    blDirection: 1,
    brightness: 3,
    speed: 3, // fastest UI speed -> hardware 0
    colorIndex: 5,
    customHex: '#f59e0b',
  };
  const wired = encodeLEDEffectPacket(effect, false);
  assert.equal(wired[0], 0x20);
  assert.equal(wired[7], 0xc0 | 1 | (1 << 5));
  assert.equal(wired[9], 0x88 | 3 | (0 << 4));
  assert.equal(wired[10], 0x08 | 5);

  const dongle = encodeLEDEffectPacket({ ...effect, blMode: 14, blDirection: 0, speed: 0 }, true);
  assert.equal(dongle[0], 0x60);
  assert.equal(dongle[7], 0xc0 | 14);
  assert.equal(dongle[9], 0x88 | 3 | (3 << 4));
});

test('hardwareSpeedToUi never yields negative values when firmware returns > 3', () => {
  assert.equal(hardwareSpeedToUi(0), 3);
  assert.equal(hardwareSpeedToUi(3), 0);
  assert.equal(hardwareSpeedToUi(7), 0);
  assert.equal(hardwareSpeedToUi(-2), 3);
});

test('areLEDEffectsEqual ignores object key order unlike JSON.stringify', () => {
  const a: LightingEffectConfig = {
    blMode: 3,
    blDirection: 0,
    brightness: 2,
    speed: 1,
    colorIndex: 2,
    customHex: '#F59E0B',
  };
  const b: LightingEffectConfig = {
    customHex: '#f59e0b',
    colorIndex: 2,
    speed: 1,
    brightness: 2,
    blDirection: 0,
    blMode: 3,
  };
  assert.equal(areLEDEffectsEqual(a, b), true);
  assert.equal(areLEDEffectsEqual(a, { ...b, blMode: 6 }), false);
});

test('encodeAdvanceSettingsPacket writes MoveWakeUp to byte 13 instead of byte 14', () => {
  const packet = encodeAdvanceSettingsPacket({
    lodHeightMm: 2,
    ultraLowDelay: true,
    ultraLowPower: false,
    rippleControl: true,
    moveWakeUp: true,
    wlPrimarySleepIdx: 2,
    wlDeepSleepIdx: 4,
    blePrimarySleepIdx: 1,
    bleDeepSleepIdx: 3,
    debounceMs: 4,
  });
  assert.equal(packet[14], 0);
  assert.equal(packet[13], 1 | 16 | 64 | 128);

  const decoded = decodeAdvanceFlagsByte(packet[13]);
  assert.deepEqual(decoded, {
    lodHeightMm: 2,
    ultraLowDelay: true,
    ultraLowPower: false,
    rippleControl: true,
    moveWakeUp: true,
  });
});

test('decodeAdvanceFlagsByte fixes original !0 & byte[13] bug', () => {
  const onlyUltraLowPower = decodeAdvanceFlagsByte(32);
  assert.equal(onlyUltraLowPower.ultraLowPower, true);
  assert.equal(onlyUltraLowPower.ultraLowDelay, false);
  assert.equal(onlyUltraLowPower.rippleControl, false);
  assert.equal(onlyUltraLowPower.moveWakeUp, false);
});

test('encodeMacroOp encodes middle/side mouse buttons and clamps odd delays cleanly', () => {
  assert.equal(encodeMacroOp({ id: '1', type: 'MouseDown', code: '1', label: 'Middle' }), 0x4184);
  assert.equal(encodeMacroOp({ id: '2', type: 'MouseUp', code: '1', label: 'Middle' }), 0x4104);
  assert.equal(encodeMacroOp({ id: '3', type: 'MouseDown', code: '3', label: 'Back' }), 0x4188);
  assert.equal(encodeMacroOp({ id: '4', type: 'MouseDown', code: '4', label: 'Forward' }), 0x4190);
  // Delay 25ms rounds to 13 ticks (26ms) -> 0xC000 | 13
  assert.equal(encodeMacroOp({ id: '5', type: 'Delay', code: '25', label: '25 ms' }), 0xc000 | 13);
  // Huge delay clamps to max 16383 ticks without wrapping
  assert.equal(encodeMacroOp({ id: '6', type: 'Delay', code: '99999', label: '99999 ms' }), 0xc000 | 16383);
});

test('resolveRecordedDelay respects minDelay instead of hardcoding 10ms', () => {
  assert.equal(resolveRecordedDelay(4, 'min', 15, 28), 28);
  assert.equal(resolveRecordedDelay(60, 'min', 15, 28), 60);
  assert.equal(resolveRecordedDelay(60, 'default', 18, 28), 18);
  assert.equal(resolveRecordedDelay(60, 'record', 18, 28), 60);
});

test('buildRapidfireMacro and cpsToBalancedDelays calculate accurate rapid Left Click CPS', () => {
  const delays = cpsToBalancedDelays(20);
  assert.equal(delays.pressMs + delays.releaseMs, 50);
  const macro = buildRapidfireMacro({
    id: 'rf-1',
    name: 'Rapidfire Side Button',
    pressMs: delays.pressMs,
    releaseMs: delays.releaseMs,
    loopType: '1',
    cycles: 1,
  });
  assert.equal(macro.steps.length, 4);
  assert.equal(macro.steps[0].type, 'MouseDown');
  assert.equal(macro.steps[0].code, '0');
  assert.equal(macro.steps[2].type, 'MouseUp');
  assert.equal(calculateMacroCps(macro), 20);
});

test('canRemapButton prevents removing the only Left Click binding', () => {
  const buttons: ButtonBinding[] = [
    {
      index: 0,
      id: 'b0',
      defaultLabelEn: 'Left Click',
      defaultLabelZh: '左键',
      value: LEFT_CLICK_VALUE,
      labelEn: 'Left Click',
      labelZh: '左键',
      category: 'mouse',
    },
    {
      index: 1,
      id: 'b1',
      defaultLabelEn: 'Right Click',
      defaultLabelZh: '右键',
      value: RIGHT_CLICK_VALUE,
      labelEn: 'Right Click',
      labelZh: '右键',
      category: 'mouse',
    },
  ];
  assert.equal(canRemapButton(buttons, 0, '0x0000').allowed, false);
  assert.equal(canRemapButton(buttons, 1, '0x0000').allowed, true);
});

test('getNextSelectedMacroAfterDelete fixes off-by-one selection when deleting index 1', () => {
  const mk = (id: string): MacroDefinition => ({
    id,
    name: id,
    loopType: '1',
    cycles: 1,
    steps: [],
    createdAt: 0,
    updatedAt: 0,
  });
  const list = [mk('m0'), mk('m1'), mk('m2')];
  assert.equal(getNextSelectedMacroAfterDelete(list, 'm1', 'm1'), 'm2');
  assert.equal(getNextSelectedMacroAfterDelete(list, 'm0', 'm0'), 'm1');
  assert.equal(getNextSelectedMacroAfterDelete(list, 'm2', 'm2'), 'm1');
  assert.equal(getNextSelectedMacroAfterDelete([mk('only')], 'only', 'only'), null);
});
