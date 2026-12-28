/**
 * Device transport bridge supporting:
 * 1. Electron desktop IPC (`window.electronAPI`) when running inside the Windows Electron shell
 * 2. Native WebHID (`navigator.hid`) in Chromium browsers for direct USB/2.4G dongle access
 * 3. Safe simulated DB40 fallback so the UI never crashes when no physical mouse is attached
 */

type ElectronBridge = {
  isElectron?: boolean;
  sendReport?: (reportId: number, data: number[]) => Promise<{ ok: boolean; error?: string }>;
  getDeviceInfo?: () => Promise<{ name: string; modelId: string; firmwareVersion: string } | null>;
};

type HidDeviceLike = {
  productName?: string;
  vendorId: number;
  productId: number;
  opened: boolean;
  open: () => Promise<void>;
  close: () => Promise<void>;
  sendReport: (reportId: number, data: BufferSource) => Promise<void>;
};

type NavigatorWithHid = Navigator & {
  hid?: {
    requestDevice: (opts: { filters: Array<{ vendorId?: number; productId?: number }> }) => Promise<HidDeviceLike[]>;
    getDevices: () => Promise<HidDeviceLike[]>;
  };
};

let activeHidDevice: HidDeviceLike | null = null;

export function getElectronBridge(): ElectronBridge | null {
  if (typeof window === 'undefined') return null;
  const w = window as Window & { electronAPI?: ElectronBridge };
  return w.electronAPI ?? null;
}

export function isWebHidSupported(): boolean {
  if (typeof navigator === 'undefined') return false;
  return Boolean((navigator as NavigatorWithHid).hid);
}

export async function connectPhysicalMouse(): Promise<{
  ok: boolean;
  mode: 'webhid' | 'electron' | 'simulated';
  deviceName?: string;
  modelId?: string;
  error?: string;
}> {
  const electron = getElectronBridge();
  if (electron?.getDeviceInfo) {
    try {
      const info = await electron.getDeviceInfo();
      if (info) {
        return {
          ok: true,
          mode: 'electron',
          deviceName: info.name,
          modelId: info.modelId,
        };
      }
      return {
        ok: false,
        mode: 'electron',
        error: 'No Ant Esports DB40 mouse detected by Electron HID bridge.',
      };
    } catch (err) {
      return {
        ok: false,
        mode: 'electron',
        error: err instanceof Error ? err.message : 'Electron bridge error.',
      };
    }
  }

  if (!isWebHidSupported()) {
    return {
      ok: false,
      mode: 'simulated',
      error: 'WebHID is not supported in this browser. Open in Chrome or Edge on desktop to connect a physical mouse, or continue in Simulator mode.',
    };
  }

  try {
    const nav = navigator as NavigatorWithHid;
    const devices = await nav.hid!.requestDevice({ filters: [] });
    if (!devices || devices.length === 0) {
      return {
        ok: false,
        mode: 'simulated',
        error: 'Device selection cancelled. Continuing in Simulator mode.',
      };
    }
    const dev = devices[0];
    if (!dev.opened) {
      await dev.open();
    }
    activeHidDevice = dev;
    return {
      ok: true,
      mode: 'webhid',
      deviceName: dev.productName || 'Ant Esports DB40',
      modelId: `0x${dev.vendorId.toString(16).padStart(4, '0')}${dev.productId.toString(16).padStart(4, '0')}`,
    };
  } catch (err) {
    return {
      ok: false,
      mode: 'simulated',
      error: err instanceof Error ? err.message : 'Failed to open WebHID device.',
    };
  }
}

export async function disconnectPhysicalMouse(): Promise<void> {
  if (activeHidDevice) {
    try {
      if (activeHidDevice.opened) await activeHidDevice.close();
    } catch {
      // Ignore close error on detached USB cable
    }
    activeHidDevice = null;
  }
}

export async function sendHidReport(
  reportId: number,
  packet: Uint8Array
): Promise<{ ok: boolean; error?: string; simulated?: boolean }> {
  const electron = getElectronBridge();
  if (electron?.sendReport) {
    try {
      return await electron.sendReport(reportId, Array.from(packet));
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Electron IPC send failed.' };
    }
  }

  if (activeHidDevice && activeHidDevice.opened) {
    try {
      const buffer = new Uint8Array(packet.length);
      buffer.set(packet);
      await activeHidDevice.sendReport(reportId, buffer);
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'WebHID sendReport failed.' };
    }
  }

  return { ok: true, simulated: true };
}
