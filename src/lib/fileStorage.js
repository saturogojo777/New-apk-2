import { Directory, File, Paths } from 'expo-file-system';

// App folder: private to the app, survives gallery deletions.
export const APP_FOLDER_NAME = 'PhotoSizeFixer';
const INDEX_FILE_NAME = 'index.json';

export function getAppFolder() {
  const folder = new Directory(Paths.document, APP_FOLDER_NAME);
  if (!folder.exists) {
    folder.create({ intermediates: true, idempotent: true });
  }
  return folder;
}

function pad(value) {
  return String(value).padStart(2, '0');
}

export function buildFileName(prefix, presetKey, date = new Date()) {
  const stamp =
    `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}` +
    `-${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`;
  return `${prefix}-${presetKey}-${stamp}.jpg`;
}

/**
 * Copies the final compressed file into the app folder.
 *
 * `File.copy()` is an ASYNC native function (expo-file-system registers it as
 * `AsyncFunction("copy")` and runs it on a background dispatcher), so it must be
 * awaited. v1.0.1 called it without awaiting, which meant:
 *  - `file.size` was read while the destination was still missing/being written -> the
 *    banner reported "0KB";
 *  - the media library was handed the same not-yet-written file -> the gallery copy
 *    was created with 0 bytes ("Couldn't open file").
 *
 * Returns the File together with the real byte count read back from disk after the
 * copy finished, and throws when the write produced an empty file.
 */
export async function copyIntoAppFolder(sourceUri, fileName) {
  const destination = new File(getAppFolder(), fileName);
  await new File(sourceUri).copy(destination, { overwrite: true });

  // Re-open the destination so the size is read after the copy completed.
  const written = new File(destination.uri);
  const bytes = written.exists ? written.size ?? 0 : 0;
  if (bytes <= 0) {
    throw new Error('the saved file is empty (0 bytes) after writing');
  }
  return { file: written, bytes };
}

function getIndexFile() {
  return new File(getAppFolder(), INDEX_FILE_NAME);
}

/** Local index of everything this app has saved (used by the Saved Files screen). */
export async function readSavedRecords() {
  const indexFile = getIndexFile();
  if (!indexFile.exists) return [];
  try {
    const parsed = JSON.parse(await indexFile.text());
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeSavedRecords(records) {
  const indexFile = getIndexFile();
  if (indexFile.exists) indexFile.delete();
  indexFile.create({ intermediates: true });
  await indexFile.write(JSON.stringify(records, null, 2));
  return records;
}

export async function addSavedRecord(record) {
  const records = await readSavedRecords();
  return writeSavedRecords([record, ...records]);
}

/** Drops one index record. Never throws for an already-missing id. */
export async function removeSavedRecord(id) {
  const records = await readSavedRecords();
  return writeSavedRecords(records.filter((record) => record.id !== id));
}

/** Returns the app-folder File for a record path without throwing if it is gone. */
export function getAppFile(uri) {
  if (!uri) return null;
  try {
    return new File(uri);
  } catch {
    return null;
  }
}
