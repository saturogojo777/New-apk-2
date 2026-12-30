import { File } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

// Compression loop constants (owner-approved spec).
// JPEG quality starts at 0.9 and steps down by 0.1 to 0.1; if the smallest
// quality is still above the target, dimensions shrink by 10% and we repeat.
const QUALITY_STEPS = [0.9, 0.8, 0.7, 0.6, 0.5, 0.4, 0.3, 0.2, 0.1];
const DIMENSION_STEP = 0.9;
const MAX_DIMENSION_ROUNDS = 25;

export const KILOBYTE = 1000;

export function targetToBytes(targetKb) {
  // 1 KB = 1000 bytes, matching how Android file managers display sizes.
  // Using the stricter definition keeps the saved file under the target
  // whether it is measured as 1000 or 1024 bytes per KB.
  return targetKb * KILOBYTE;
}

export function bytesToKb(bytes) {
  return Math.floor(bytes / KILOBYTE);
}

function deleteQuietly(uri) {
  try {
    const file = new File(uri);
    if (file.exists) file.delete();
  } catch {
    // Best effort: leftover cache files are harmless.
  }
}

async function encodeJpeg(sourceUri, width, height, quality, maxSourceWidth) {
  const context = ImageManipulator.manipulate(sourceUri, { maxWidth: maxSourceWidth })
    .resize({ width, height });
  const rendered = await context.renderAsync();
  const saved = await rendered.saveAsync({ compress: quality, format: SaveFormat.JPEG });
  return saved;
}

/**
 * Encodes the picked photo to the preset pixel size and shrinks it until the
 * real file on disk is at or below `targetBytes`.
 *
 * Returns the best result found. `metTarget` is false only when even the
 * smallest quality + dimension combination could not reach the target — the
 * caller must then tell the user instead of silently saving.
 */
export async function compressToTarget(sourceUri, preset, targetBytes) {
  const maxSourceWidth = Math.round(preset.width * 2);

  let width = preset.width;
  let height = preset.height;
  let best = null;
  let dimensionRounds = 0;

  for (let round = 0; round < MAX_DIMENSION_ROUNDS; round += 1) {
    for (const quality of QUALITY_STEPS) {
      const encoded = await encodeJpeg(sourceUri, width, height, quality, maxSourceWidth);
      // Real bytes on disk, not an estimate.
      const bytes = new File(encoded.uri).size;
      const candidate = {
        uri: encoded.uri,
        bytes,
        width: encoded.width ?? width,
        height: encoded.height ?? height,
        quality,
      };

      if (!best || candidate.bytes < best.bytes) {
        if (best) deleteQuietly(best.uri);
        best = candidate;
      } else {
        deleteQuietly(encoded.uri);
      }

      if (best.bytes <= targetBytes) {
        dimensionRounds = round;
        return {
          ...best,
          metTarget: true,
          dimensionRounds,
          sourceWidth: preset.width,
          sourceHeight: preset.height,
        };
      }
    }

    dimensionRounds = round + 1;
    width = Math.max(1, Math.round(width * DIMENSION_STEP));
    height = Math.max(1, Math.round(height * DIMENSION_STEP));
  }

  return {
    ...best,
    metTarget: best.bytes <= targetBytes,
    dimensionRounds,
    sourceWidth: preset.width,
    sourceHeight: preset.height,
  };
}
