import { DataScanner } from 'react-native-data-scanner';

/** One successful scan */
export interface ScanResult {
  value: string;
  /** barcode format reported by the scanner, e.g. "qr" */
  format: string;
}

export type ScanOutcome =
  | { status: 'success'; result: ScanResult }
  | { status: 'cancelled' }
  | { status: 'empty' }
  | { status: 'error'; message: string };

/**
 * Opens the phone's native scanner (Android: Google code scanner, no camera permission;
 * iOS 16+: VisionKit DataScanner) and resolves with the first QR code read.
 * The library rejects when the user cancels, so cancel is recognised by its message.
 */
export const scanQrCode = async (): Promise<ScanOutcome> => {
  try {
    const barcode = await DataScanner.scanBarcode({ targetFormats: ['qr'], enableAutoZoom: true });
    const value = barcode.value?.trim() ?? '';
    return value ? { status: 'success', result: { value, format: barcode.format } } : { status: 'empty' };
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    if (/cancel/i.test(message)) {
      return { status: 'cancelled' };
    }
    if (/decoded string value/i.test(message)) {
      return { status: 'empty' };
    }
    return { status: 'error', message: friendly(message) };
  }
};

const friendly = (message: string) => {
  if (/already in progress/i.test(message)) {
    return 'A scan is already open.';
  }
  if (/iOS 16/i.test(message) || /not supported/i.test(message)) {
    return 'QR scanning is not supported on this device.';
  }
  if (/permission|unavailable/i.test(message)) {
    return 'Camera is unavailable. Allow camera access in Settings and try again.';
  }
  return 'Could not scan. Please try again.';
};
