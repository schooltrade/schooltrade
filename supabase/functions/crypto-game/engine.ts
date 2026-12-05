import Decimal from "decimal.js";
import { BASE_CRYPTOS } from "./catalog.ts";

Decimal.set({ precision: 120, rounding: Decimal.ROUND_HALF_UP });

const MAX_CAP = 1e16;
const MIN_PRICE = 0.0001;
const MAX_SPIKE_MULT = 1000;
const MAX_PERCENT = 1e6;
const EVENT_DURATION_MS = 24 * 60 * 60 * 1000;

export interface CryptoCoin {
  id: string;
  name: string;
  symbol: string;
  price: number;
  change24h: number;
  isReal: boolean;
  owned: number;
  isCustom?: boolean;
  preEventPrice?: number;
}

export interface Holding {
  amount: number;
  buyPercentage: number;
  investedAmount: number;
}

export interface EventData {
  startTime: number;
  preEventPrices: Record<string, number>;
  eventActive: boolean;
}

export interface GameState {
  balance: string;
  cryptos: CryptoCoin[];
  portfolio: Record<string, number>;
  holdings: Record<string, Holding[]>;
  totalInvested: number;
  history: { action: string; timestamp: number }[];
  _eventData?: EventData;
  [key: string]: unknown;
}

export type CryptoAction = "buy" | "sell" | "create" | "tick" | "reset";
export type RandomSource = () => number;

const decimal = (value: unknown): Decimal => {
  try {
    const parsed = new Decimal(String(value ?? ""));
    if (!parsed.isFinite()) throw new Error("Non-finite number");
    return parsed;
  } catch {
    throw new Error("Invalid numeric value");
  }
};

const numberValue = (value: unknown, fallback = 0): number => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const safePrice = (value: number, previous = MIN_PRICE): number => {
  if (!Number.isFinite(value)) return previous;
  return Math.min(MAX_CAP, Math.max(MIN_PRICE, value));
};

const safePercent = (value: number): number => {
  if (!Number.isFinite(value)) return 0;
  return Math.max(-MAX_PERCENT, Math.min(MAX_PERCENT, value));
};

const safeAmount = (value: unknown): number => {
  const parsed = numberValue(value);
  if (parsed <= 0) throw new Error("Amount must be positive");
  return parsed;
};

const randomId = (random: RandomSource): string =>
  Math.floor(random() * 0xffffffff).toString(36).padStart(7, "0").slice(0, 7);

const appendHistory = (state: GameState, action: string, now: number): void => {
  state.history = [{ action, timestamp: now }, ...(state.history || [])].slice(0, 50);
};

export const createInitialGameState = (
  now = Date.now(),
  random: RandomSource = Math.random,
): GameState => ({
  balance: "20.00",
  cryptos: BASE_CRYPTOS.map((coin) => ({
    ...coin,
    id: randomId(random),
    change24h: (random() - 0.5) * 40,
    owned: 0,
  })).sort((a, b) => a.price - b.price),
  portfolio: {},
  holdings: {},
  totalInvested: 0,
  history: [{ action: "משחק התחיל עם $20", timestamp: now }],
  _eventData        : { startTime: now, preEventPrices: {}, eventActive: true },
});

