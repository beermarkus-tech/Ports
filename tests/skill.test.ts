import { afterEach, describe, expect, it } from 'vitest';
import { RULES, advance, assignCaptain, hireCaptain, newGame, planVoyage } from '../src/sim/game';
import { regionOf } from '../src/sim/regions';
import { setEra } from '../src/sim/world';

describe('what a captain is worth', () => {
  afterEach(() => setEra('modern'));

  it('a veteran sails faster than a ship under your own command', () => {
    setEra('sail', 'chinese');
    const g0 = newGame(91);
    const ship = g0.fleet[0];
    const mine = planVoyage(g0, ship.id, 'manila')!.seaDays;
    const cand = { id: 9100, name: 'Veteran', skill: 3 as const, wage: 18000, home: regionOf(ship.location)! };
    let g = hireCaptain({ ...g0, cash: 5_000_000, captainPool: [cand] }, cand.id);
    g = assignCaptain(g, cand.id, ship.id, [regionOf(ship.location)!], 50);
    const his = planVoyage(g, ship.id, 'manila')!.seaDays;
    expect(mine / his).toBeCloseTo(1.06, 2);
  });

  it('the overdraft charges the loan rate, 8% a year', () => {
    setEra('sail', 'chinese');
    const g = { ...newGame(92), cash: -1_000_000 };
    expect(RULES.overdraftDailyRate * 365).toBeCloseTo(0.08, 5);
    const later = advance(g, 1);
    expect(later.stats.interestPaid).toBeGreaterThan(0);
    expect(later.stats.interestPaid).toBeLessThan(1_000_000 * 0.08 / 365 * 1.5);
  });
});
