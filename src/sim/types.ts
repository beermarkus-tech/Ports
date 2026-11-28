// Pure data types shared by the simulation. No DOM, no rendering.

export type CargoClass = 'bulk' | 'general' | 'liquid' | 'reefer';

export interface GoodDef {
  id: string;
  name: string;
  cargoClass: CargoClass;
  /** $ per ton per 1000 nm (plus a fixed handling share, see contracts.ts). */
  freightRate: number;
  lotMin: number;
  lotMax: number;
  /** Occasionally a much bigger shipment (for bulkers, tankers, big ships) up to this size. */
  bigLotMax?: number;
}

export interface PortDef {
  id: string;
  name: string;
  country: string;
  lat: number;
  lon: number;
  /** Base bunker price, $ per ton. */
  fuelPrice: number;
  /** Base port fee for a ship of sizeFactor 1. */
  portFee: number;
  /** How big a market the port is (1 small, the default; 2 middling; 3 great): a delivery moves its prices less. */
  size?: number;
  /** Ports with a shipyard sell new ships. */
  shipyard?: boolean;
  /** A settlement site of this house (Age of Sail): hidden and inert until the house founds it there. */
  site?: 'dutch' | 'chinese';
  /** Where the map label goes relative to the port (default right). */
  label?: "left" | "right" | "above" | "below";
  produces: { good: string; weight: number }[];
  demands: { good: string; strength: number }[];
}

export interface ShipTypeDef {
  id: string;
  name: string;
  description: string;
  /** Price of a brand-new ship at a shipyard. */
  newPrice: number;
  capacity: number;
  speedKn: number;
  fuelPerDay: number;
  bunkerCapacity: number;
  dailyCost: number;
  sizeFactor: number;
  repairCostPerPoint: number;
  cargoClasses: CargoClass[];
  /** Drawing style; sailing ships say 'sail' (others follow their cargo classes). */
  family?: 'sail';
  /** Junks: battened sails (point higher into the wind) and watertight compartments (fewer leaks). */
  rig?: 'junk';
}

export interface Contract {
  id: number;
  good: string;
  tons: number;
  origin: string;
  dest: string;
  pay: number;
  /** Absolute game day by which the cargo must be delivered for full pay. */
  deadline: number;
  postedDay: number;
  /** A premium job: pays far more, tight deadline, only for ships you command yourself. */
  premium?: PremiumKind;
}

export type PremiumKind = 'express' | 'hazardous' | 'government' | 'project';

/** A captain you can hire to run a ship by itself within a trading area. */
export interface Captain {
  id: number;
  name: string;
  /** 1 (green) to 3 (veteran): how well the captain picks cargo and ports. */
  skill: 1 | 2 | 3;
  /** Dollars a month, charged daily. */
  wage: number;
  /** Region the captain knows best (more cargo booked there). */
  home: string;
  /** The ship the captain is running, if any. */
  shipId?: number;
}

/** A ship's month: what it earned and what it cost (fuel, fees, upkeep, repairs, incidents, its captain). */
export interface ShipMonth { m: number; revenue: number; costs: number }

export interface ShipState {
  id: number;
  name: string;
  typeId: string;
  /** The port the ship is in, or the port it last left while at sea. */
  location: string;
  /** Fuel aboard (at sea: what it left with; see voyage for the arrival figure). */
  fuel: number;
  /** 0..100 */
  condition: number;
  /** Years. Older ships are slower, thirstier and break down more. */
  age: number;
  cargo: Contract[];
  /** Where the player is ultimately heading, kept while the ship calls at ports on the way ("Go via"). */
  plannedDest?: string;
  /** Settlers aboard, bound for the settlement (each takes a ton of hold room). */
  settlers?: number;
  /** Goods bought on your own account (Age of Sail): what's aboard and what it cost in all. */
  goods?: OwnLot[];
  /** Set while the ship is at sea. */
  voyage?: ActiveVoyage;
  /** In dry dock until this day. */
  busyUntil?: number;
  /** Ordered to wait in port until this day (a very large number = laid up until further notice). */
  waitUntil?: number;
  /** A round trip the ship sails by itself (loading, bunkering and docking on the way). */
  orders?: StandingOrders;
  /** Results of recent legs, for the fleet overview. */
  /** Her last 90 days: each leg's net, and each own-account sale's profit (`trade`). */
  earnings?: { day: number; net: number; trade?: boolean }[];
  /** The ship's own books by calendar month (last 24). */
  books?: ShipMonth[];
  /** The hired captain running this ship (it then sails its orders by itself). */
  captainId?: number;
  /** Just arrived under your command: you may dock it yourself and save the pilot (until it sails). */
  docking?: { port: string; services: number; portFee: number };
}

