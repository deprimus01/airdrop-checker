import { CHAIN_ID } from "./chain.ts";

// Thin client for the Etherscan V2 API (one endpoint, chain chosen with
// `chainid`). The API key travels in the request URL, so errors thrown here
// never include the URL.
//
// The free plan allows 3 requests per second, so calls are spaced out
// (MIN_GAP_MS) and a rate-limit answer is retried after a short wait.

const BASE = "https://api.etherscan.io/v2/api";
const MIN_GAP_MS = 400; // about 2.5 requests per second, under the 3 per second limit
const RETRY_WAIT_MS = 1100;
const MAX_RETRIES = 2;

export class EtherscanError extends Error {}

export type EtherscanRecord = Record<string, string | string[]>;
export type EtherscanCall = (params: Record<string, string>) => Promise<EtherscanRecord[]>;

// Shared by every client in this function instance, so overlapping requests
// queue behind each other instead of bursting
export interface Pacing {
  next: number; // earliest time (ms) the next request may start
}
const sharedPacing: Pacing = { next: 0 };

export interface EtherscanOptions {
  minGapMs?: number;
  retryWaitMs?: number;
  maxRetries?: number;
  pacing?: Pacing;
  now?: () => number;
  sleep?: (ms: number) => Promise<void>;
}

export function createEtherscan(
  apiKey: string,
  fetchFn: typeof fetch = fetch,
  options: EtherscanOptions = {},
): EtherscanCall {
  const minGap = options.minGapMs ?? MIN_GAP_MS;
  const retryWait = options.retryWaitMs ?? RETRY_WAIT_MS;
  const maxRetries = options.maxRetries ?? MAX_RETRIES;
  const pacing = options.pacing ?? sharedPacing;
  const now = options.now ?? Date.now;
  const sleep = options.sleep ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));

  // Reserves the next free slot, then waits for it
  async function waitForSlot() {
    const start = Math.max(now(), pacing.next);
    pacing.next = start + minGap;
    const wait = start - now();
    if (wait > 0) await sleep(wait);
  }

  async function request(params: Record<string, string>): Promise<EtherscanRecord[]> {
    const url = new URL(BASE);
    url.searchParams.set("chainid", String(CHAIN_ID));
    for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
    url.searchParams.set("apikey", apiKey);

    let res: Response;
    try {
      res = await fetchFn(url);
    } catch {
      throw new EtherscanError("Could not reach Etherscan");
    }
    if (!res.ok) throw new EtherscanError(`Etherscan returned HTTP ${res.status}`);

    const body = await res.json();
    if (body.status === "1" && Array.isArray(body.result)) return body.result;
    // "No records found" is an empty result, not a failure
    if (typeof body.message === "string" && body.message.toLowerCase().includes("no records")) {
      return [];
    }
    throw new EtherscanError(
      typeof body.result === "string" ? body.result : String(body.message ?? "Etherscan error"),
    );
  }

  return async (params) => {
    for (let attempt = 0; ; attempt++) {
      await waitForSlot();
      try {
        return await request(params);
      } catch (err) {
        const rateLimited = err instanceof EtherscanError && /rate limit/i.test(err.message);
        if (!rateLimited || attempt >= maxRetries) throw err;
        await sleep(retryWait);
      }
    }
  };
}
