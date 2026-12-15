import { errorCodes, isErrorWithCode, pick, types } from '@react-native-documents/picker';
import { launchCamera, launchImageLibrary } from 'react-native-image-picker';
import { AppAlert } from '../../../shared/alert';

export interface PickedFile {
  uri: string;
  name: string;
  type: string;
}

const choose = (title: string, message: string, options: string[]): Promise<number> =>
  new Promise(resolve => {
    AppAlert.show(title, message, [
      ...options.map((label, i) => ({ text: label, onPress: () => resolve(i) })),
      { text: 'Cancel', style: 'cancel', onPress: () => resolve(-1) },
    ] as never);
  });

/**
 * Photo: camera or gallery (react-native-image-picker).
 * Document (history / KYC): camera, gallery or a file such as PDF (@react-native-documents/picker).
 */
export const pickFile = async (kind: 'photo' | 'history_document'): Promise<PickedFile | null> => {
  let source = 1;
  if (kind === 'photo') {
    source = await choose('Add profile photo', 'Choose a source', ['Camera', 'Gallery']);
  } else {
    source = await choose('Upload document', 'Choose a source', ['Camera', 'Gallery', 'PDF / file']);
    if (source === 2) {
      return pickDocument();
    }
  }
  if (source < 0) {
    return null;
  }
  try {
    const options = { mediaType: 'photo' as const, quality: 0.8 as const, maxWidth: 1600, maxHeight: 1600 };
    const res = source === 0 ? await launchCamera({ ...options, cameraType: kind === 'photo' ? 'front' : 'back' }) : await launchImageLibrary({ ...options, selectionLimit: 1 });
    if (res.didCancel) return null;
    if (res.errorCode) {
      AppAlert.show('Could not open', res.errorMessage ?? 'Permission denied or unavailable.');
      return null;
    }
    const a = res.assets?.[0];
    if (!a?.uri) return null;
    return { uri: a.uri, name: a.fileName ?? `${kind}-${Date.now()}.jpg`, type: a.type ?? 'image/jpeg' };
  } catch {
    AppAlert.show('Could not open', 'Unable to open the picker.');
    return null;
  }
};

/** PDF or image from the phone's file browser. The file is copied into the app cache so it can be uploaded. */
const pickDocument = async (): Promise<PickedFile | null> => {
  try {
    const [f] = await pick({ type: [types.pdf, types.images], mode: 'import' });
    if (!f?.uri) {
      return null;
    }
    return { uri: f.uri, name: f.name ?? `document-${Date.now()}`, type: f.type ?? 'application/octet-stream' };
  } catch (e) {
    if (!(isErrorWithCode(e) && e.code === errorCodes.OPERATION_CANCELED)) {
      AppAlert.show('Could not open', 'Unable to open the file browser.');
    }
    return null;
  }
};
