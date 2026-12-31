import { Asset } from 'expo-media-library';
import * as Sharing from 'expo-sharing';

import { getAppFile, readSavedRecords, removeSavedRecord } from './fileStorage';
import { bytesToKb } from './imageCompression';

const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

function pad(value) {
  return String(value).padStart(2, '0');
}

/** English-only, device-independent date + time, e.g. "30 Dec 2026, 4:32 PM". */
export function formatSavedAt(isoDate) {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return 'Unknown date';
  const hours24 = date.getHours();
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  const meridiem = hours24 < 12 ? 'AM' : 'PM';
  return `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}, ${hours12}:${pad(
    date.getMinutes()
  )} ${meridiem}`;
}

/** e.g. "Photo - Passport 413 x 531 px" or "Signature - 600 x 200 px". */
export function describeItem(record) {
  const dimensions = record.width && record.height ? `${record.width} x ${record.height} px` : '';
  if (record.type === 'Signature') {
    return dimensions ? `Signature - ${dimensions}` : 'Signature';
  }
  const presetText = record.presetLabel ? `${record.presetLabel} ${dimensions}` : dimensions;
  return presetText ? `Photo - ${presetText.trim()}` : 'Photo';
}

export function formatItemSize(bytes) {
  return `${bytesToKb(bytes ?? 0)}KB`;
}

/**
 * Reads index.json and checks each app-folder file so missing files can be shown
 * as missing instead of crashing. Newest first.
 */
export async function loadSavedFiles() {
  let records;
  try {
    records = await readSavedRecords();
  } catch {
    return [];
  }

  const items = records.map((record) => {
    let exists = false;
    let sizeBytes = record.sizeBytes ?? 0;
    try {
      const file = getAppFile(record.appPath);
      if (file) {
        exists = Boolean(file.exists);
        if (exists) sizeBytes = file.size;
      }
    } catch {
      exists = false;
    }
    return {
      ...record,
      exists,
      sizeBytes,
      savedAtMs: new Date(record.savedAt).getTime() || 0,
    };
  });

  return items.sort((a, b) => b.savedAtMs - a.savedAtMs);
}

/** Opens the system share sheet for the app-folder copy. */
export async function shareSavedFile(uri) {
  const available = await Sharing.isAvailableAsync();
  if (!available) {
    return { ok: false, reason: 'unavailable' };
  }
  try {
    await Sharing.shareAsync(uri, { mimeType: 'image/jpeg', dialogTitle: 'Share file' });
    return { ok: true };
  } catch (error) {
    return { ok: false, reason: 'error', message: String(error?.message ?? error) };
  }
}

/**
 * Deletes one gallery asset.
 *
 * If the user already deleted the photo from their gallery, the asset no longer
 * resolves and we treat that as "already gone" instead of an error, so the Saved
 * Files screen stays quiet about it.
 */
async function deleteGalleryAsset(assetId) {
  const asset = new Asset(assetId);

  let stillExists = true;
  try {
    await asset.getInfo();
  } catch {
    stillExists = false;
  }

  if (!stillExists) {
    return { deleted: false, alreadyGone: true, error: null };
  }

  try {
    await asset.delete();
    return { deleted: true, alreadyGone: false, error: null };
  } catch (error) {
    return { deleted: false, alreadyGone: false, error: String(error?.message ?? error) };
  }
}

/**
 * Deletes the app-folder file, the gallery copy (if one was recorded) and the
 * index record. A gallery failure never blocks removing the entry from the list.
 */
export async function deleteSavedFile(item) {
  const outcome = { galleryDeleted: false, galleryError: null, appFileRemoved: false };

  if (item.galleryAssetId) {
    const gallery = await deleteGalleryAsset(item.galleryAssetId);
    outcome.galleryDeleted = gallery.deleted;
    outcome.galleryAlreadyGone = gallery.alreadyGone;
    outcome.galleryError = gallery.error;
  }

  try {
    const file = getAppFile(item.appPath);
    if (file?.exists) {
      file.delete();
    }
    outcome.appFileRemoved = true;
  } catch {
    outcome.appFileRemoved = false;
  }

  try {
    await removeSavedRecord(item.id);
  } catch {
    // The list refresh after this call re-reads the index anyway.
  }

  return outcome;
}
