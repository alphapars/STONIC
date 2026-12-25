import { hash } from "starknet";
import { felt, networks, Rpc, same } from "./network.js";
type Event = { from_address: string; keys: string[]; data: string[] };
type Receipt = {
  block_number?: number;
  execution_status: string;
  finality_status: string;
  actual_fee?: { amount: string; unit: string };
  events?: Event[];
};
type Tx = {
  type: string;
  sender_address?: string;
  proof_facts?: unknown[];
  proof?: unknown;
};
type Invocation = { contract_address: string; calls?: Invocation[] };
type Trace = {
  execute_invocation?: Invocation;
  validate_invocation?: Invocation;
  constructor_invocation?: Invocation;
  function_invocation?: Invocation;
  fee_transfer_invocation?: Invocation;
};
const poolEvents = [
  "Deposit",
  "Withdrawal",
  "OpenNoteDeposited",
  "EncNoteCreated",
  "OpenNoteCreated",
  "NoteUsed",
  "ExternalContractInvoked",
  "ViewingKeySet",
];
const tokenEvents = ["Transfer", "Approval"];
const selectors = new Map(
  [...poolEvents, ...tokenEvents].map((name) => [
    hash.getSelectorFromName(name),
    name,
  ]),
);
export function classifyEvents(events: Event[], pool: string) {
  return events.map((e) => {
    const fromPool = same(e.from_address, pool);
    const name =
      selectors.get(e.keys[0] ? "0x" + BigInt(e.keys[0]).toString(16) : "") ??
      "Unknown";
    const kind = (fromPool ? poolEvents : tokenEvents).includes(name)
      ? name
      : "Unknown";
    return {
      contract: e.from_address,
      kind,
      selector: e.keys[0] ?? "—",
      ...(kind === "ExternalContractInvoked" ? { target: e.keys[1] } : {}),
    };
  });
}
export function visibility(kinds: string[], timestamp?: number) {
  const has = (name: string) => kinds.includes(name);
  const deposit = has("Deposit"),
    withdrawal = has("Withdrawal"),
    open = has("OpenNoteDeposited");
  const encrypted =
    !has("ViewingKeySet") &&
    has("EncNoteCreated") &&
    has("NoteUsed") &&
    !deposit &&
    !withdrawal &&
    !open &&
    !has("ExternalContractInvoked");
  const hidden = encrypted ? "Protocol Protected" : "Unknown";
  const publicAmount = deposit || withdrawal || open;
  return {
    Sender: deposit ? "Public" : withdrawal ? "Protocol Protected" : hidden,
    Receiver: withdrawal
      ? "Public"
      : deposit || open
        ? "Protocol Protected"
        : hidden,
    Token: publicAmount ? "Public" : hidden,
    Amount: publicAmount ? "Public" : hidden,
    Contract: "Public",
    "Transaction timing": timestamp ? "Public" : "Unknown",
    "Public events": kinds.length ? "Public" : "Not Applicable",
  };
}
export async function analyzeTransaction(rpc: Rpc, value: string) {
  const id = felt(value);
  const [tx, receipt, trace] = await Promise.all([
    rpc.call<Tx>("getTransactionByHash", [id]),
    rpc.call<Receipt>("getTransactionReceipt", [id]),
    rpc.call<Trace>("traceTransaction", [id]).catch(() => null),
  ]);
  const block = receipt.block_number;
  const time =
    block === undefined
      ? undefined
      : await rpc
          .call<{ timestamp: number }>("getBlockWithTxHashes", [
            { block_number: block },
          ])
          .then((b) => b.timestamp)
          .catch(() => undefined);
  const pool = networks[rpc.network].pool;
  const events = classifyEvents(receipt.events ?? [], pool);
  const contracts = new Set(events.map((e) => e.contract));
  const calls: Invocation[] = trace
    ? Object.values(trace).filter((v) => v?.contract_address)
    : [];
  for (const call of calls) {
    contracts.add(call.contract_address);
    calls.push(...(call.calls ?? []));
  }
  const poolActions = events
    .filter((e) => same(e.contract, pool))
    .map((e) => e.kind);
  const interaction = [...contracts, tx.sender_address].some((addr) =>
    same(addr, pool),
  );
  const matrix = visibility(poolActions, time);
  if (!interaction)
    Object.assign(matrix, {
      Sender: tx.sender_address ? "Public" : "Unknown",
      Receiver: "Unknown",
      Token: "Unknown",
      Amount: "Unknown",
      "Public events": events.length ? "Public" : "Not Applicable",
    });
  return {
    network: rpc.network,
    hash: id,
    status: receipt.execution_status,
    finality: receipt.finality_status,
    block,
    type: tx.type,
    transactionSender: tx.sender_address,
    timestamp: time ? new Date(time * 1000).toISOString() : undefined,
    fee: receipt.actual_fee
      ? BigInt(receipt.actual_fee.amount).toString() +
        " " +
        receipt.actual_fee.unit
      : "—",
    trace: !!trace,
    proof: tx.proof
      ? "Present"
      : tx.proof_facts?.length
        ? "Proof facts present"
        : "Unknown",
    independentVerification: false,
    pool: interaction ? pool : null,
    actions: poolActions,
    contracts: [...contracts],
    events,
    matrix,
  };
}