export const sanitizeGameState = (
  input: unknown,
  legacyEventData?: unknown,
): GameState => {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new Error("Invalid Crypto save");
  }
  const raw = input as Record<string, unknown>;
  if (!Array.isArray(raw.cryptos) || raw.cryptos.length === 0) {
    throw new Error("Invalid Crypto catalog");
  }
  const balance = decimal(raw.balance ?? 20);
  if (balance.isNegative()) throw new Error("Invalid Crypto balance");

  const cryptos: CryptoCoin[] = raw.cryptos
    .filter((coin): coin is Record<string, unknown> => !!coin && typeof coin === "object")
    .map((coin) => ({
      id: String(coin.id ?? ""),
      name: String(coin.name ?? ""),
      symbol: String(coin.symbol ?? ""),
      price: safePrice(numberValue(coin.price, MIN_PRICE)),
      change24h: safePercent(numberValue(coin.change24h)),
      isReal: Boolean(coin.isReal),
      owned: Math.max(0, Math.min(MAX_CAP, numberValue(coin.owned))),
      ...(coin.isCustom ? { isCustom: true } : {}),
      ...(coin.preEventPrice !== undefined
        ? { preEventPrice: safePrice(numberValue(coin.preEventPrice, MIN_PRICE)) }
        : {}),
    }))
    .filter((coin) => coin.id.length > 0);
  if (cryptos.length === 0) throw new Error("Invalid Crypto catalog");

  const portfolio: Record<string, number> = {};
  if (raw.portfolio && typeof raw.portfolio === "object" && !Array.isArray(raw.portfolio)) {
    for (const [id, value] of Object.entries(raw.portfolio)) {
      const amount = numberValue(value);
      if (amount > 0) portfolio[id] = Math.min(MAX_CAP, amount);
    }
  }

  const holdings: Record<string, Holding[]> = {};
  if (raw.holdings && typeof raw.holdings === "object" && !Array.isArray(raw.holdings)) {
    for (const [id, values] of Object.entries(raw.holdings)) {
      if (!Array.isArray(values)) continue;
      const cleaned = values.map((value) => ({
        amount: Math.max(0, Math.min(MAX_CAP, numberValue(value?.amount))),
        buyPercentage: safePercent(numberValue(value?.buyPercentage)),
        investedAmount: Math.max(0, Math.min(MAX_CAP, numberValue(value?.investedAmount))),
      })).filter((holding) => holding.amount > 0);
      if (cleaned.length) holdings[id] = cleaned;
    }
  }

  let eventData: EventData | undefined;
  const candidate = legacyEventData ?? raw._eventData;
  if (candidate && typeof candidate === "object" && !Array.isArray(candidate)) {
    const event = candidate as Record<string, unknown>;
    const preEventPrices: Record<string, number> = {};
    if (event.preEventPrices && typeof event.preEventPrices === "object") {
      for (const [id, value] of Object.entries(event.preEventPrices)) {
        preEventPrices[id] = safePrice(numberValue(value, MIN_PRICE));
      }
    }
    eventData = {
      startTime: Math.max(0, numberValue(event.startTime, Date.now())),
      preEventPrices,
      eventActive: Boolean(event.eventActive),
    };
  }

  return {
    ...raw,
    balance: balance.toFixed(2),
    cryptos,
    portfolio,
    holdings,
    totalInvested: Math.max(0, Math.min(MAX_CAP, numberValue(raw.totalInvested))),
    history: Array.isArray(raw.history) ? raw.history.slice(0, 50) as GameState["history"] : [],
    ...(eventData ? { _eventData: eventData } : {}),
  } as GameState;
};

const buy = (state: GameState, payload: Record<string, unknown>, now: number) => {
  const id = String(payload.cryptoId ?? "");
  const coin = state.cryptos.find((entry) => entry.id === id);
  if (!coin) throw new Error("Unknown coin");
  const amountDecimal = decimal(payload.amount);
  if (amountDecimal.lte(0)) throw new Error("Invalid amount");
  const amount = safeAmount(amountDecimal.toString());
  const cost = decimal(coin.price).mul(amountDecimal).toDecimalPlaces(2);
  const balance = decimal(state.balance);
  if (cost.lte(0) || balance.lt(cost)) throw new Error("Insufficient balance");

  const costNumber = Math.min(MAX_CAP, cost.toNumber());
  state.balance = balance.minus(cost).toFixed(2);
  state.portfolio[id] = (state.portfolio[id] || 0) + amount;
  state.holdings[id] = [
    ...(state.holdings[id] || []),
    { amount, buyPercentage: coin.change24h, investedAmount: costNumber },
  ];
  state.totalInvested = Math.min(MAX_CAP, state.totalInvested + costNumber);
  state.cryptos = state.cryptos.map((entry) =>
    entry.id === id ? { ...entry, owned: (entry.owned || 0) + amount } : entry
  );
  appendHistory(state, `קנית ${amount} ${coin.name} ב-$${cost.toFixed(2)}`, now);
  return { cost: cost.toFixed(2), buyPercentage: coin.change24h };
};

