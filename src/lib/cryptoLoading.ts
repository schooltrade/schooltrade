export const CRYPTO_AUTH_TIMEOUT_MS = 10_000;
export const CRYPTO_REQUEST_TIMEOUT_MS = 15_000;

export class CryptoRequestTimeoutError extends Error {
  constructor() {
    super("החיבור לשמירת הקריפטו לקח יותר מדי זמן. נסה שוב.");
    this.name = "CryptoRequestTimeoutError";
  }
}

/** Bounds required requests and passes cancellation to APIs that support it. */
export const withCryptoTimeout = async <T>(
  operation: (signal: AbortSignal) => Promise<T>,
  timeoutMs = CRYPTO_REQUEST_TIMEOUT_MS,
): Promise<T> => {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      controller.abort();
      reject(new CryptoRequestTimeoutError());
    }, timeoutMs);
  });

  try {
    return await Promise.race([operation(controller.signal), timeout]);
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
};

/** Shares only an active initialization; settled failures and successes can be retried. */
export class CryptoLoadCoordinator<T> {
  private pending: { key: string; promise: Promise<T> } | null = null;

  run(key: string, loader: () => Promise<T>): Promise<T> {
    if (this.pending?.key === key) return this.pending.promise;

    const promise = loader();
    const entry = { key, promise };
    this.pending = entry;
    const clear = () => {
      if (this.pending === entry) this.pending = null;
    };
    promise.then(clear, clear);
    return promise;
  }
}
