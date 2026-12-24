/** Ready-made page colours, all deep enough for cream text. */
export const themes: [string, string][] = [
  ['#37766a', 'Teal'], ['#45543b', 'Forest'], ['#35608c', 'Sapphire'], ['#6a4f8f', 'Amethyst'],
  ['#8a4565', 'Plum'], ['#9c3f34', 'Ember'], ['#ad5c24', 'Copper'], ['#5a4a42', 'Umber'],
];

/** A custom colour is darkened until text stays readable on and beside it. */
export function readable(hex?: string) {
  if (!hex || !/^#[0-9a-f]{6}$/i.test(hex)) return undefined;
  let rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const light = () => rgb.map((c) => (c / 255 <= 0.04045 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4))
    .reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);
  while (light() > 0.16) rgb = rgb.map((c) => c * 0.92);
  return `rgb(${rgb.map(Math.round).join(' ')})`;
}
