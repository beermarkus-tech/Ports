// The passage: where a ship at sea is, the wind she has, and her log, day by day.
// Worked out from the voyage itself (route, dates, incidents) and the prevailing winds,
// so it needs nothing saved and reads the same every time.

import { monthOf, windAt, windFactor, type Wind } from './wind';
import type { ActiveVoyage, VoyageEvent } from './types';
import type { World } from './world';

const DEG = Math.PI / 180;

/** A point along a route: position (degrees) and course (radians, 0 = east, π/2 = north). */
export interface RoutePoint { lon: number; lat: number; course: number }

/** Where along a route a ship is, at `frac` (0 at the start, 1 at the end) of its length. */
export function pointAlong(world: World, path: string[], frac: number): RoutePoint {
  const pts = path.map((id) => world.points[id]).filter(Boolean);
  if (pts.length === 0) return { lon: 0, lat: 0, course: 0 };
  if (pts.length === 1) return { lon: pts[0].lon, lat: pts[0].lat, course: 0 };
  const legs = pts.slice(1).map((b, i) => {
    const a = pts[i];
    const dLon = ((b.lon - a.lon + 540) % 360) - 180;
    const dx = dLon * Math.cos(((a.lat + b.lat) / 2) * DEG), dy = b.lat - a.lat;
    return { a, dLon, dLat: dy, len: Math.hypot(dx, dy), course: Math.atan2(dy, dx) };
  });
  const total = legs.reduce((s, l) => s + l.len, 0) || 1;
  let left = Math.max(0, Math.min(1, frac)) * total;
  for (const l of legs) {
    if (left <= l.len || l === legs[legs.length - 1]) {
      const k = l.len ? Math.min(1, left / l.len) : 0;
      const lon = ((l.a.lon + l.dLon * k + 540) % 360) - 180;
      return { lon, lat: l.a.lat + l.dLat * k, course: l.course };
    }
    left -= l.len;
  }
  return { lon: pts[0].lon, lat: pts[0].lat, course: 0 };
}

/** Great-circle distance in nautical miles. */
export function nmBetween(a: { lon: number; lat: number }, b: { lon: number; lat: number }): number {
  const p1 = a.lat * DEG, p2 = b.lat * DEG, dl = (b.lon - a.lon) * DEG;
  const c = Math.sin(p1) * Math.sin(p2) + Math.cos(p1) * Math.cos(p2) * Math.cos(dl);
  return Math.acos(Math.max(-1, Math.min(1, c))) * 3440;
}

const COMPASS = ['east', 'north-east', 'north', 'north-west', 'west', 'south-west', 'south', 'south-east'];
/** "a fresh breeze from the north-east" (the wind's `toward` is where it blows to). */
export function windWords(w: Wind): string {
  if (w.strength < 0.2) return 'calms and light airs';
  const from = w.toward + Math.PI;
  const point = COMPASS[((Math.round(from / (Math.PI / 4)) % 8) + 8) % 8];
  const force = w.strength < 0.5 ? 'a moderate breeze' : w.strength < 0.8 ? 'a fresh breeze' : 'a strong wind';
  return `${force} from the ${point}`;
}

/** "off Malacca" near a port, else "12°N 88°E". */
export function placeWords(world: World, at: { lon: number; lat: number }): string {
  let best: { name: string; nm: number } | null = null;
  for (const p of world.portList) {
    const nm = nmBetween(at, p);
    if (!best || nm < best.nm) best = { name: p.name, nm };
  }
  if (best && best.nm < 60) return `off ${best.name}`;
  if (best && best.nm < 250) return `${Math.round(best.nm / 10) * 10} miles from ${best.name}`;
  const lat = `${Math.abs(Math.round(at.lat))}°${at.lat >= 0 ? 'N' : 'S'}`, lon = `${Math.abs(Math.round(at.lon))}°${at.lon >= 0 ? 'E' : 'W'}`;
  return `at sea, ${lat} ${lon}`;
}

/** The nearest port and how far it is (for a coast on the horizon). */
export function nearestPort(world: World, at: { lon: number; lat: number }): { id: string; name: string; nm: number } | null {
  let best: { id: string; name: string; nm: number } | null = null;
  for (const p of world.portList) {
    const nm = nmBetween(at, p);
    if (!best || nm < best.nm) best = { id: p.id, name: p.name, nm };
  }
  return best;
}

/** The moon: 0 new, 0.5 full, back to 1 (new). */
export function moonPhase(world: World, day: number): number {
  const t = Date.UTC(world.era.startYear, 0, 1) + day * 86_400_000;
  const ref = Date.UTC(2000, 0, 6, 18, 14);           // a new moon
  const syn = 29.530588853 * 86_400_000;
  return ((((t - ref) % syn) + syn) % syn) / syn;
}

/** One day of a ship's log. */
export interface LogEntry {
  /** Day of the voyage (1 = the first day out) and the game day it ended. */
  day: number;
  atDay: number;
  lon: number;
  lat: number;
  miles: number;
  wind: string;
  where: string;
  events: string[];
}

/** What the log needs of a voyage (an active one, or a finished one from its report). */
export interface LogSource { path: string[]; distance: number; departDay: number; seaArrivalDay: number; events: VoyageEvent[] }

export function logSource(v: ActiveVoyage): LogSource {
  return { path: v.path, distance: v.distance, departDay: v.departDay, seaArrivalDay: v.seaArrivalDay, events: v.events };
}

/**
 * The ship's log up to `today` (the whole passage if she has arrived): a day per entry. Miles
 * run follow the wind at her position (more running before it, little in calms), adding up to
 * the real distance.
 */
export function shipsLog(world: World, v: LogSource, today: number, rig?: 'junk'): LogEntry[] {
  const seaDays = Math.max(1, Math.ceil(v.seaArrivalDay - v.departDay - 1e-6));
  // Speed through each day by the wind there, then scaled so the days add up to the distance.
  const speed: number[] = [];
  for (let d = 0; d < seaDays; d++) {
    const at = pointAlong(world, v.path, (d + 0.5) / seaDays);
    const w = windAt(at.lon, at.lat, monthOf(world, v.departDay + d));
    speed.push(world.era.wind ? windFactor(at.course, w, rig) : 1);
  }
  const sum = speed.reduce((a, b) => a + b, 0) || 1;
  const out: LogEntry[] = [];
  let run = 0;
  const lastDay = Math.min(seaDays, Math.floor(today - v.departDay + 1e-6));
  for (let d = 1; d <= lastDay; d++) {
    const miles = Math.round((v.distance * speed[d - 1]) / sum);
    run += miles;
    const at = pointAlong(world, v.path, Math.min(1, run / Math.max(1, v.distance)));
    const w = windAt(at.lon, at.lat, monthOf(world, v.departDay + d));
    out.push({
      day: d, atDay: v.departDay + d, lon: at.lon, lat: at.lat, miles,
      wind: world.era.wind ? windWords(w) : '', where: placeWords(world, at),
      events: v.events.filter((e) => e.day === d).map((e) => e.text),
    });
  }
  return out;
}
