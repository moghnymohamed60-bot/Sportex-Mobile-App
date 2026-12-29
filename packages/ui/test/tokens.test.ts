import { colors } from '../src/tokens';

function luminance(hex: string) {
  const channel = (start: number) => {
    const value = parseInt(hex.slice(start, start + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}

function contrast(a: string, b: string) {
  const light = Math.max(luminance(a), luminance(b));
  const dark = Math.min(luminance(a), luminance(b));
  return (light + 0.05) / (dark + 0.05);
}

const pairs = [
  ['navy', 'bg'],
  ['navy', 'lime'],
  ['white', 'blue'],
  ['white', 'navy'],
  ['ink', 'bg'],
  ['ink', 'tint'],
  ['steel', 'bg'],
  ['steel', 'field'],
  ['steel', 'white'],
  ['red', 'bg'],
  ['red', 'redTint'],
  ['limeDark', 'limeTint'],
] as const;

test.each(pairs)('%s text on %s is readable', (text, background) => {
  expect(contrast(colors[text], colors[background])).toBeGreaterThanOrEqual(4.5);
});
