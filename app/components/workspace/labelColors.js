const PALETTE = [
  "#8b5cf6", // violet (primary)
  "#ec4899", // pink (accent)
  "#22d3ee", // cyan
  "#f59e0b", // amber
  "#34d399", // emerald
  "#f87171", // red
  "#60a5fa", // blue
  "#a78bfa", // purple
  "#fb923c", // orange
  "#4ade80", // green
];

/**
 * Returns a consistent hex color for a label based on its index in the labels array.
 * Falls back to cycling the palette if the label isn't in the list.
 * @param {string} label
 * @param {string[]} labels
 * @returns {string}
 */
export function LABEL_COLOR(label, labels) {
  const idx = labels.indexOf(label);
  return PALETTE[(idx >= 0 ? idx : 0) % PALETTE.length];
}
