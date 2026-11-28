import { afterEach, describe, expect, it } from 'vitest';
import { ECONOMY, areaMarket, economyDay, priceLevel, recordDelivery } from '../src/sim/economy';
import { newGame } from '../src/sim/game';
import { areaPorts, regionOf } from '../src/sim/regions';
import { getWorld, setEra } from '../src/sim/world';

describe('a flooded area', () => {
  afterEach(() => setEra('modern'));

  it('the captain says so once, and it clears when the markets recover', () => {
    setEra('sail', 'chinese');
    const w = getWorld();
    const g = newGame(71);
    const ship = g.fleet[0];
    const stops = areaPorts([regionOf(ship.location)!]).filter((id) => w.ports[id]);
    expect(stops.length).toBeGreaterThan(1);
    ship.orders = { stops, next: 0, mode: 'best', repairBelow: 50, area: ['x'] };
    g.captains = [{ id: 1, name: 'Lin', skill: 2, wage: 20_000, home: 'x', shipId: ship.id }];
    ship.captainId = 1;
    expect(areaMarket(w, g, stops)).toBe(1);
    // Every market there flooded to half price.
    for (const id of stops) g.ports[id].prices = Object.fromEntries(w.ports[id].demands.map((d) => [d.good, 0.5]));
    economyDay(w, g, 1);
    expect(ship.orders.flooded).toBe(true);
    expect(g.log[0].text).toMatch(/Captain Lin .*flooded/);
    const notes = g.log.length;
    economyDay(w, g, 2);
    expect(g.log.length).toBe(notes);                        // said once
    for (const id of stops) g.ports[id].prices = {};
    economyDay(w, g, 3);
    expect(ship.orders.flooded).toBeUndefined();
    expect(ECONOMY.priceRecovery).toBe(0.02);
  });

  it('a great market takes a delivery in its stride: Canton moves a third as much as Zeelandia', () => {
    setEra('sail', 'chinese');
    const w = getWorld();
    const g = newGame(72);
    expect(w.ports.canton.size).toBe(3);
    expect(w.ports.zeelandia.size ?? 1).toBe(1);
    recordDelivery(w, g, 'canton', 'pepper', 100);
    recordDelivery(w, g, 'zeelandia', 'pepper', 100);
    const dropCanton = 1 - priceLevel(g, 'canton', 'pepper'), dropZeelandia = 1 - priceLevel(g, 'zeelandia', 'pepper');
    expect(dropCanton).toBeGreaterThan(0);
    expect(dropCanton / dropZeelandia).toBeCloseTo(1 / 3, 1);
  });
});
