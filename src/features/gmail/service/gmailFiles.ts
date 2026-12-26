import { errorCodes, isErrorWithCode, pick } from '@react-native-documents/picker';

import { GmailFile } from '../model/gmail.types';

/** All files of one email together. Gmail takes 25 MB; the app holds files in memory, so it stays below that. */
export const MAX_FILES_BYTES = 15 * 1024 * 1024;

export const sizeText = (bytes: number) =>
  bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1).replace('.0', '')} MB`;

const readBase64 = async (uri: string): Promise<{ data: string; size: number }> => {
  const blob = await (await fetch(uri)).blob();
  try {
    const url = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(blob);
    });
    return { data: url.slice(url.indexOf(',') + 1), size: blob.size };
  } finally {
    (blob as Blob & { close(): void }).close(); // frees the native copy (React Native only)
  }
};

let nextKey = 1;

/** Opens the phone's file browser and reads the chosen files. [] = cancelled. used = bytes already attached. */
export const pickFiles = async (used: number): Promise<GmailFile[]> => {
  const tooBig = () => new Error(`Files can be ${sizeText(MAX_FILES_BYTES)} together at most.`);
  let picked;
  try {
    picked = await pick({ mode: 'import', allowMultiSelection: true });
  } catch (e) {
    if (isErrorWithCode(e) && e.code === errorCodes.OPERATION_CANCELED) {
      return [];
    }
    if (__DEV__) {
      console.warn('[gmail] file picker failed', e);
    }
    throw new Error('Could not get the file. Please try again.');
  }
  if (picked.reduce((sum, f) => sum + (f.size ?? 0), used) > MAX_FILES_BYTES) {
    throw tooBig(); // before reading: a huge file would fill the memory
  }
  const files: GmailFile[] = [];
  let total = used;
  for (const f of picked) {
    const name = f.name ?? 'file';
    const { data, size } = await readBase64(f.uri).catch(() => {
      throw new Error(`Could not read ${name}.`);
    });
    total += size;
    if (total > MAX_FILES_BYTES) {
      throw tooBig();
    }
    files.push({ key: `new-${nextKey++}`, name, mime: f.type ?? 'application/octet-stream', size, data });
  }
  return files;
};
