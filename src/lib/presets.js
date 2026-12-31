// Photo presets for v1 (owner-approved). Pixel sizes are the exact export sizes.
// The old "2 x 2 inch" preset was dropped in v1.0.2: it exported the same 600 x 600
// pixels as "Square", so it was a duplicate choice with no effect on the result.
export const PRESETS = [
  {
    key: 'passport',
    label: 'Passport',
    detail: '35 x 45 mm',
    width: 413,
    height: 531,
  },
  {
    key: 'square',
    label: 'Square',
    detail: '600 x 600',
    width: 600,
    height: 600,
  },
];

export const DEFAULT_PRESET_KEY = 'passport';

export function getPreset(key) {
  return PRESETS.find((preset) => preset.key === key) ?? PRESETS[0];
}
