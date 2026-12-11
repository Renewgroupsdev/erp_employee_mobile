import { DataScanner, TargetBarcodeFormat } from 'react-native-data-scanner';

/** What the user wants to read */
export type ScanMode = 'qr' | 'barcode';

/** One successful scan */
export interface ScanResult {
  value: string;
  /** barcode format reported by the scanner, e.g. "qr", "ean-13" */
  format: string;
  mode: ScanMode;
}

export type ScanOutcome =
  | { status: 'success'; result: ScanResult }
  | { status: 'cancelled' }
  | { status: 'empty' }
  | { status: 'error'; message: string };

/** QR mode reads only QR codes; barcode mode reads the common 1D / 2D product codes */
const FORMATS: Record<ScanMode, TargetBarcodeFormat[]> = {
  qr: ['qr'],
  barcode: ['code-128', 'code-39', 'code-93', 'codabar', 'ean-13', 'ean-8', 'itf', 'upc-a', 'upc-e', 'pdf-417', 'data-matrix', 'aztec'],
};

export const MODE_LABEL: Record<ScanMode, string> = { qr: 'QR Code', barcode: 'Barcode' };

/**
 * Opens the phone's native scanner (Android: Google code scanner, no camera permission;
 * iOS 16+: VisionKit DataScanner) and resolves with the first code read in `mode`.
 * The library rejects when the user cancels, so cancel is recognised by its message.
 */
export const scanCode = async (mode: ScanMode): Promise<ScanOutcome> => {
  try {
    const barcode = await DataScanner.scanBarcode({ targetFormats: FORMATS[mode], enableAutoZoom: true });
    const value = barcode.value?.trim() ?? '';
    return value ? { status: 'success', result: { value, format: barcode.format, mode } } : { status: 'empty' };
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
    return 'Scanning is not supported on this device.';
  }
  if (/permission|unavailable/i.test(message)) {
    return 'Camera is unavailable. Allow camera access in Settings and try again.';
  }
  return 'Could not scan. Please try again.';
};
