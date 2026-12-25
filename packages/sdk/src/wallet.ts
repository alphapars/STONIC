import { getWallets } from "@wallet-standard/app";
import {
  isStarknetWallet,
  WalletWithStarknetFeatures,
} from "@starknet-io/get-starknet-wallet-standard/features";
import { StarknetInjectedWallet } from "@starknet-io/get-starknet-wallet-standard";
import { walletV6, WalletAccountV6, hash, STRK20_ACTION } from "starknet";
import { felt, Network, networks, Rpc, same } from "./network.js";
export type Wallet = WalletWithStarknetFeatures;
const injected = new WeakMap<object, Wallet>();
export function discover() {
  const wallets = getWallets().get().filter(isStarknetWallet);
  for (const key of Object.keys(window).filter((k) =>
    k.startsWith("starknet"),
  )) {
    const entry = Reflect.get(window, key);
    if (
      !entry?.request ||
      !entry?.on ||
      !entry.name ||
      wallets.some((w) => w.name === entry.name)
    )
      continue;
    try {
      const wallet = injected.get(entry) ?? new StarknetInjectedWallet(entry);
      injected.set(entry, wallet);
      wallets.push(wallet);
    } catch {
      continue;
    }
  }
  return wallets;
}
export async function checkWalletCapabilities(wallet: Wallet) {
  const [api, chain] = await Promise.all([
    walletV6.supportedWalletApi(wallet).catch(() => []),
    walletV6.requestChainId(wallet),
  ]);
  return {
    chain,
    versions: api.join(", ") || "Not Verified",
    features: Object.keys(wallet.features),
    privacy: "Not Verified" as const,
  };
}
export async function connect(wallet: Wallet) {
  const { accounts } = await walletV6.standardConnect(wallet);
  const address = felt(accounts[0]?.address, true);
  const capabilities = await checkWalletCapabilities(wallet);
  return { wallet, address, ...capabilities };
}
export type Session = Awaited<ReturnType<typeof connect>>;
export async function walletAccount(session: Session, network: Network) {
  if (
    !same(
      await walletV6.requestChainId(session.wallet),
      networks[network].chain,
    ) ||
    !same(
      (await walletV6.requestAccounts(session.wallet, true))[0],
      session.address,
    )
  )
    throw Error("mismatch");
  return new WalletAccountV6({
    walletProvider: session.wallet,
    address: session.address,
    provider: { nodeUrl: networks[network].rpc },
  });
}
export async function resolveShadow(
  session: Session,
  network: Network,
  name: string,
  nonce: string,
) {
  if (!/^[\x21-\x7e]{1,31}$/.test(name) || !/^\d{1,18}$/.test(nonce))
    throw Error("invalid");
  const account = await walletAccount(session, network);
  const n = BigInt(nonce);
  const commitment = await account.strk20ShadowAccountCommitment(
    name,
    "0x" + n.toString(16),
  );
  const partial = await account.strk20ShadowAccountCommitment(name);
  const rpc = new Rpc(network);
  const result = await rpc.call<string[]>("call", [
    {
      contract_address: networks[network].shadow,
      entry_point_selector: hash.getSelectorFromName("get_shadow_accounts"),
      calldata: [
        partial,
        "0x" + n.toString(16),
        "0x" + (n + 1n).toString(16),
        "0x0",
      ],
    },
    "latest",
  ]);
  if (
    result.length !== 4 ||
    BigInt(result[0]) !== 1n ||
    BigInt(result[1]) !== n ||
    ![0n, 1n].includes(BigInt(result[3]))
  )
    throw Error("network");
  return {
    commitment,
    address: felt(result[2], true),
    deployed: BigInt(result[3]) === 1n,
  };
}
export type Operation =
  "deposit" | "transfer" | "withdraw" | "invoke" | "shadow_account_invoke";
export function buildActions(
  kind: Operation,
  token: string,
  quantity: string,
  target: string,
  owner: string,
  namespace: string,
  nonce: string,
  calldata: string,
  entrypoint: string,
  shadowAddress?: string,
): STRK20_ACTION[] {
  if (
    !/^\d{1,39}$/.test(quantity) ||
    BigInt(quantity) <= 0n ||
    BigInt(quantity) >= 2n ** 128n
  )
    throw Error("invalid");
  const amount = "0x" + BigInt(quantity).toString(16);
  token = felt(token, true);
  if (kind === "deposit") return [{ type: kind, token, amount }];
  const recipient = felt(target, true);
  if (kind === "transfer" || kind === "withdraw")
    return [{ type: kind, token, amount, recipient }];
  const data = calldata.trim() ? calldata.trim().split(/\s+/) : [];
  if (data.length > 128) throw Error("invalid");
  for (const value of data) {
    if (value !== "0x0" && value !== "${openNoteIds[0]}") felt(value);
  }
  const open: STRK20_ACTION = {
    type: "transfer",
    token,
    amount: "OPEN",
    recipient: felt(owner, true),
  };
  if (kind === "invoke") {
    if (!data.includes("${openNoteIds[0]}")) throw Error("invalid");
    return [
      { type: "withdraw", token, amount, recipient },
      open,
      { type: "invoke", contract: recipient, calldata: data },
    ];
  }
  if (
    !shadowAddress ||
    !/^[a-zA-Z_][a-zA-Z0-9_]{0,127}$/.test(entrypoint) ||
    data.includes("${openNoteIds[0]}")
  )
    throw Error("invalid");
  return [
    { type: "withdraw", token, amount, recipient: felt(shadowAddress, true) },
    open,
    {
      type: "shadow_account_invoke",
      dapp_name: namespace,
      nonce: "0x" + BigInt(nonce).toString(16),
      calls: [{ contractAddress: recipient, entrypoint, calldata: data }],
      collect_policy: { type: "exact", amount },
    },
  ];
}
