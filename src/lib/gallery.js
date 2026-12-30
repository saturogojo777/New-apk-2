import { Album, Asset, requestPermissionsAsync } from 'expo-media-library';

export const GALLERY_ALBUM_NAME = 'PhotoSizeFixer';

/**
 * Copies the saved file into the phone gallery under Pictures/PhotoSizeFixer.
 * The permission prompt is only triggered here, i.e. when the user taps Save.
 */
export async function saveToGallery(fileUri) {
  let permission;
  try {
    permission = await requestPermissionsAsync(true, ['photo']);
  } catch (error) {
    return { ok: false, reason: 'error', message: String(error?.message ?? error) };
  }

  if (!permission?.granted) {
    return { ok: false, reason: 'permission' };
  }

  try {
    const asset = await Asset.create(fileUri);
    const existingAlbum = await Album.get(GALLERY_ALBUM_NAME);
    if (existingAlbum) {
      await existingAlbum.add(asset);
    } else {
      await Album.create(GALLERY_ALBUM_NAME, [asset]);
    }
    return { ok: true, assetId: asset.id };
  } catch (error) {
    return { ok: false, reason: 'error', message: String(error?.message ?? error) };
  }
}