/** A programmed round trip: the ship works through `stops` in a loop on its own. */
export interface StandingOrders {
  /** Ports in order; after the last it heads for the first again. */
  stops: string[];
  /** Index in `stops` of the port it heads for next (in 'loop' mode). */
  next: number;
  /**
   * 'best': at each call, sail to whichever of the stops pays best right now.
   * 'loop': visit the stops strictly in order. Older saves have no mode (= loop).
   */
  mode?: 'best' | 'loop';
  /** Goes into dry dock when its condition falls below this (%). */
  repairBelow: number;
  /** Set when the ship hit a problem and stopped to ask for orders. */
  halted?: string;
  /** The trading area: one region, or two for a lane between them (stops are their ports). */
  area?: string[];
  /** The captain finds his area's markets flooded (prices well down): he asks for another area. */
  flooded?: boolean;
  /** On a lane: legs in a row within the same region (a lane crosses after at most one). */
  localLegs?: number;
  /** Days spent in this port waiting for cargo (an empty hold sails only after a few). */
  idleDays?: number;
}

/**
 * A voyage in progress. Its course (storms, breakdowns, fuel burned) is worked
 * out when the ship casts off; the world clock then plays it out.
 */
export interface ActiveVoyage {
  from: string;
  to: string;
  path: string[];
  distance: number;
  departDay: number;
  /** When the ship reaches the destination (after any delays at sea). */
  seaArrivalDay: number;
  /** When it has finished unloading and is ready for orders. */
  arriveDay: number;
  events: VoyageEvent[];
  startFuel: number;
  fuelAtArrival: number;
  fuelUsed: number;
  startCondition: number;
  conditionAtArrival: number;
  /** Breakdown repairs and emergency fuel, paid on arrival. */
  eventCosts: number;
  canalFees: number;
  /** A strike delay has already been added on arrival. */
  strikeApplied?: boolean;
}

/** A ship offered for sale in a port's market (new at shipyards, used anywhere). */
export interface ShipOffer {
  id: number;
  typeId: string;
  name: string;
  age: number;
  condition: number;
  price: number;
}

export interface OwnLot {
  good: string;
  tons: number;
  /** What you paid for these tons, in all. */
  cost: number;
  /** Where it was bought. */
  from: string;
}

export interface PortState {
  /** Deviation from base fuel price, e.g. 0.1 = +10%. */
  fuelDev: number;
  board: Contract[];
  market: ShipOffer[];
  /**
   * Price level per good this port buys (1 = normal). Deliveries push it down,
   * events push it up, and it drifts back to normal over time.
   */
  prices: Record<string, number>;
  /** Age of Sail trade: how far each good's price has wandered from normal (1 = normal). */
  drift?: Record<string, number>;
  /** Age of Sail trade: weekly price samples (ƒ/t per good), for the news that reaches you late. */
  hist?: { day: number; p: Record<string, number> }[];
}

export type WorldEventKind = 'strike' | 'harvest' | 'boom' | 'canal' | 'oilShock';

export interface WorldEvent {
  id: number;
  kind: WorldEventKind;
  startDay: number;
  endDay: number;
  /** Affected port (strike, boom). */
  port?: string;
  /** Affected good (harvest failure). */
  good?: string;
  /** Closed canal id (canal). */
  canal?: string;
  /** How much more a boom pays (default ECONOMY.boomBoost). */
  boost?: number;
  /** Oil price shift while active, e.g. 0.35 or -0.25 (oil shock). */
  oilShift?: number;
  headline: string;
}

export interface OilMarket {
  /** World oil price index (1 = normal); all bunker prices follow it. */
  index: number;
  /** Weekly samples of the index, oldest first (at most a year). */
  history: number[];
}

export type VoyageEventKind = 'storm' | 'breakdown' | 'emergencyFuel' | 'strike';

export interface VoyageEvent {
  /** Day of the voyage (1 = first day). */
  day: number;
  /** Absolute game day the event happens. */
  atDay: number;
  kind: VoyageEventKind;
  text: string;
  delayDays: number;
  cost: number;
}

export interface Delivery {
  contract: Contract;
  paid: number;
  lateDays: number;
}

