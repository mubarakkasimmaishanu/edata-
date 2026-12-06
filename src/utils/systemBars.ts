import { Capacitor, registerPlugin } from '@capacitor/core';

interface SystemBarsPlugin {
  setAppearance(options: {
    statusBarColor: string;
    navigationBarColor?: string;
    lightStatusBarIcons: boolean;
    lightNavigationBarIcons?: boolean;
    theme?: 'dark' | 'light';
  }): Promise<void>;
}

const SystemBars = registerPlugin<SystemBarsPlugin>('SystemBars');

export interface SyncSystemBarsOptions {
  persist?: boolean;
  statusBarColor?: string;
  navigationBarColor?: string;
}

/**
 * Sync native Android/iOS system bars (status bar + navigation bar) with the active UI theme.
 */
export function syncSystemBars(
  mode: 'dark' | 'light',
  options?: SyncSystemBarsOptions
): void {
  if (!Capacitor.isNativePlatform()) return;

  const isLight = mode === 'light';
  const statusBarColor = options?.statusBarColor ?? (isLight ? '#ffffff' : '#0f172a');
  const navigationBarColor = options?.navigationBarColor ?? (isLight ? '#f4f7fb' : '#0f172a');

  if (Capacitor.getPlatform() === 'android') {
    if (Capacitor.isPluginAvailable('SystemBars')) {
      SystemBars.setAppearance({
        statusBarColor,
        navigationBarColor,
        lightStatusBarIcons: isLight,
        lightNavigationBarIcons: isLight,
        ...(options?.persist !== false ? { theme: mode } : {}),
      }).catch(() => {});
      return;
    }

    // Older APKs without SystemBars keep a hardcoded #0f172a bar background;
    // keep status bar icons white so they stay legible until the app updates.
    import('@capacitor/status-bar')
      .then(({ StatusBar, Style }) => {
        StatusBar.setStyle({ style: Style.Dark }).catch(() => {});
      })
      .catch(() => {});
    return;
  }

  import('@capacitor/status-bar')
    .then(({ StatusBar, Style }) => {
      StatusBar.setStyle({ style: isLight ? Style.Light : Style.Dark }).catch(() => {});
    })
    .catch(() => {});
}
