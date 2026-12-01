import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { Directory, File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { toCoordinates } from '../domain/reports.mjs';
import { isMediaPath } from '../data/media-paths.mjs';
import { addressLabel, firstObservation } from './location-workflow.mjs';

const directory = new Directory(Paths.document, 'media-v2');
const maxBytes = 30 * 1024 * 1024;
const maxPixels = 50_000_000;

export class DeviceError extends Error {
  constructor(message, settings = false) {
    super(message);
    this.settings = settings;
  }
}

function requirePermission(permission, feature) {
  if (!permission.granted) {
    throw new DeviceError(feature + ' izni gerekiyor.', !permission.canAskAgain);
  }
}

export async function selectPhotos(source, available) {
  if (available < 1) return [];
  const options = { mediaTypes: ['images'], exif: false, base64: false, quality: 0.9 };
  if (source === 'camera') {
    requirePermission(await ImagePicker.requestCameraPermissionsAsync(), 'Kamera');
    const result = await ImagePicker.launchCameraAsync(options);
    return result.canceled ? [] : result.assets;
  }
  const result = await ImagePicker.launchImageLibraryAsync({
    ...options,
    allowsMultipleSelection: available > 1,
    selectionLimit: available,
    orderedSelection: true,
  });
  return result.canceled ? [] : result.assets.slice(0, available);
}

export async function recoverPhotoSelection() {
  const result = await ImagePicker.getPendingResultAsync();
  if (!result) return [];
  if ('code' in result) throw new DeviceError('Fotoğraf seçimi geri yüklenemedi.');
  return result.canceled ? [] : result.assets;
}

export const media = {
  async prepare(asset, destination) {
    if (!asset || typeof asset.uri !== 'string' || !asset.uri.startsWith('file:///') ||
        (asset.type && asset.type !== 'image') ||
        asset.width * asset.height > maxPixels || asset.fileSize > maxBytes) {
      throw new DeviceError('Fotoğraf okunamadı veya 30 MB / 50 MP sınırını aşıyor.');
    }
    if (!isMediaPath(destination) || !destination.startsWith('media-v2/')) {
      throw new DeviceError('Fotoğrafın kayıt yolu geçersiz.');
    }

    const source = new File(asset.uri);
    if (!source.exists || source.size > maxBytes) {
      throw new DeviceError('Fotoğraf artık erişilebilir değil veya 30 MB sınırını aşıyor.');
    }
    const context = ImageManipulator.manipulate(asset.uri, { maxWidth: 1600, maxHeight: 1600 });
    let image;
    let converted;
    try {
      image = await context.renderAsync();
      const result = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.82 });
      converted = new File(result.uri);
      directory.create({ idempotent: true, intermediates: true });
      converted.move(new File(Paths.document, destination));
      // File.move updates the object's URI. The destination is now owned by the repository.
      converted = undefined;
    } finally {
      try {
        if (converted?.exists) converted.delete();
      } finally {
        image?.release();
        context.release();
      }
    }
  },

  async remove(path) {
    if (!isMediaPath(path)) return;
    const file = new File(Paths.document, path);
    if (file.exists) file.delete();
  },

  async listManaged() {
    if (!directory.exists) return [];
    return directory.list().filter(item => item instanceof File).map(file => 'media-v2/' + file.name);
  },
};

export const photoUri = path => isMediaPath(path) ? new File(Paths.document, path).uri : null;

export async function currentCoordinates() {
  requirePermission(await Location.requestForegroundPermissionsAsync(), 'Konum');
  if (!await Location.hasServicesEnabledAsync()) {
    throw new DeviceError('Cihazın konum servisini açın veya haritada bir nokta seçin.');
  }
  const position = await firstObservation((receive, fail) => Location.watchPositionAsync(
    { accuracy: Location.Accuracy.High }, receive, () => fail(new DeviceError('GPS konumu alınamadı.')),
  ), {
    timeoutMs: 16000,
    timeoutError: new DeviceError('GPS zaman aşımına uğradı. Açık alanda tekrar deneyin veya haritada seçin.'),
  });
  const coordinates = toCoordinates(position.coords);
  if (!coordinates) throw new DeviceError('Cihaz geçerli koordinat üretemedi.');
  return coordinates;
}

export async function reverseAddress({ latitude, longitude }) {
  let timer;
  try {
    const [result] = await Promise.race([
      Location.reverseGeocodeAsync({ latitude, longitude }),
      new Promise(resolve => { timer = setTimeout(() => resolve([]), 6000); }),
    ]);
    return addressLabel(result);
  } catch {
    return '';
  } finally {
    clearTimeout(timer);
  }
}

