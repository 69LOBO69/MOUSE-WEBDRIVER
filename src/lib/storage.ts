import { createDefaultProfile } from '../data/db40Spec';
import type { DriverPreferences, DriverProfile } from '../types/driver';

const PROFILE_KEY = 'antesports_db40_profile_v1';
const PREFS_KEY = 'antesports_db40_prefs_v1';

export function loadProfile(): DriverProfile {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) return createDefaultProfile();
    const parsed = JSON.parse(raw) as Partial<DriverProfile>;
    const fallback = createDefaultProfile();
    return {
      ...fallback,
      ...parsed,
      lighting: { ...fallback.lighting, ...(parsed.lighting ?? {}) },
      advance: { ...fallback.advance, ...(parsed.advance ?? {}) },
      buttons: Array.isArray(parsed.buttons) && parsed.buttons.length === 8 ? parsed.buttons : fallback.buttons,
      macros: Array.isArray(parsed.macros) ? parsed.macros : fallback.macros,
      dpiStages:
        Array.isArray(parsed.dpiStages) && parsed.dpiStages.length === 6
          ? parsed.dpiStages
          : fallback.dpiStages,
    };
  } catch {
    return createDefaultProfile();
  }
}

export function saveProfile(profile: DriverProfile): void {
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore quota errors in restricted private browsing
  }
}

export function loadPreferences(): DriverPreferences {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) {
      return {
        language: 'en', // FIXED: always defaults to English, never hardcoded Chinese
        theme: 'dark',
        activeProfileId: 'profile-1',
      };
    }
    const parsed = JSON.parse(raw) as Partial<DriverPreferences>;
    return {
      language: parsed.language === 'zh' ? 'zh' : 'en',
      theme: parsed.theme === 'light' ? 'light' : 'dark',
      activeProfileId: parsed.activeProfileId || 'profile-1',
    };
  } catch {
    return {
      language: 'en',
      theme: 'dark',
      activeProfileId: 'profile-1',
    };
  }
}

export function savePreferences(prefs: DriverPreferences): void {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage errors
  }
}
