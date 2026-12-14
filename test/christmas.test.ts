import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CITIES } from '../src/sky/cities.ts';
import { calendar } from '../src/sky/time.ts';
import { christmas, christmasOverride } from '../src/sky/christmas.ts';

const city = CITIES.find(c => c.id === 'esperanca')!;

test('Esperança starts Christmas at local midnight Dec 1 and keeps all of Jan 6, including leap years', () => {
  for (const year of [2026, 2028]) {
    for (const [utc, on] of [
      [Date.UTC(year, 11, 1, 3), true],
      [Date.UTC(year + 1, 0, 7, 3), false],
    ] as const) {
      assert.equal(christmas(calendar(utc - 1, city), null), !on);
      assert.equal(christmas(calendar(utc, city), null), on);
    }
  }
});

test('only the three remakes accept explicit Christmas previews, otherwise follow the city clock', () => {
  for (const id of ['praca-matriz', 'praca-cultura', 'centro-teatro']) {
    assert.equal(christmas({ month: 6, day: 9 }, christmasOverride(id, '1')), true);
    assert.equal(christmas({ month: 11, day: 24 }, christmasOverride(id, '0')), false);
    for (const value of [null, '', 'yes', '10']) assert.equal(christmasOverride(id, value), null);
  }
  assert.equal(christmasOverride('rua-comercio', '0'), null);
  assert.equal(christmasOverride('rain-corner', '1'), null);
});
