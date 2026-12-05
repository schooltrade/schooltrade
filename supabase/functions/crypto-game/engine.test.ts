import { describe, expect, test } from "bun:test";
import { applyGameAction, createInitialGameState, sanitizeGameState } from "./engine.ts";

const fixedNow = 1_800_000_000_000;
const fixedRandom = () => 0.5;

const minimalState = (balance: string) => ({
  ...createInitialGameState(fixedNow, fixedRandom),
  balance,
  cryptos: [{ id: "coin", name: "מטבע", symbol: "COIN", price: 1, change24h: 0, isReal: false, owned: 0 }],
});

describe("Crypto backend engine", () => {
  test("initializes the existing 90-coin catalog and exact $20 balance", () => {
    const state = createInitialGameState(fixedNow, fixedRandom);
    expect(state.cryptos).toHaveLength(90);
    expect(state.balance).toBe("20.00");
    expect(state.cryptos[0].price).toBe(0.0007);
  });

  test("subtracts a trade from a very large balance without floating-point corruption", () => {
    const state = minimalState("1234567890123456789012345678901234567890.12");
    const result = applyGameAction(state, "buy", { cryptoId: "coin", amount: "1" }, fixedNow, fixedRandom);
    expect(result.state.balance).toBe("1234567890123456789012345678901234567889.12");
    expect(result.result.cost).toBe("1.00");
  });

  test("preserves upgrades, achievements and statistics during legacy sanitization", () => {
    const legacy = {
      ...minimalState("88"),
      upgrades: { mining: 7 },
      achievements: ["first-trade"],
      statistics: { sessions: 19 },
    };
    const state = sanitizeGameState(legacy);
    expect(state.balance).toBe("88.00");
    expect(state.upgrades).toEqual({ mining: 7 });
    expect(state.achievements).toEqual(["first-trade"]);
    expect(state.statistics).toEqual({ sessions: 19 });
  });

  test("rejects invalid balances instead of converting them to money", () => {
    expect(() => sanitizeGameState({ ...minimalState("20"), balance: "NaN" })).toThrow("Invalid numeric value");
    expect(() => sanitizeGameState({ ...minimalState("20"), balance: "Infinity" })).toThrow("Invalid numeric value");
    expect(() => sanitizeGameState({ ...minimalState("20"), balance: "-1" })).toThrow("Invalid Crypto balance");
  });

  test("a neutral buy and sell returns the exact invested amount once", () => {
    const bought = applyGameAction(minimalState("20.00"), "buy", { cryptoId: "coin", amount: "2" }, fixedNow, fixedRandom);
    expect(bought.state.balance).toBe("18.00");
    const sold = applyGameAction(bought.state, "sell", { cryptoId: "coin", amount: "2" }, fixedNow, fixedRandom);
    expect(sold.state.balance).toBe("20.00");
    expect(sold.result.profit).toBe("0.00");
  });

  test("market ticks cannot silently change the player's cash balance", () => {
    const state = minimalState("999999999999999999999999999999.99");
    const result = applyGameAction(state, "tick", {}, fixedNow + 1000, fixedRandom);
    expect(result.state.balance).toBe(state.balance);
  });

  test("reset creates a fresh $20 game without carrying holdings", () => {
    const bought = applyGameAction(minimalState("20.00"), "buy", { cryptoId: "coin", amount: "2" }, fixedNow, fixedRandom);
    const reset = applyGameAction(bought.state, "reset", {}, fixedNow, fixedRandom);
    expect(reset.state.balance).toBe("20.00");
    expect(reset.state.portfolio).toEqual({});
    expect(reset.state.holdings).toEqual({});
  });
});
