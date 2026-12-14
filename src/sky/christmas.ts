import type { Cal } from './time';

export function hasChristmasArt(scene: string) {
  return scene === 'praca-matriz' || scene === 'praca-cultura' || scene === 'centro-teatro';
}

export function christmasOverride(scene: string, value: string | null) {
  if (!hasChristmasArt(scene)) return null;
  return value === '1' ? true : value === '0' ? false : null;
}

/** Compare local month and day directly. A fixed day-of-year shifts December in leap years. */
export function christmas({ month, day }: Pick<Cal, 'month' | 'day'>, override: boolean | null) {
  return override ?? (month === 11 || (month === 0 && day <= 6));
}
