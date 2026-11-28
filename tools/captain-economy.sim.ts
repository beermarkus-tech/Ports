// Captain economics, measured: one captain-run ship a year (or two) per skill, in an area or on a lane,
// stepped like the game (never past the next ship event), victuals aboard counted at their price.
// NOT part of `npm test` (it takes minutes). Run it with:
//   cp tools/captain-economy.sim.ts tests/zz-econ.test.ts && npx vitest run tests/zz-econ.test.ts --reporter=verbose | grep '^S '; rm tests/zz-econ.test.ts
// (tests/zz-*.test.ts may be ignored locally in .git/info/exclude.) Edit `cases`, seeds and the loadLater loop as needed.
import { it } from 'vitest';
import { ORDERS, advance, assignCaptain, daysUntilNextShip, fuelPrice, hireCaptain, newGame, takeReport } from '../src/sim/game';
import { getWorld, setEra } from '../src/sim/world';

// Does loading cargo for later ports (★★ and ★★★ only) cost the better captains money?
// Each skill, 3 seeds × 2 years, with and without it; victuals left aboard count at their price.
it('load for later ports, with and without', () => {
  const cases: [('chinese' | 'dutch'), string, string[]][] = [
    ['chinese', 'fluyt', ['china']], ['chinese', 'greatjunk', ['china', 'indies']], ['dutch', 'fluyt', ['northsea']],
  ];
  for (const later of [true, false]) {
    (ORDERS as { loadLater: boolean }).loadLater = later;
    for (const [house, typeId, area] of cases) {
      setEra('sail', house);
      const w = getWorld();
      const out: string[] = [];
      for (const skill of [1, 2, 3] as const) {
        let sum = 0;
        for (const seed of [11, 22, 33]) {
          let g = newGame(seed * 7 + skill);
          g.cash = 50_000_000;
          g.fleet[0].typeId = typeId;
          g.fleet[0].fuel = w.shipTypes[typeId].bunkerCapacity;
          const cand = { id: 9000 + skill, name: 'Test', skill, wage: Math.round(({ 1: 18000, 2: 32000, 3: 55000 })[skill] / 3), home: area[0] };
          g.captainPool = [cand];
          g = hireCaptain(g, cand.id);
          g = assignCaptain(g, cand.id, g.fleet[0].id, area, 50);
          const value0 = g.cash + g.fleet[0].fuel * fuelPrice(g, g.fleet[0].location);
          const end = g.day + 730;
          while (g.day < end) {
            const next = daysUntilNextShip(g);
            g = advance(g, Math.max(0.05, Math.min(1, next ?? 1, end - g.day)));
            while (g.reports.length) g = takeReport(g).state;
          }
          const s = g.fleet[0];
          sum += (g.cash + s.fuel * fuelPrice(g, s.voyage ? s.voyage.to : s.location) - value0) / 2;
        }
        out.push(`★${skill} ${Math.round(sum / 3 / 1000)}k/yr`);
      }
      console.log(`S ${later ? 'later   ' : 'no-later'} ${house} ${typeId.padEnd(10)} ${area.join('+').padEnd(14)} ${out.join('  ')}`);
    }
  }
}, 3_600_000);
