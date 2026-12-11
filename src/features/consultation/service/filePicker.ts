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
 * Photo: camera or gallery. History document: gallery (images only, since the installed
 * `react-native-image-picker` cannot pick PDFs; add `@react-native-documents/picker` for those).
 */
export const pickFile = async (kind: 'photo' | 'history_document'): Promise<PickedFile | null> => {
  let source = 1;
  if (kind === 'photo') {
    source = await choose('Add profile photo', 'Choose a source', ['Camera', 'Gallery']);
    if (source < 0) return null;
  }
  try {
    const options = { mediaType: 'photo' as const, quality: 0.8 as const, maxWidth: 1600, maxHeight: 1600 };
    const res = source === 0 ? await launchCamera({ ...options, cameraType: 'front' }) : await launchImageLibrary({ ...options, selectionLimit: 1 });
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
