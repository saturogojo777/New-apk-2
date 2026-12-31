import { File } from 'expo-file-system';
import { Album, Asset, requestPermissionsAsync } from 'expo-media-library';

export const GALLERY_ALBUM_NAME = 'PhotoSizeFixer';

/**
 * Reads back what the media store actually stored. On Android an asset id is a
 * `content://` URI, so the lookup can fail on some ROMs; that is reported as
 * "unknown" (null) rather than as an empty copy.
 */
async function inspectAsset(asset) {
  let bytes = null;
  let width = null;
  let height = null;

  try {
    const size = new File(asset.id).size;
    if (typeof size === 'number') bytes = size;
  } catch {
    // content:// not measurable through expo-file-system - fall back to the media store.
  }

  try {
    const info = await asset.getInfo();
    if (info) {
      width = info.width ?? null;
      height = info.height ?? null;
    }
  } catch {
    // Metadata is optional; the size check above is the primary one.
  }

  return { bytes, width, height };
}

/**
 * Copies the saved file into the phone gallery under Pictures/PhotoSizeFixer.
 * The permission prompt is only triggered here, i.e. when the user taps Save.
 *
 * The source file must already be fully written: v1.0.1 created the asset while the
 * app-folder copy was still in flight, which produced 0-byte gallery entries.
 * After creating the asset the result is verified, and an empty asset is deleted
 * again instead of being reported as a successful gallery copy.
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

  let asset;
  try {
    asset = await Asset.create(fileUri);
  } catch (error) {
    return { ok: false, reason: 'error', message: String(error?.message ?? error) };
  }

  const measured = await inspectAsset(asset);
  const definitelyEmpty =
    (typeof measured.bytes === 'number' && measured.bytes <= 0) ||
    (measured.bytes === null && measured.width !== null && measured.height !== null && (!measured.width || !measured.height));

  if (definitelyEmpty) {
    try {
      await asset.delete();
    } catch {
      // Best effort: an empty entry left behind is harmless compared to a false success.
    }
    return { ok: false, reason: 'empty' };
  }

  try {
    const existingAlbum = await Album.get(GALLERY_ALBUM_NAME);
    if (existingAlbum) {
      await existingAlbum.add(asset);
    } else {
      await Album.create(GALLERY_ALBUM_NAME, [asset]);
    }
    return { ok: true, assetId: asset.id, bytes: measured.bytes };
  } catch (error) {
    return { ok: false, reason: 'error', message: String(error?.message ?? error) };
  }
}
