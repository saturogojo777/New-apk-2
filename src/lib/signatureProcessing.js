import { Skia, FilterMode, ImageFormat, MipmapMode, TileMode } from '@shopify/react-native-skia';
import { File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

// Signature export size (owner-approved): 600 x 200 px, picked with a 3:1 crop.
export const SIGNATURE_SIZE = { width: 600, height: 200 };

// "Levels" thresholds on the 0..1 luminance scale:
// anything below BLACK becomes pure black (pen strokes),
// anything above WHITE becomes pure white (paper).
export const BLACK_LEVEL = 0.35;
export const WHITE_LEVEL = 0.75;

const LUMINANCE_R = 0.2126;
const LUMINANCE_G = 0.7152;
const LUMINANCE_B = 0.0722;

/**
 * Grayscale + contrast (levels) shader. Runs fully on the device with no network.
 * - the sampled pixel is composited over white first, so transparent PNG signatures
 *   do not turn black
 * - luminance is computed with Rec.709 weights
 * - the luminance range [BLACK_LEVEL, WHITE_LEVEL] is stretched to [0, 1] and clamped,
 *   which is what pushes near-white paper to pure white and the strokes to black
 */
export function buildSignatureShader() {
  return `
uniform shader img;

half4 main(float2 xy) {
  half4 src = img.eval(xy);
  half3 overWhite = clamp(src.rgb + (1.0 - src.a), 0.0, 1.0);
  half luma = dot(overWhite, half3(${LUMINANCE_R}, ${LUMINANCE_G}, ${LUMINANCE_B}));
  half level = clamp((luma - ${BLACK_LEVEL.toFixed(2)}) / ${(WHITE_LEVEL - BLACK_LEVEL).toFixed(2)}, 0.0, 1.0);
  return half4(level, level, level, 1.0);
}
`;
}

function deleteQuietly(uri) {
  try {
    const file = new File(uri);
    if (file.exists) file.delete();
  } catch {
    // Leaving a temp file behind is harmless.
  }
}

/**
 * Prepares the picked signature for preview:
 * 1. resize to 600x200 as PNG (PNG keeps transparency and normalizes EXIF rotation)
 * 2. decode with Skia and redraw through the grayscale/contrast shader on a white surface
 * 3. write the processed JPEG to the cache folder for the "after" preview and for saving
 */
export async function processSignature(sourceUri) {
  const context = ImageManipulator.manipulate(sourceUri).resize({
    width: SIGNATURE_SIZE.width,
    height: SIGNATURE_SIZE.height,
  });
  const rendered = await context.renderAsync();
  const base = await rendered.saveAsync({ compress: 1, format: SaveFormat.PNG });

  let processedFile = null;
  try {
    const bytes = await new File(base.uri).bytes();
    const data = Skia.Data.fromBytes(bytes);
    const image = Skia.Image.MakeImageFromEncoded(data);
    if (!image) {
      throw new Error('Could not read the signature image.');
    }

    const effect = Skia.RuntimeEffect.Make(buildSignatureShader());
    if (!effect) {
      throw new Error('Could not prepare the white background filter.');
    }

    const surface = Skia.Surface.Make(SIGNATURE_SIZE.width, SIGNATURE_SIZE.height);
    if (!surface) {
      throw new Error('Could not create the image surface.');
    }

    const canvas = surface.getCanvas();
    canvas.clear(Skia.Color('white'));

    const imageShader = image.makeShaderOptions(
      TileMode.Clamp,
      TileMode.Clamp,
      FilterMode.Linear,
      MipmapMode.None
    );
    const paint = Skia.Paint();
    paint.setShader(effect.makeShaderWithChildren([], [imageShader]));
    canvas.drawRect(
      Skia.XYWHRect(0, 0, SIGNATURE_SIZE.width, SIGNATURE_SIZE.height),
      paint
    );

    surface.flush();
    const snapshot = surface.makeImageSnapshot();
    const outputBytes = snapshot.encodeToBytes(ImageFormat.JPEG, 95);

    processedFile = new File(Paths.cache, `signature-processed-${Date.now()}.jpg`);
    if (processedFile.exists) processedFile.delete();
    processedFile.create({ intermediates: true });
    await processedFile.write(outputBytes);
  } finally {
    deleteQuietly(base.uri);
  }

  return {
    uri: processedFile.uri,
    width: SIGNATURE_SIZE.width,
    height: SIGNATURE_SIZE.height,
    sizeBytes: processedFile.size,
  };
}

/** Removes a processed preview file once it is no longer needed. */
export function discardProcessed(uri) {
  if (uri) deleteQuietly(uri);
}
