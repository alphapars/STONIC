import { hash, constants } from "starknet";
import { Rpc, STRK, felt } from "./network.js";
export type Status =
  | "Supported"
  | "Unsupported"
  | "Not Verified"
  | "Wallet Connection Required"
  | "Network Error";
export async function inspectAccount(rpc: Rpc, input: string) {
  const address = felt(input, true);
  const read = (contract_address: string, fn: string, calldata: string[]) =>
    rpc.call<string[]>("call", [
      {
        contract_address,
        entry_point_selector: hash.getSelectorFromName(fn),
        calldata,
      },
      "latest",
    ]);
  const [deployment, info, balance, outside, v1] = await Promise.allSettled([
    rpc.call<string>("getClassHashAt", ["latest", address]),
    rpc.call<{
      contract_class_version?: string;
      entry_points_by_type: { EXTERNAL: { selector: string }[] };
    }>("getClassAt", ["latest", address]),
    read(STRK, "balanceOf", [address]),
    read(address, "supports_interface", [constants.SNIP9_V2_INTERFACE_ID]),
    read(address, "supports_interface", [constants.SNIP9_V1_INTERFACE_ID]),
  ]);
  const deployed =
    deployment.status === "fulfilled"
      ? "Deployed"
      : deployment.reason?.message === "20"
        ? "Undeployed"
        : "Network Error";
  const external =
    info.status === "fulfilled" ? info.value.entry_points_by_type.EXTERNAL : [];
  const has = (name: string) =>
    external.some(
      (e) => BigInt(e.selector) === BigInt(hash.getSelectorFromName(name)),
    );
  const account =
    info.status === "fulfilled" && has("__validate__") && has("__execute__");
  let strk = "Network Error";
  if (balance.status === "fulfilled" && balance.value.length === 2) {
    const n = BigInt(balance.value[0]) + (BigInt(balance.value[1]) << 128n);
    strk =
      n / 10n ** 18n +
      "." +
      (n % 10n ** 18n).toString().padStart(18, "0") +
      " STRK";
  }
  const snip: Status =
    outside.status === "fulfilled" && outside.value.length === 1
      ? BigInt(outside.value[0]) === 1n
        ? "Supported"
        : BigInt(outside.value[0]) === 0n
          ? "Unsupported"
          : "Not Verified"
      : "Not Verified";
  const snipV1 =
    v1.status === "fulfilled" && v1.value.length === 1
      ? BigInt(v1.value[0]) === 1n
        ? "Supported"
        : BigInt(v1.value[0]) === 0n
          ? "Unsupported"
          : "Not Verified"
      : "Not Verified";
  return {
    address,
    deployed,
    classHash: deployment.status === "fulfilled" ? deployment.value : "—",
    contract:
      info.status === "fulfilled"
        ? (info.value.contract_class_version ?? "Cairo 0")
        : "—",
    account: account ? "Supported" : "Not Verified",
    strk,
    snip9: snip,
    snipV1,
    paymaster: "Not Verified",
  };
}
export function buildCompatibilityReport(
  chain: Awaited<ReturnType<typeof inspectAccount>>,
  wallet?: Record<string, unknown>,
) {
  return {
    chain,
    wallet: wallet ?? {
      api: "Wallet Connection Required",
      privacy: "Wallet Connection Required",
    },
  };
}
