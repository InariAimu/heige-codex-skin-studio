export const DEFAULT_TAGLINE_FONT_PRESET = "handwriting";

export const TAGLINE_FONT_PRESETS = Object.freeze({
  handwriting: '"Brush Script MT", "Segoe Script", "Comic Sans MS", cursive',
  gabriola: 'Gabriola, "Segoe Script", "Brush Script MT", cursive',
});

export function isTaglineFontPreset(value) {
  return typeof value === "string" && Object.hasOwn(TAGLINE_FONT_PRESETS, value);
}

export function taglineFontFamily(value = DEFAULT_TAGLINE_FONT_PRESET) {
  if (!isTaglineFontPreset(value)) {
    throw new Error(`无效 tagline 字体预设：${String(value)}`);
  }
  return TAGLINE_FONT_PRESETS[value];
}
