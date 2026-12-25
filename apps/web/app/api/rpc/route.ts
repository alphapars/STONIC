import { Rpc, networks, felt, Network } from "@stonic/sdk";
import { NextRequest } from "next/server";
const limits = new Map<string, number>();
let windowStart = Date.now();
const urls = {
  Mainnet: process.env.STARKNET_MAINNET_RPC_URL,
  Sepolia: process.env.STARKNET_SEPOLIA_RPC_URL,
};
export async function POST(req: NextRequest) {
  const network = req.nextUrl.searchParams.get("network") as Network;
  if (
    !Object.hasOwn(networks, network) ||
    !req.headers.get("content-type")?.startsWith("application/json")
  )
    return new Response(null, { status: 400 });
  if (Date.now() - windowStart > 60000) {
    limits.clear();
    windowStart = Date.now();
  }
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] ?? "local";
  const count = limits.get(ip) ?? 0;
  if (count >= 120 || limits.size > 10000)
    return new Response(null, { status: 429 });
  limits.set(ip, count + 1);
  const rpc = new Rpc(network, urls[network]);
  let method: string, params: unknown[];
  try {
    const body = await req.text();
    if (body.length > 2048) throw Error();
    const request = JSON.parse(body);
    method = request.method?.replace(/^starknet_/, "");
    const p = request.params;
    if (!Array.isArray(p) || request.method !== "starknet_" + method)
      throw Error();
    if (["blockNumber", "chainId", "specVersion"].includes(method)) params = [];
    else if (
      [
        "getTransactionByHash",
        "getTransactionReceipt",
        "traceTransaction",
      ].includes(method)
    )
      params = [felt(p[0])];
    else if (["getClassAt", "getClassHashAt", "getClass"].includes(method))
      params = ["latest", felt(p[1], method !== "getClass")];
    else if (
      method === "getBlockWithTxHashes" &&
      Number.isSafeInteger(p[0]?.block_number) &&
      p[0].block_number >= 0
    )
      params = [{ block_number: p[0].block_number }];
    else if (
      method === "call" &&
      Array.isArray(p[0]?.calldata) &&
      p[0].calldata.length === 1
    ) {
      const c = p[0];
      params = [
        {
          contract_address: felt(c.contract_address, true),
          entry_point_selector: felt(c.entry_point_selector),
          calldata: c.calldata.map((x: string) => felt(x)),
        },
        "latest",
      ];
    } else throw Error();
  } catch {
    return new Response(null, { status: 400 });
  }
  try {
    return Response.json({ result: await rpc.call(method, params) });
  } catch (e) {
    const code = Number((e as Error).message);
    return Response.json({
      error: { code: Number.isInteger(code) ? code : -32000 },
    });
  }
}
