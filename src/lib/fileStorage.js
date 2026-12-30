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

/** Copies the final compressed file into the app folder and returns the File. */
export function copyIntoAppFolder(sourceUri, fileName) {
  const destination = new File(getAppFolder(), fileName);
  new File(sourceUri).copy(destination, { overwrite: true });
  return destination;
}

/** Minimal local index for the Saved Files screen (built in a later task). */
export async function readSavedRecords() {
  const indexFile = new File(getAppFolder(), INDEX_FILE_NAME);
  if (!indexFile.exists) return [];
  try {
    const parsed = JSON.parse(await indexFile.text());
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function addSavedRecord(record) {
  const records = await readSavedRecords();
  const nextRecords = [record, ...records];
  const indexFile = new File(getAppFolder(), INDEX_FILE_NAME);
  if (indexFile.exists) indexFile.delete();
  indexFile.create({ intermediates: true });
  await indexFile.write(JSON.stringify(nextRecords, null, 2));
  return nextRecords;
}
