export const networks = {
  Mainnet: {
    chain: "0x534e5f4d41494e",
    pool: "0x040337b1af3c663e86e333bab5a4b28da8d4652a15a69beee2b677776ffe812a",
    shadow:
      "0x04f33230dc57855c6e7eabe66dfa0fde82c5458fd0e54827cdb7cb4c474888a7",
    rpc: "https://starknet-rpc.publicnode.com",
  },
  Sepolia: {
    chain: "0x534e5f5345504f4c4941",
    pool: "0x0254a6b2997ef52e9f830ce1f543f6b29768295e8d17e2267d672c552cfe0d91",
    shadow:
      "0x010a2285310c107c731d997afc147afb7495daff6397c2d242133d9fe8d9b147",
    rpc: "https://starknet-sepolia-rpc.publicnode.com",
  },
} as const;
export type Network = keyof typeof networks;
export const STRK =
  "0x04718f5a0fc34cc1af16a1cdee98ffb20c31f5cd61d6ab07201858f4287c938d";
export function felt(value: string, address = false) {
  if (typeof value !== "string" || !/^0x[0-9a-f]{1,64}$/i.test(value))
    throw Error("invalid");
  const n = BigInt(value);
  if (
    n >= (address ? 2n ** 251n - 256n : 2n ** 251n + 17n * 2n ** 192n + 1n) ||
    n === 0n
  )
    throw Error("invalid");
  return "0x" + n.toString(16);
}
export function same(a?: string, b?: string) {
  return (
    !!a &&
    !!b &&
    /^0x[0-9a-f]+$/i.test(a) &&
    /^0x[0-9a-f]+$/i.test(b) &&
    BigInt(a) === BigInt(b)
  );
}
export class Rpc {
  constructor(
    readonly network: Network,
    readonly url: string = networks[network].rpc,
  ) {}
  async call<T = unknown>(method: string, params: unknown[] = []): Promise<T> {
    const res = await fetch(this.url, {
      method: "POST",
      cache: "no-store",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "starknet_" + method,
        params,
      }),
      signal: AbortSignal.timeout(12000),
    });
    if (!res.ok) throw Error("network");
    const data = await res.json();
    if (data.error) throw Error(String(data.error.code));
    if (data.result == null) throw Error("network");
    return data.result;
  }
}
export async function getNetworkStatus(rpc: Rpc) {
  const start = performance.now();
  const [block, chain, version] = await Promise.all([
    rpc.call<number>("blockNumber"),
    rpc.call<string>("chainId"),
    rpc.call<string>("specVersion"),
  ]);
  if (!same(chain, networks[rpc.network].chain)) throw Error("mismatch");
  return {
    block,
    chain,
    version,
    latency: Math.round(performance.now() - start),
  };
}
