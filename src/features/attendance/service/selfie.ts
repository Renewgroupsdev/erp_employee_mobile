import { launchCamera } from 'react-native-image-picker';

/** A photo taken with the front camera, ready to upload */
export interface Selfie {
  uri: string;
  name: string;
  type: string;
}

/** The camera could not give a photo (not available, permission off...). Message is safe to show. */
export class SelfieError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SelfieError';
  }
}

/**
 * Opens the camera (front camera) and returns the photo.
 * Returns null when the user closes the camera without taking a photo.
 * Throws SelfieError when the camera can't be used.
 */
export const takeSelfie = async (): Promise<Selfie | null> => {
  const result = await launchCamera({
    mediaType: 'photo',
    cameraType: 'front',
    // Small on purpose: the server answered 413 (too large) to an 83 KB selfie.
    // The phone shrinks the photo before upload; 640 px is still clear enough to see a face.
    quality: 0.5,
    maxWidth: 640,
    maxHeight: 640,
    saveToPhotos: false,
    includeBase64: false,
  });

  if (result.didCancel) {
    return null;
  }
  if (result.errorCode) {
    if (result.errorCode === 'permission') {
      throw new SelfieError('Camera permission is off. Allow camera access for this app in Settings and try again.');
    }
    if (result.errorCode === 'camera_unavailable') {
      throw new SelfieError('Camera is not available on this device.');
    }
    throw new SelfieError(result.errorMessage || 'Could not open the camera. Try again.');
  }

  const asset = result.assets?.[0];
  if (!asset?.uri) {
    throw new SelfieError('No photo was taken. Try again.');
  }
  return {
    uri: asset.uri,
    name: asset.fileName || 'attendance-' + Date.now() + '.jpg',
    type: asset.type || 'image/jpeg',
  };
};
