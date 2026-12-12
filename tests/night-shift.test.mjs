import assert from 'node:assert/strict';
import test from 'node:test';
import { solve } from '../solar-model.mjs';

function close(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 1e-8, `Expected ${expected} but got ${actual}`);
}

test('Changing shifts preserves daily consumption and generation but changes purchases', () => {
  const day = solve(false, 0).totals;
  const night = solve(true, 0).totals;
  for (const schedule of [day, night]) {
    close(schedule.use, 24);
    close(schedule.pv, 24);
  }
  close(day.grid, 4);
  close(night.grid, 20);
});

test('A 10 kWh battery halves night shift imports, with losses on the way in', () => {
  const { totals } = solve(true, 10);
  close(totals.grid, 10);
  close(totals.loss, 10 / 9);
  close(totals.sold, 20 - 10 / 0.9);
  close(solve(true, 20).totals.grid, 2);
});

test('Every hour balances without drawing down energy before the battery charges', () => {
  for (const night of [true, false]) {
    for (let capacity = 0; capacity <= 20; capacity++) {
      let previous = 0;
      const { hours } = solve(night, capacity);
      assert.equal(hours.length, 24);
      for (const h of hours) {
        close(h.pv + h.grid + previous, h.use + h.charge + h.loss + h.sold);
        assert.ok(h.battery <= previous + 1e-8);
        assert.ok(h.charge <= capacity + 1e-8);
        assert.ok(Object.values(h).every((value) => value >= -1e-8));
        previous = h.charge;
      }
      close(previous, 0);
    }
  }
});