const sell = (state: GameState, payload: Record<string, unknown>, now: number) => {
  const id = String(payload.cryptoId ?? "");
  const coin = state.cryptos.find((entry) => entry.id === id);
  if (!coin) throw new Error("Unknown coin");
  const amountDecimal = decimal(payload.amount);
  const amount = safeAmount(amountDecimal.toString());
  if (amountDecimal.gt(decimal(state.portfolio[id] || 0))) throw new Error("Insufficient coins");

  let remaining = amountDecimal;
  let invested = new Decimal(0);
  let profit = new Decimal(0);
  const updatedHoldings: Holding[] = [];

  for (const holding of state.holdings[id] || []) {
    if (remaining.lte(0)) {
      updatedHoldings.push(holding);
      continue;
    }
    const holdingAmount = decimal(holding.amount);
    const take = Decimal.min(remaining, holdingAmount);
    const partInvested = take.div(holdingAmount).mul(decimal(holding.investedAmount));
    const partProfit = partInvested.mul(
      decimal(coin.change24h).minus(decimal(holding.buyPercentage)).div(100),
    );
    invested = invested.plus(partInvested);
    profit = profit.plus(partProfit);
    remaining = remaining.minus(take);
    const left = holdingAmount.minus(take);
    if (left.gt(0)) {
      updatedHoldings.push({
        ...holding,
        amount: left.toNumber(),
        investedAmount: decimal(holding.investedAmount).minus(partInvested).toNumber(),
      });
    }
  }
  if (remaining.gt(0.00000001)) throw new Error("Holdings do not match portfolio");

  const finalValue = Decimal.max(0, invested.plus(profit));
  state.balance = decimal(state.balance).plus(finalValue).toFixed(2);
  const newOwned = decimal(state.portfolio[id] || 0).minus(amountDecimal);
  if (newOwned.lte(0)) {
    delete state.portfolio[id];
    delete state.holdings[id];
  } else {
    state.portfolio[id] = newOwned.toNumber();
    state.holdings[id] = updatedHoldings;
  }
  state.cryptos = state.cryptos.map((entry) =>
    entry.id === id ? { ...entry, owned: Math.max(0, (entry.owned || 0) - amount) } : entry
  );
  appendHistory(state, `מכרת ${amount} ${coin.name} ב-$${finalValue.toFixed(2)}`, now);
  return { value: finalValue.toFixed(2), profit: profit.toFixed(2) };
};

const create = (
  state: GameState,
  payload: Record<string, unknown>,
  now: number,
  random: RandomSource,
) => {
  const name = String(payload.name ?? "").trim();
  const amountDecimal = decimal(payload.amount);
  const price = decimal(payload.price);
    const amount = safeAmount(amountDecimal.toString());
  if (!name || amountDecimal.lte(0) || price.lte(0)) throw new Error("Invalid custom coin");
  const cost = price.mul(amountDecimal).toDecimalPlaces(2);
  const balance = decimal(state.balance);
  if (cost.lte(0) || balance.lt(cost)) throw new Error("Insufficient balance");

  const id = randomId(random);
  const priceNumber = safePrice(price.toNumber());
  const costNumber = Math.min(MAX_CAP, cost.toNumber());
    state.balance = balance.minus(cost).toFixed(2);
  state.cryptos = [...state.cryptos, {
    id,
    name,
    symbol: name.slice(0, 4).toUpperCase(),
    price: priceNumber,
    change24h: 0,
    isReal: false,
    owned: amount,
    isCustom: true,
  }].sort((a, b) => a.price - b.price);
  state.portfolio[id] = amount;
  state.holdings[id] = [{ amount, buyPercentage: 0, investedAmount: costNumber }];
  appendHistory(state, `יצרת מטבע חדש: ${name}`, now);
  return { cryptoId: id, cost: cost.toFixed(2) };
};

