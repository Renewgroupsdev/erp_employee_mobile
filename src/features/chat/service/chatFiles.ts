import { errorCodes, isErrorWithCode, pick } from '@react-native-documents/picker';
import { launchCamera, launchImageLibrary } from 'react-native-image-picker';

import { ChatFile, MAX_FILE_BYTES, MAX_FILES } from '../model/chat.types';
import { sizeText } from '../model/chat.utils';

export type FileSource = 'camera' | 'gallery' | 'document';

/** Large photos are made smaller by the phone before they are sent */
const PHOTO = { mediaType: 'photo', quality: 0.8, maxWidth: 1600, maxHeight: 1600 } as const;

const pickPhotos = async (source: 'camera' | 'gallery', room: number): Promise<ChatFile[]> => {
  const res = source === 'camera' ? await launchCamera(PHOTO) : await launchImageLibrary({ ...PHOTO, selectionLimit: room });
  if (res.didCancel) {
    return [];
  }
  if (res.errorCode) {
    throw new Error(
      res.errorCode === 'permission'
        ? 'Camera or photo permission is off. Allow it for this app in Settings and try again.'
        : res.errorCode === 'camera_unavailable'
          ? 'Camera is not available on this device.'
          : 'Could not get the photo. Please try again.',
    );
  }
  return (res.assets ?? []).flatMap((a, i) =>
    a.uri
      ? [{ kind: 'image' as const, uri: a.uri, name: a.fileName ?? `photo-${Date.now()}-${i + 1}.jpg`, mime: a.type ?? 'image/jpeg', size: a.fileSize ?? 0, width: a.width, height: a.height }]
      : [],
  );
};

const pickDocuments = async (): Promise<ChatFile[]> => {
  try {
    const picked = await pick({ mode: 'import', allowMultiSelection: true });
    return picked.map(f => {
      const mime = f.type ?? 'application/octet-stream';
      return { kind: mime.startsWith('image/') ? 'image' : 'file', uri: f.uri, name: f.name ?? 'file', mime, size: f.size ?? 0 };
    });
  } catch (e) {
    if (isErrorWithCode(e) && e.code === errorCodes.OPERATION_CANCELED) {
      return [];
    }
    if (__DEV__) {
      console.warn('[chat] file picker failed', e);
    }
    throw new Error('Could not get the file. Please try again.');
  }
};

/** [] = cancelled. used = files already attached. Throws an Error with a message for the user. */
export const pickChatFiles = async (source: FileSource, used: number): Promise<ChatFile[]> => {
  const room = MAX_FILES - used;
  const tooMany = `You can send ${MAX_FILES} files in one message.`;
  if (room <= 0) {
    throw new Error(tooMany);
  }
  const files = source === 'document' ? await pickDocuments() : await pickPhotos(source, room);
  if (files.length > room) {
    throw new Error(tooMany);
  }
  const big = files.find(f => f.size > MAX_FILE_BYTES);
  if (big) {
    throw new Error(`${big.name} is ${sizeText(big.size)}. A file can be ${sizeText(MAX_FILE_BYTES)} at most.`);
  }
  return files;
};
