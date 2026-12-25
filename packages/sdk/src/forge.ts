import { hash } from "starknet";
import { felt, Rpc } from "./network.js";
type Param = { name: string; type: string };
type Entry = {
  name: string;
  type: string;
  items?: Entry[];
  inputs?: Param[];
  outputs?: Param[];
  members?: Param[];
  state_mutability?: string;
};
export function validatePrivacyABI(value: unknown) {
  const artifact = value as {
    abi?: unknown;
    entry_points_by_type?: { EXTERNAL: { selector: string }[] };
  };
  const raw = artifact?.abi ?? value;
  const abi: Entry[] =
    typeof raw === "string" ? JSON.parse(raw) : (raw as Entry[]);
  if (
    !Array.isArray(abi) ||
    abi.some(
      (e) =>
        typeof e?.type !== "string" ||
        typeof e.name !== "string" ||
        (e.type === "interface" && !Array.isArray(e.items)),
    )
  )
    throw Error("abi");
  const functions = abi
    .flatMap((e) => (e.type === "interface" ? e.items! : [e]))
    .filter((e) => e.type === "function");
  if (
    functions.some(
      (e) =>
        typeof e?.name !== "string" ||
        ![e.inputs, e.outputs].every(
          (list) =>
            Array.isArray(list) &&
            list.every((p) => typeof p?.type === "string"),
        ),
    )
  )
    throw Error("abi");
  const invoke = functions.filter((e) => e.name === "privacy_invoke");
  const output = invoke[0]?.outputs?.[0]?.type ?? "";
  const match = output.match(
    /^core::array::Span::<([\w:]+::OpenNoteDeposit)>$/,
  );
  const members = abi.find(
    (e) => e.name === match?.[1] && e.type === "struct",
  )?.members;
  const fields = [
    "note_id:core::felt252",
    "token:core::starknet::contract_address::ContractAddress",
    "amount:core::integer::u128",
  ];
  const layout =
    Array.isArray(members) &&
    members.map((p) => p.name + ":" + p.type).join() === fields.join();
  const external = artifact?.entry_points_by_type?.EXTERNAL;
  const selector = hash.getSelectorFromName("privacy_invoke");
  const entry = external
    ? external.some((e) => BigInt(e.selector) === BigInt(selector))
    : null;
  const valid =
    invoke.length === 1 &&
    invoke[0].state_mutability !== "view" &&
    invoke[0].outputs?.length === 1 &&
    !!match &&
    layout &&
    entry !== false;
  return {
    valid,
    entry,
    selector,
    output,
    layout,
    invoke: invoke.length,
    signatures: functions.map(
      (e) =>
        e.name +
        "(" +
        e.inputs!.map((p) => p.type).join(", ") +
        ") → " +
        e.outputs!.map((p) => p.type).join(", "),
    ),
  };
}
export async function inspectContract(rpc: Rpc, value: string, kind: string) {
  const address = kind === "Contract";
  const id = felt(value, address);
  const contract = await rpc.call(address ? "getClassAt" : "getClass", [
    "latest",
    id,
  ]);
  const classHash = address
    ? await rpc.call<string>("getClassHashAt", ["latest", id])
    : id;
  return { classHash, report: validatePrivacyABI(contract) };
}
