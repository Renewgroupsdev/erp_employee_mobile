import { useCallback, useEffect, useRef, useState } from 'react';

import { scanQrCode, ScanResult } from '../service/qrScanner';

export interface ScannedItem extends ScanResult {
  id: number;
}

/** Scanned QR list + scan action. Duplicates are kept; new scans go to the end. */
export const useQrScanner = () => {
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
      const outcome = await scanQrCode();
      if (!mounted.current) {
        return;
      }
      if (outcome.status === 'success') {
        setItems(cur => [...cur, { ...outcome.result, id: nextId.current++ }]);
      } else if (outcome.status === 'empty') {
        setMessage('That QR code has no readable text.');
      } else if (outcome.status === 'error') {
        setMessage(outcome.message);
      } // cancelled: no message
    } finally {
      busy.current = false;
      if (mounted.current) {
        setScanning(false);
      }
    }
  }, []);

  const remove = useCallback((id: number) => setItems(cur => cur.filter(i => i.id !== id)), []);
  const clear = useCallback(() => setItems([]), []);

  return { items, scanning, message, scan, remove, clear };
};
