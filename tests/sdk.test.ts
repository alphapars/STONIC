import { it, expect, vi } from "vitest";
import {
  Rpc,
  networks,
  visibility,
  inspectAccount,
  validatePrivacyABI,
  felt,
  buildActions,
  STRK,
  analyzeTransaction,
} from "../packages/sdk/src/index";
import { hash } from "starknet";
it("rejects malformed and out-of-range identifiers", () => {
  for (const id of ["0x", "0x0", "123", "0xgg", "0x" + "f".repeat(64)])
    expect(() => felt(id)).toThrow();
  expect(felt("0x001")).toBe("0x1");
});
it("distinguishes transport errors from unsupported account features", async () => {
  const rpc = new Rpc("Mainnet");
  vi.spyOn(rpc, "call").mockRejectedValue(Error("network"));
  const result = await inspectAccount(rpc, "0x1");
  expect(result.snip9).toBe("Not Verified");
  expect(result.deployed).toBe("Network Error");
});
it("checks the exact struct layout and function signature", () => {
  const name = "privacy::objects::OpenNoteDeposit";
  const abi = [
    {
      name,
      type: "struct",
      members: [
        { name: "note_id", type: "core::felt252" },
        {
          name: "token",
          type: "core::starknet::contract_address::ContractAddress",
        },
        { name: "amount", type: "core::integer::u128" },
      ],
    },
    {
      name: "privacy_invoke",
      type: "function",
      inputs: [],
      outputs: [{ type: "core::array::Span::<" + name + ">" }],
    },
  ];
  expect(validatePrivacyABI(abi).valid).toBe(true);
  expect(validatePrivacyABI(abi.slice(1)).valid).toBe(false);
  expect(
    validatePrivacyABI({ abi, entry_points_by_type: { EXTERNAL: [] } }).valid,
  ).toBe(false);
});
it("distinguishes encrypted notes and public settlements", () => {
  expect(visibility(["Deposit"]).Sender).toBe("Public");
  expect(visibility(["Withdrawal"]).Receiver).toBe("Public");
  expect(visibility(["NoteUsed", "EncNoteCreated"]).Amount).toBe(
    "Protocol Protected",
  );
  expect(
    visibility(["NoteUsed", "EncNoteCreated", "OpenNoteDeposited"]).Amount,
  ).toBe("Public");
});
it("ignores spoofed pool events and handles missing traces", async () => {
  const rpc = new Rpc("Sepolia");
  vi.spyOn(rpc, "call").mockImplementation(async (method) => {
    if (method === "traceTransaction") throw Error();
    if (method === "getTransactionByHash") return { type: "INVOKE" };
    return {
      events: [
        {
          keys: [hash.getSelectorFromName("Deposit")],
          from_address: "0x1",
          data: [],
        },
      ],
    };
  });
  const r = await analyzeTransaction(rpc, "0x1");
  expect(r.pool).toBeNull();
  expect(r.trace).toBe(false);
  expect(r.matrix.Amount).toBe("Unknown");
});
it("requires positive base units and a resolved shadow address", () => {
  expect(() =>
    buildActions("deposit", STRK, "0", "", "", "", "", "", ""),
  ).toThrow();
  expect(() =>
    buildActions(
      "shadow_account_invoke",
      STRK,
      "1",
      "0x1",
      "0x2",
      "demo",
      "0",
      "",
      "stake",
    ),
  ).toThrow();
  expect(
    buildActions("withdraw", STRK, "42", "0x123", "", "", "", "", "")[0],
  ).toMatchObject({ amount: "0x2a", recipient: "0x123" });
});
