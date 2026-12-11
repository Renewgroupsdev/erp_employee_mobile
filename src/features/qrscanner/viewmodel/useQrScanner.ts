import { useCallback, useEffect, useRef, useState } from 'react';

import { scanCode, ScanMode, ScanResult } from '../service/qrScanner';

export interface ScannedItem extends ScanResult {
  id: number;
}

/** Scanned list + scan action for the chosen mode (QR or barcode). Duplicates are kept; new scans go to the end. */
export const useQrScanner = () => {
  const [mode, setMode] = useState<ScanMode>('qr');
  const [items, setItems] = useState<ScannedItem[]>([]);
  const [scanning, setScanning] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const busy = useRef(false); // one scanner session at a time
  const nextId = useRef(1);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const scan = useCallback(async () => {
    if (busy.current) {
      return;
    }
    busy.current = true;
    setScanning(true);
    setMessage(null);
    try {
      const outcome = await scanCode(mode);
      if (!mounted.current) {
        return;
      }
      if (outcome.status === 'success') {
        setItems(cur => [...cur, { ...outcome.result, id: nextId.current++ }]);
      } else if (outcome.status === 'empty') {
        setMessage('That code has no readable text.');
      } else if (outcome.status === 'error') {
        setMessage(outcome.message);
      } // cancelled: no message
    } finally {
      busy.current = false;
      if (mounted.current) {
        setScanning(false);
      }
    }
  }, [mode]);

  const changeMode = useCallback((next: ScanMode) => {
    if (!busy.current) {
      setMode(next);
      setMessage(null);
    }
  }, []);

  const remove = useCallback((id: number) => setItems(cur => cur.filter(i => i.id !== id)), []);
  const clear = useCallback(() => setItems([]), []);

  return { mode, changeMode, items, scanning, message, scan, remove, clear };
};