const tick = (state: GameState, now: number, random: RandomSource) => {
  const event = state._eventData || { startTime: now, preEventPrices: {}, eventActive: true };
  const eventActive = event.eventActive && now - event.startTime < EVENT_DURATION_MS;
  const eventJustEnded = event.eventActive && now - event.startTime >= EVENT_DURATION_MS;
  const preEventPrices = { ...event.preEventPrices };
  if (eventActive && Object.keys(preEventPrices).length === 0) {
    for (const coin of state.cryptos) preEventPrices[coin.id] = coin.price;
  }

  let spike: { id: string; name: string; multiplier: number } | null = null;
  let surge: { name: string; change: number } | null = null;
  state.cryptos = state.cryptos.map((coin) => {
    const previousPrice = safePrice(coin.price);
    if (eventJustEnded && preEventPrices[coin.id]) {
      const finalPrice = safePrice(Math.max(previousPrice, preEventPrices[coin.id] * 1.01));
      return { ...coin, price: finalPrice, change24h: safePercent((finalPrice - previousPrice) / previousPrice * 100) };
    }

    if ((coin.owned || 0) > 0 && random() < 0.001) {
      const headroom = previousPrice > 0 ? MAX_CAP / previousPrice : MAX_SPIKE_MULT;
      const multiplier = Math.max(2, Math.min(MAX_SPIKE_MULT, 20000, headroom));
      const price = safePrice(previousPrice * multiplier, previousPrice);
      spike = { id: coin.id, name: coin.name, multiplier };
      return { ...coin, price, change24h: safePercent((multiplier - 1) * 100) };
    }

    const volatility = eventActive
      ? previousPrice > 10000 ? 0.6 : previousPrice > 100 ? 0.45 : 0.35
      : previousPrice > 10000 ? 0.35 : previousPrice > 100 ? 0.25 : 0.18;
    const bias = eventActive ? 0.15 : 0.02;
    const change = (random() - 0.5 + bias) * volatility * 2;
    let price = previousPrice * (1 + change);

    if (eventActive && random() < 0.08) {
      const multiplier = 1 + random() * 2 + 0.5;
      price = safePrice(previousPrice * multiplier, previousPrice);
      const surgeChange = safePercent((price - previousPrice) / previousPrice * 100);
      if (surgeChange > 100 && !surge) surge = { name: coin.name, change: surgeChange };
      return { ...coin, price, change24h: surgeChange };
    }

    const crashChance = eventActive
      ? previousPrice > 50000 ? 0.005 : 0.002
      : previousPrice > 50000 ? 0.02 : previousPrice > 1000 ? 0.01 : 0.005;
    if (random() < crashChance) {
      price = eventActive
        ? previousPrice * (0.7 + random() * 0.2)
        : previousPrice * (0.3 + random() * 0.4);
    }
    const finalPrice = safePrice(price, previousPrice);
    return { ...coin, price: finalPrice, change24h: safePercent((finalPrice - previousPrice) / previousPrice * 100) };
  });

  state._eventData = { startTime: event.startTime, preEventPrices, eventActive: !eventJustEnded && event.eventActive };
  if (spike) appendHistory(state, `ספייק קיצוני! ${spike.name}`, now);
  else if (surge) appendHistory(state, `זינוק! ${surge.name}`, now);
  return { spike, surge, eventEnded: eventJustEnded };
};

export const applyGameAction = (
  input: GameState,
  action: CryptoAction,
  payload: Record<string, unknown> = {},
  now = Date.now(),
  random: RandomSource = Math.random,
): { state: GameState; result: Record<string, unknown> } => {
  if (action === "reset") {
    return { state: createInitialGameState(now, random), result: {} };
  }
  const state = sanitizeGameState(JSON.parse(JSON.stringify(input)));
  let result: Record<string, unknown>;
    if (action === "buy") result = buy(state, payload, now);
  else if (action === "sell") result = sell(state, payload, now);
  else if (action === "create") result = create(state, payload, now, random);
  else if (action === "tick") result = tick(state, now, random);
  else throw new Error("Unsupported Crypto action");
  decimal(state.balance);
  return { state, result };
};
