import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { ATTENDANCE_CONFIG } from '../constants/appConstants';
import NativeDeviceSecurity from './specs/NativeDeviceSecurity';

/** Why marking attendance is blocked */
export type SecurityIssue = 'mock_location' | 'vpn' | 'check_failed';

export const SECURITY_ISSUES: Record<SecurityIssue, { title: string; fix: string }> = {
  mock_location: {
    title: 'Fake GPS / mock location detected',
    fix: 'Turn off or uninstall the fake GPS app, and remove it from Developer options → “Select mock location app”.',
  },
  vpn: {
    title: 'VPN is turned on',
    fix: 'Turn off VPN in your phone settings (or disconnect the VPN app).',
  },
  check_failed: {
    title: 'Couldn’t verify your connection',
    fix: 'Close other apps that change your network, then try again.',
  },
};

export const DeviceSecurity = {
  /** true / false, or null when the check can't run (module missing / error) */
  async isVpnActive(): Promise<boolean | null> {
    if (!NativeDeviceSecurity) {
      if (__DEV__) {
        console.warn('[security] DeviceSecurity native module not found. Rebuild the app.');
      }
      return null;
    }
    try {
      return await NativeDeviceSecurity.isVpnActive();
    } catch {
      return null;
    }
  },

  /** Id of this phone, or null when it can't be read (module missing / error) */
  getDeviceId(): string | null {
    try {
      return NativeDeviceSecurity?.getDeviceId() || null;
    } catch {
      return null;
    }
  },

  /**
   * Problems that block attendance.
   * mocked = from the GPS reading (Coordinates.mocked)
   * vpn    = result of isVpnActive()
   */
  getIssues(mocked: boolean | undefined, vpn: boolean | null): SecurityIssue[] {
    const issues: SecurityIssue[] = [];
    if (ATTENDANCE_CONFIG.BLOCK_MOCK_LOCATION && mocked) {
      issues.push('mock_location');
    }
    if (ATTENDANCE_CONFIG.BLOCK_VPN) {
      if (vpn === true) {
        issues.push('vpn');
      } else if (vpn === null && ATTENDANCE_CONFIG.BLOCK_IF_SECURITY_CHECK_FAILS) {
        issues.push('check_failed');
      }
    }
    return issues;
  },
};

/**
 * Keeps the VPN status fresh while a screen is open:
 * on open, when the app comes back to the front, and every SECURITY_RECHECK_MS.
 */
export const useVpnStatus = () => {
  // undefined = first check still running
  const [vpn, setVpn] = useState<boolean | null | undefined>(undefined);
  const mountedRef = useRef(true);

  const check = useCallback(async () => {
    const result = await DeviceSecurity.isVpnActive();
    if (mountedRef.current) {
      setVpn(result);
    }
    return result;
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    check();
    const timer = setInterval(check, ATTENDANCE_CONFIG.SECURITY_RECHECK_MS);
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') {
        check();
      }
    });
    return () => {
      mountedRef.current = false;
      clearInterval(timer);
      subscription.remove();
    };
  }, [check]);

  return { vpn, checking: vpn === undefined, check };
};
