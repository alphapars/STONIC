import { useState } from "react";
import {
  STRK,
  Operation,
  buildActions,
  resolveShadow,
  walletAccount,
  felt,
  networks,
  same,
} from "@stonic/sdk";
import type { Context } from "./studio";
import { Fields } from "./tools";
const operations: Record<Operation, string> = {
  deposit: "Shield / Deposit",
  transfer: "Private Transfer",
  withdraw: "Unshield / Withdraw",
  invoke: "Private Contract Invocation",
  shadow_account_invoke: "Shadow Account Invocation",
};
export function Lab({
  page,
  t,
  tr,
  session,
  rpc,
  open,
  err,
}: Context & { page: string }) {
  const shadow = page === "shadow";
  const [kind, select] = useState<Operation>(
    shadow ? "shadow_account_invoke" : "deposit",
  );
  const [live, setLive] = useState(false),
    [token, setToken] = useState(STRK),
    [amount, setAmount] = useState("1"),
    [target, setTarget] = useState(""),
    [data, setData] = useState(""),
    [entry, setEntry] = useState(""),
    [name, setName] = useState("STONIC"),
    [nonce, setNonce] = useState("0");
  const [resolution, setResolution] =
      useState<Awaited<ReturnType<typeof resolveShadow>>>(),
    [review, setReview] = useState<ReturnType<typeof buildActions>>(),
    [busy, setBusy] = useState(false),
    [error, fail] = useState(""),
    [tx, setTx] = useState("");
  const isShadow = kind === "shadow_account_invoke",
    invoke = kind === "invoke" || isShadow;
  const canLive =
    rpc.network === "Sepolia" &&
    session &&
    same(session.chain, networks.Sepolia.chain);
  const reset = () => {
    setReview(undefined);
    fail("");
    setTx("");
  };
  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    fail("");
    try {
      await fn();
    } catch (e) {
      fail(
        ["invalid", "mismatch"].includes((e as Error).message)
          ? err(e)
          : t("Wallet rejected the request or this feature is unavailable."),
      );
    } finally {
      setBusy(false);
    }
  };
  const visibility =
    kind === "deposit"
      ? "Depositor, token, amount"
      : kind === "withdraw"
        ? "Recipient, token, amount"
        : kind === "transfer"
          ? "Pool, timing, events"
          : "Contract, token, amount, calls";
  return (
    <section className="panel">
      <fieldset
        disabled={busy}
        style={{ border: 0, minWidth: 0, padding: 0, margin: 0 }}
      >
        <div className="actions">
          <button
            className={!live ? "primary" : ""}
            onClick={() => {
              reset();
              setLive(false);
            }}
          >
            {t("Simulation Mode")}
          </button>
          <button
            disabled={!canLive || busy}
            className={live ? "primary" : ""}
            onClick={() => {
              reset();
              setLive(true);
            }}
          >
            {t("Sepolia Live Mode")}
          </button>
        </div>
        <p>
          {live
            ? t("Wallet approval is required.")
            : t("Educational demo. No protocol simulation or transaction.")}
        </p>
        {!canLive && (
          <p>
            {tr
              ? "Canlı işlem için Sepolia ağını seçin ve aynı ağda STRK20 destekli bir cüzdan bağlayın."
              : "For live testing, select Sepolia and connect a STRK20 wallet on the same network."}
          </p>
        )}
        {!session ? (
          <button onClick={open}>{t("Connect Wallet")}</button>
        ) : (
          <p>
            {session.wallet.name} · {session.versions}
          </p>
        )}
        {!shadow && (
          <label>
            {t("Operation")}
            <select
              value={kind}
              onChange={(e) => {
                reset();
                select(e.target.value as Operation);
              }}
            >
              {Object.entries(operations).map(([k, v]) => (
                <option key={k} value={k}>
                  {t(v)}
                </option>
              ))}
            </select>
          </label>
        )}
        {isShadow && (
          <>
            <label>
              {t("DApp namespace")}
              <input
                value={name}
                maxLength={31}
                onChange={(e) => {
                  reset();
                  setResolution(undefined);
                  setName(e.target.value);
                }}
              />
            </label>
            <label>
              {t("Nonce")}
              <input
                inputMode="numeric"
                value={nonce}
                onChange={(e) => {
                  reset();
                  setResolution(undefined);
                  setNonce(e.target.value);
                }}
              />
            </label>
            <button
              disabled={!session || busy}
              onClick={() =>
                run(async () => {
                  reset();
                  setResolution(
                    await resolveShadow(session!, rpc.network, name, nonce),
                  );
                })
              }
            >
              {t("Request commitment & resolve")}
            </button>
            {resolution && (
              <Fields
                t={t}
                items={{
                  Commitment: resolution.commitment,
                  "Shadow address": resolution.address,
                  Status: resolution.deployed ? "Deployed" : "Undeployed",
                }}
              />
            )}
            <p>
              {tr
                ? "Shadow hesabının bakiyesi ve çağrıları açıktır. Çözümleme için kısmi taahhüt doğrudan RPC sağlayıcısına gider."
                : "Shadow balances and calls are public. Resolution sends a partial commitment directly to the RPC provider."}
            </p>
            {shadow && (
              <pre>
                {'await account.strk20ShadowAccountCommitment("STONIC", "0x0")'}
              </pre>
            )}
          </>
        )}
        <label>
          {t("Token address")}
          <input
            list="tokens"
            value={token}
            onChange={(e) => {
              reset();
              setToken(e.target.value);
            }}
          />
        </label>
        <datalist id="tokens">
          <option value={STRK}>STRK</option>
        </datalist>
        <label>
          {t("Amount in base units")}
          {token === STRK && <small>1 STRK = 10¹⁸ FRI</small>}
          <input
            inputMode="numeric"
            value={amount}
            onChange={(e) => {
              reset();
              setAmount(e.target.value);
            }}
          />
        </label>
        {kind !== "deposit" && (
          <label>
            {t(invoke ? "Contract address" : "Recipient")}
            <input
              value={target}
              placeholder="0x…"
              onChange={(e) => {
                reset();
                setTarget(e.target.value);
              }}
            />
          </label>
        )}
        {isShadow && (
          <label>
            {t("Entrypoint")}
            <input
              value={entry}
              onChange={(e) => {
                reset();
                setEntry(e.target.value);
              }}
            />
          </label>
        )}
        {invoke && (
          <label>
            {t("Calldata")}
            <input
              placeholder={isShadow ? "0x1 0x2" : "${openNoteIds[0]} 0x1"}
              value={data}
              onChange={(e) => {
                reset();
                setData(e.target.value);
              }}
            />
          </label>
        )}
        <Fields
          t={t}
          items={{
            Network: rpc.network,
            Token: token,
            Amount: amount,
            "Estimated fee": "Unknown",
            "Required wallet features":
              "wallet_strk20InvokeTransaction" +
              (isShadow ? " + wallet_strk20ShadowAccountCommitment" : ""),
            "Public information": visibility,
            "Expected privacy": isShadow
              ? "Main wallet link"
              : kind === "deposit"
                ? "Note ownership"
                : kind === "withdraw"
                  ? "Private source"
                  : kind === "transfer"
                    ? "Sender, receiver, token, amount"
                    : "Note ownership",
          }}
        />
        <p>
          {tr
            ? "Gizlilik varsayımları protokol davranışına bağlıdır. Zamanlama ve tutar kalıpları ilişkilendirme riski taşır."
            : "Privacy depends on protocol behavior. Timing and amount patterns may reveal correlations."}
        </p>
        <button
          disabled={busy}
          onClick={() =>
            run(async () => {
              reset();
              if (live && !canLive) throw Error("mismatch");
              setReview(
                buildActions(
                  kind,
                  felt(token, true),
                  amount,
                  target,
                  session?.address ?? "0x1",
                  name,
                  nonce,
                  data,
                  entry,
                  resolution?.address ?? (!live ? "0x2" : undefined),
                ),
              );
            })
          }
        >
          {t("Review actions")}
        </button>
        {review && (
          <>
            <p>
              {live
                ? t("Confirm this exact action sequence in your wallet.")
                : t("Demo addresses may be placeholders.")}
            </p>
            <pre>{JSON.stringify(review, null, 2)}</pre>
            {live && (
              <button
                disabled={busy || !canLive}
                className="primary"
                onClick={() =>
                  run(async () => {
                    if (!canLive) throw Error("mismatch");
                    const account = await walletAccount(session!, rpc.network);
                    const response =
                      await account.strk20InvokeTransaction(review);
                    setTx(response.transaction_hash);
                    setReview(undefined);
                  })
                }
              >
                {t("Confirm & sign on Sepolia")}
              </button>
            )}
          </>
        )}
        {tx && (
          <>
            <pre>{tx}</pre>
            <p>
              {tr
                ? "Cüzdan işlem hash’i döndürdü. Zincir sonucunu Voyager üzerinden kontrol edin."
                : "The wallet returned a hash. Check the final receipt on Voyager."}
            </p>
            <a
              href={"https://sepolia.voyager.online/tx/" + tx}
              target="_blank"
              rel="noreferrer"
            >
              Voyager ↗
            </a>
          </>
        )}
        {error && <p role="alert">{error}</p>}
      </fieldset>
    </section>
  );
}
