import { afterEach, describe, expect, it } from 'vitest';
import { newGame, sail } from '../src/sim/game';
import { logSource, moonPhase, pointAlong, shipsLog } from '../src/sim/passage';
import { getWorld, setEra } from '../src/sim/world';

describe('the passage', () => {
  afterEach(() => setEra('modern'));

  it('keeps a log: a day per entry, miles adding up to the distance, wind and place', () => {
    setEra('sail', 'dutch');
    const w = getWorld();
    let g = newGame(81);
    g = sail(g, g.fleet[0].id, 'batavia');
    const v = g.fleet[0].voyage!;
    const src = logSource(v);
    const mid = shipsLog(w, src, v.departDay + 10);
    expect(mid).toHaveLength(10);
    expect(mid[0].wind).toMatch(/breeze|wind|calms/);
    expect(mid[0].where.length).toBeGreaterThan(3);
    const all = shipsLog(w, src, v.seaArrivalDay + 5);
    expect(all.length).toBe(Math.ceil(v.seaArrivalDay - v.departDay - 1e-6));
    const miles = all.reduce((a, e) => a + e.miles, 0);
    expect(Math.abs(miles - v.distance)).toBeLessThan(all.length);   // rounding only
    // Faster with a fair wind than in calms: the days differ.
    expect(new Set(all.map((e) => e.miles)).size).toBeGreaterThan(1);
  });

  it('finds the point along a route, and the moon goes round in a month', () => {
    setEra('sail', 'dutch');
    const w = getWorld();
    const path = w.route('amsterdam', 'lisbon')!.path;
    const a = pointAlong(w, path, 0), b = pointAlong(w, path, 1);
    expect(Math.abs(a.lat - w.ports.amsterdam.lat)).toBeLessThan(2);
    expect(Math.abs(b.lat - w.ports.lisbon.lat)).toBeLessThan(2);
    const m0 = moonPhase(w, 0), m1 = moonPhase(w, 29.53);
    expect(Math.abs(m0 - m1)).toBeLessThan(0.01);
  });
});
