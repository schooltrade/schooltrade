import { expect, test } from "bun:test";
import { CryptoLoadCoordinator, CryptoRequestTimeoutError, withCryptoTimeout } from "./cryptoLoading";

test("an unresolved required request times out and aborts", async () => {
  let aborted = false;
  const request = withCryptoTimeout((signal) => new Promise<never>(() => {
    signal.addEventListener("abort", () => { aborted = true; }, { once: true });
  }), 5);

  await expect(request).rejects.toBeInstanceOf(CryptoRequestTimeoutError);
  expect(aborted).toBe(true);
});

test("a slow request that finishes before the deadline returns its real data", async () => {
  const value = await withCryptoTimeout(() => new Promise<string>((resolve) => {
    setTimeout(() => resolve("saved-balance"), 5);
  }), 100);
  expect(value).toBe("saved-balance");
});

test("duplicate initialization for the same account shares one active request", async () => {
  const coordinator = new CryptoLoadCoordinator<string>();
  let calls = 0;
  let finish!: (value: string) => void;
  const loader = () => {
    calls += 1;
    return new Promise<string>((resolve) => { finish = resolve; });
  };

  const first = coordinator.run("account-a:0", loader);
  const duplicate = coordinator.run("account-a:0", loader);
  expect(duplicate).toBe(first);
  expect(calls).toBe(1);
  finish("loaded");
  await expect(first).resolves.toBe("loaded");
});

test("a failed initialization can be retried instead of remaining pending", async () => {
  const coordinator = new CryptoLoadCoordinator<string>();
  await expect(coordinator.run("account-a:0", () => Promise.reject(new Error("offline")))).rejects.toThrow("offline");
  await expect(coordinator.run("account-a:1", () => Promise.resolve("recovered"))).resolves.toBe("recovered");
});

test("a different account never reuses another account's initialization", async () => {
  const coordinator = new CryptoLoadCoordinator<string>();
  const first = coordinator.run("account-a:0", () => new Promise<string>(() => {}));
  const second = coordinator.run("account-b:0", () => Promise.resolve("account-b-state"));
  expect(second).not.toBe(first);
  await expect(second).resolves.toBe("account-b-state");
});
