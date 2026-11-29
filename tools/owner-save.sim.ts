// The owner's own game, measured: each captain-run ship from an exported save, alone, for a year
// (its own area, then the China seas for comparison), and all of them together. Every cost counts
// (upkeep in port too, wages, victuals, repairs, incidents); the settlement's money is left out.
// NOT part of `npm test`. Run it with (SAVE = an export from ☰ Your games → Export):
//   cp tools/owner-save.sim.ts tests/zz-owner.test.ts && SAVE=/path/to/export.json npx vitest run tests/zz-owner.test.ts --reporter=verbose | grep '^[SL] '; rm tests/zz-owner.test.ts
import { it } from 'vitest';
import { readFileSync } from 'fs';
import { advance, assignCaptain, daysUntilNextShip, fuelPrice, takeReport } from '../src/sim/game';
import { migrate } from '../src/sim/save';
import { getWorld, setEra } from '../src/sim/world';
import type { GameState, VoyageReport } from '../src/sim/types';

const DAYS = 365;

function run(start: GameState, keep: number[], area?: string[], seed = 0): { profit: number; legs: VoyageReport[]; idle: number; sea: number } {
  let g: GameState = structuredClone(start);
  if (seed) g.rng = seed;
  g.fleet = g.fleet.filter((s) => keep.includes(s.id));
  g.captains = (g.captains ?? []).filter((c) => c.shipId !== undefined && keep.includes(c.shipId));
  g.cash = 50_000_000; g.loan = 0;
  if (area) for (const s of g.fleet) {
    const c = g.captains.find((x) => x.shipId === s.id)!;
    if (s.voyage) continue;
    g = assignCaptain(g, c.id, s.id, area, s.orders?.repairBelow ?? 50);
  }
  const value = (h: GameState) => h.cash + h.fleet.reduce((a, s) => a + s.fuel * fuelPrice(h, s.voyage ? s.voyage.to : s.location), 0);
  const settled = (h: GameState) => (h.books ?? []).reduce((a, b) => a + (b.settlement ?? 0) - (b.trade ?? 0), 0);
  const v0 = value(g), s0 = settled(g);
  const legs: VoyageReport[] = [];
  let idle = 0, sea = 0;
  const end = g.day + DAYS;
  // An area given while a ship is at sea takes effect when she arrives.
  let pending = area ? g.fleet.filter((s) => s.voyage).map((s) => s.id) : [];
  while (g.day < end) {
    const next = daysUntilNextShip(g);
    const step = Math.max(0.05, Math.min(1, next ?? 1, end - g.day));
    for (const s of g.fleet) { if (s.voyage) sea += step; else idle += step; }
    g = advance(g, step);
    while (g.reports.length) { const t = takeReport(g); legs.push(t.report!); g = t.state; }
    for (const id of [...pending]) {
      const s = g.fleet.find((x) => x.id === id)!;
      if (!s.voyage) { const c = g.captains!.find((x) => x.shipId === id)!; g = assignCaptain(g, c.id, id, area!, s.orders?.repairBelow ?? 50); pending = pending.filter((x) => x !== id); }
    }
  }
  return { profit: value(g) - v0 + (settled(g) - s0), legs, idle, sea };
}

it('the owner\'s captains, a year from now', () => {
  if (process.env.AREAS) return;
  const f = JSON.parse(readFileSync(process.env.SAVE!, 'utf8'));
  setEra(f.info.era, f.info.house);
  const w = getWorld();
  const g = migrate(f.game)!;
  const capd = g.fleet.filter((s) => s.captainId !== undefined);
  const k = (n: number) => `${Math.round(n / 1000)}k`;
  for (const s of capd) {
    const t = w.shipTypes[s.typeId];
    for (const [label, area] of [['own area', undefined], ['China seas', ['china']]] as const) {
      const runs = [1, 2, 3].map((seed) => run(g, [s.id], area as string[] | undefined, seed * 7919));
      const profit = runs.reduce((a, r) => a + r.profit, 0) / runs.length;
      const legs = runs.flatMap((r) => r.legs);
      const n = legs.length / runs.length;
      const rev = legs.reduce((a, l) => a + l.revenue, 0) / runs.length;
      const tons = legs.reduce((a, l) => a + l.deliveries.reduce((x, d) => x + d.contract.tons, 0), 0);
      const fill = tons / Math.max(1, legs.length) / t.capacity;
      const empty = legs.filter((l) => !l.deliveries.length).length / Math.max(1, legs.length);
      const nm = legs.reduce((a, l) => a + l.distance, 0) / Math.max(1, legs.length);
      const seaDays = runs.reduce((a, r) => a + r.sea, 0) / runs.length;
      console.log(`S ${s.name.padEnd(10)} ${t.name.padEnd(17)} ${(label + (area ? '' : ` (${(s.orders?.area ?? []).join('+')})`)).padEnd(26)} profit ${k(profit).padStart(6)}/yr | ${n.toFixed(1)} legs, ${Math.round(nm)} nm avg, ${Math.round(seaDays)} days at sea, ${Math.round(DAYS - seaDays)} in port | freight ${k(rev)} | hold ${Math.round(fill * 100)}% full, ${Math.round(empty * 100)}% legs empty | upkeep ${k(t.dailyCost * DAYS)}`);
    }
  }
  const all = [1, 2, 3].map((seed) => run(g, capd.map((s) => s.id), undefined, seed * 7919));
  console.log(`S ALL FOUR TOGETHER (own areas): profit ${k(all.reduce((a, r) => a + r.profit, 0) / 3)}/yr`);
  // A sample of legs, for the long-leg question.
  for (const l of run(g, [capd[0].id], undefined, 7919).legs.slice(0, 12)) {
    console.log(`L ${l.shipName.padEnd(10)} ${w.ports[l.from].name.padEnd(12)} → ${w.ports[l.to].name.padEnd(12)} ${String(Math.round(l.distance)).padStart(5)} nm ${(l.arriveDay - l.departDay).toFixed(1).padStart(5)} d  freight ${k(l.revenue).padStart(5)}  ${l.deliveries.reduce((x, d) => x + d.contract.tons, 0)} t`);
  }
}, 3_600_000);

it('chosen areas', () => {
  if (!process.env.AREAS) return;
  const f = JSON.parse(readFileSync(process.env.SAVE!, 'utf8'));
  setEra(f.info.era, f.info.house);
  const g = migrate(f.game)!;
  const k = (n: number) => `${Math.round(n / 1000)}k`;
  for (const item of process.env.AREAS.split(';')) {
    const [name, areaText] = item.split('=');
    const s = g.fleet.find((x) => x.name === name)!;
    const area = areaText.split('+');
    const runs = [1, 2, 3].map((seed) => run(g, [s.id], area, seed * 7919));
    const legs = runs.flatMap((r) => r.legs);
    const empty = legs.filter((l) => !l.deliveries.length).length / Math.max(1, legs.length);
    console.log(`S ${name.padEnd(10)} ${area.join(' ⇄ ').padEnd(20)} profit ${k(runs.reduce((a, r) => a + r.profit, 0) / 3).padStart(6)}/yr | ${Math.round(empty * 100)}% legs empty`);
  }
}, 3_600_000);
