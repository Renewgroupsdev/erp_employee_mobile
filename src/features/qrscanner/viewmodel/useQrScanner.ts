import { useCallback, useEffect, useRef, useState } from 'react';

import { scanCode, ScanMode, ScanResult } from '../service/qrScanner';

/** One row per distinct code. Scanning the same code again raises `qty` instead of adding a row. */
export interface ScannedItem extends ScanResult {
  /** The code itself (unique in the list) */
  id: string;
  qty: number;
}

/** Scanned list + scan action. Same code = same row (qty + 1); new codes go to the end and start ticked. */
export const useQrScanner = () => {
  const [mode, setMode] = useState<ScanMode>('barcode');
  const [items, setItems] = useState<ScannedItem[]>([]);
  /** Ids of the rows the user ticked */
  const [selected, setSelected] = useState<string[]>([]);
  const [scanning, setScanning] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const busy = useRef(false); // one scanner session at a time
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
        const r = outcome.result;
        setItems(cur => (cur.some(i => i.id === r.value) ? cur.map(i => (i.id === r.value ? { ...i, qty: i.qty + 1 } : i)) : [...cur, { ...r, id: r.value, qty: 1 }]));
        setSelected(cur => (cur.includes(r.value) ? cur : [...cur, r.value]));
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

  const remove = useCallback((id: string) => {
    setItems(cur => cur.filter(i => i.id !== id));
    setSelected(cur => cur.filter(x => x !== id));
  }, []);
  const clear = useCallback(() => {
    setItems([]);
    setSelected([]);
  }, []);
  const toggle = useCallback((id: string) => setSelected(cur => (cur.includes(id) ? cur.filter(x => x !== id) : [...cur, id])), []);
  const setAll = useCallback((on: boolean) => setSelected(on ? items.map(i => i.id) : []), [items]);
  const setQty = useCallback((id: string, qty: number) => setItems(cur => cur.map(i => (i.id === id ? { ...i, qty: Math.max(1, qty) } : i))), []);

  return { mode, changeMode, items, selected, toggle, setAll, setQty, scanning, message, scan, remove, clear };
};
