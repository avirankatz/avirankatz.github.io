// Two constructed load profiles with identical daily energy, offset by twelve hours.
// Start at sunrise and report all hourly flows in kWh, including conversion losses.
const mirror = (half) => [...half, ...half.slice().reverse()];
const sun = [...mirror([0.3, 0.8, 1.4, 2.2, 3.1, 4.2]), ...Array(12).fill(0)];
const busy = mirror([0.3, 0.7, 1.3, 2.1, 2.7, 2.9]);
const quiet = mirror([0.2, 0.3, 0.3, 0.4, 0.4, 0.4]);
const efficiency = 0.9;
export function solve(night, capacity) {
  let charge = 0;
  const demand = night ? [...quiet, ...busy] : [...busy, ...quiet];
  const hours = sun.map((pv, i) => {
    const use = demand[i],
      direct = Math.min(pv, use);
    const input = Math.min(pv - direct, Math.max(0, capacity - charge) / efficiency);
    const added = input * efficiency;
    const battery = Math.min(use - direct, charge);
    charge += added - battery;
    const grid = use - direct - battery,
      loss = input - added,
      sold = pv - direct - input;
    return { pv, use, direct, battery, grid, sold, loss, charge };
  });
  const totals = {};
  for (const key of Object.keys(hours[0])) totals[key] = hours.reduce((sum, h) => sum + h[key], 0);
  totals.charge = charge;
  return { hours, totals };
}