export interface VoyageReport {
  shipId: number;
  shipName: string;
  /** The ship was on standing orders: reported in passing, it didn't stop for the player. */
  auto?: boolean;
  from: string;
  to: string;
  path: string[];
  distance: number;
  departDay: number;
  arriveDay: number;
  fuelUsed: number;
  conditionLoss: number;
  events: VoyageEvent[];
  deliveries: Delivery[];
  revenue: number;
  upkeep: number;
  portFee: number;
  /** Pilot and tugs on arrival (missing in older reports). */
  services?: number;
  canalFees: number;
  eventCosts: number;
  /** Result of the leg: revenue minus upkeep, fees and event costs (fuel was paid when bunkering). */
  net: number;
  /** How the buyers' prices reacted to this delivery. */
  marketNotes: string[];
  /** World news that broke while at sea. */
  news: string[];
  /** Ports found for the first time on this leg (Age of Sail). */
  discovered?: string[];
  /** Waypoints and ports newly charted on this leg. */
  charted?: number;
}

export interface LogEntry {
  day: number;
  text: string;
  amount?: number;
}

export interface GameState {
  version: 4;
  /** Which era the game is set in (missing = modern). */
  era?: 'modern' | 'sail';
  /** Age of Sail: the merchant house (missing = Dutch). */
  house?: 'dutch' | 'chinese';
  /** Age of Sail: sea-lane nodes (ports and waypoints) this house has charted. Undefined: no fog. */
  charted?: string[];
  /** The company's name, as on the start screen. */
  company?: string;
  rng: number;
  day: number;
  cash: number;
  /** Outstanding bank loan, secured on the fleet. */
  loan: number;
  fleet: ShipState[];
  ports: Record<string, PortState>;
  nextId: number;
  log: LogEntry[];
  stats: { voyages: number; revenue: number; fuelSpent: number; delivered: number; interestPaid: number; upkeepPaid: number; shipsOwned: number };
  /** Arrival reports not yet shown to the player, oldest first. */
  reports: VoyageReport[];
  gameOver?: string;
  /** Money by calendar month (oldest first), for the company charts. Missing in older saves. */
  books?: MonthBook[];
  /** Captains on the payroll, and the ones looking for work. Missing in older saves. */
  captains?: Captain[];
  captainPool?: Captain[];
  /** 1650 captains' wages already brought down to the Age of Sail level (build 98). */
  sailWages?: boolean;
  /** The house's settlement (Age of Sail), once founded. */
  settlement?: Settlement;
  /** The guide: steps done (they stay done). Missing until the game first meets the guide. */
  guide?: { done: string[]; /** The day each step was done (steps done before build 62 have none). */ when?: Record<string, number> };
  /** Net-worth milestones reached, with the day each was reached. */
  milestones: { amount: number; day: number }[];
  oil: OilMarket;
  /** World events: active and recently ended (kept for the news list). */
  events: WorldEvent[];
}

/** A settlement of your own (see settlement.ts). */
export interface Settlement {
  /** The site's port id. */
  site: string;
  founded: number;
  stage: 'camp' | 'outpost' | 'village' | 'town' | 'port';
  /** People living there (fractional while it grows slowly). */
  people: number;
  /** Tons in store, by good (rice, grain, timber, tools). */
  stores: Record<string, number>;
  /** How many of each building. */
  buildings: Record<string, number>;
  /** The building under way: person-days of work done. */
  project?: { id: string; done: number };
  /** The days the fields were cleared (each harvests after a while). */
  fields?: number[];
  /** Days in a row without food. */
  hungry?: number;
  /** People at home willing to go out as settlers now (it refills slowly). */
  willing?: number;
  /** Tons of its own goods loaded aboard your ships, all told (for the guide). */
  shipped?: number;
  /** Harbour dues and trade earned since the port opened, all told. */
  dues?: number;
  /** What happened there lately (newest first). */
  news: { day: number; text: string; kind: 'good' | 'bad' | 'info' }[];
}

/** One calendar month of the company's money. Costs are positive numbers. */
export interface MonthBook {
  /** Months since January 2000 (0 = Jan 2000). */
  m: number;
  revenue: number;
  fuel: number;
  /** Port fees and canal dues. */
  fees: number;
  upkeep: number;
  interest: number;
  repairs: number;
  /** Breakdowns at sea and emergency bunkers. */
  incidents: number;
  /** Captains' wages (missing in books from before captains). */
  wages?: number;
  /** The settlement: charter, rent, settlers and buildings (missing in older books). */
  settlement?: number;
  /** Profit (or loss) on goods traded on your own account: what they sold for less what they cost. */
  trade?: number;
  shipsBought: number;
  shipsSold: number;
  /** Position at the end of the month (or the latest day, for the current month). */
  netWorth: number;
  cash: number;
  loan: number;
}
