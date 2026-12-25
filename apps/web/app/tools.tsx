import { useState, useEffect } from "react";
import {
  analyzeTransaction,
  inspectAccount,
  inspectContract,
  validatePrivacyABI,
  networks,
  same,
  STRK,
  walletAccount,
} from "@stonic/sdk";
import type { Context } from "./studio";
import { Lab } from "./lab";
import { Examples } from "./guides";
type Report = Awaited<ReturnType<typeof analyzeTransaction>>;
type Account = Awaited<ReturnType<typeof inspectAccount>>;
type Forge = ReturnType<typeof validatePrivacyABI>;
export function Fields({
  items,
  t,
}: {
  items: Record<string, unknown>;
  t: Context["t"];
}) {
  return (
    <dl>
      {Object.entries(items).map(([k, v]) => (
        <div key={k}>
          <dt>{t(k)}</dt>
          <dd>{t(String(v ?? "—"))}</dd>
        </div>
      ))}
    </dl>
  );
}
function download(value: Report) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(value, null, 2)], { type: "application/json" }),
  );
  a.download = "stonic-lens.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
async function pdf(value: Report) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF();
  doc.setFont("courier");
  doc.setFontSize(10);
  let y = 16;
  for (const line of doc.splitTextToSize(
    "STONIC Lens\n" + JSON.stringify(value, null, 2),
    180,
  )) {
    if (y > 280) {
      doc.addPage();
      y = 16;
    }
    doc.text(line, 14, y);
    y += 5;
  }
  doc.save("stonic-lens.pdf");
}
function Lens({ report: r, t, tr }: Context & { report: Report }) {
  const [step, select] = useState(0);
  const flow = [
    ["Public Transaction", r.hash],
    ["Privacy Pool", r.pool ?? t("Not Verified")],
    ["Protocol Action", r.actions.join(", ") || t("Unknown")],
    ["Public Receipt", r.finality],
  ];
  return (
    <section className="panel">
      <div className="row">
        <h2>STONIC Lens</h2>
        <div className="actions">
          <button onClick={() => download(r)}>JSON ↓</button>
          <button onClick={() => pdf(r)}>PDF ↓</button>
        </div>
      </div>
      <Fields
        t={t}
        items={{
          Network: r.network,
          Status: r.status,
          Finality: r.finality,
          Block: r.block,
          Type: r.type,
          "Transaction sender": r.transactionSender,
          Timestamp: r.timestamp,
          "Actual fee": r.fee,
          Trace: r.trace ? "Supported" : "Not Verified",
          Protocol: r.pool ? "STRK20" : "Unknown",
          "Proof evidence": r.proof,
          "Independent verification": "Not performed",
        }}
      />
      <h3>{t("Transaction flow")}</h3>
      <div className="actions">
        {flow.map(([name], i) => (
          <button
            key={name}
            className={step === i ? "primary" : ""}
            onClick={() => select(i)}
          >
            {t(name)}
          </button>
        ))}
      </div>
      <pre>{flow[step][1]}</pre>
      <h3>{t("Visibility matrix")}</h3>
      <Fields t={t} items={r.matrix} />
      <p>
        {tr
          ? "Görünürlük, havuz olaylarına göre değerlendirilir. Zamanlama ve tutar örüntüleri gizliliği azaltabilir. Zincir kabulü bağımsız kanıt doğrulaması değildir."
          : "Visibility follows observed pool events. Timing and amount patterns can reduce privacy. Chain acceptance and independent proof verification are separate checks."}
      </p>
      <details>
        <summary>
          {t("Contract interactions")} ({r.contracts.length})
        </summary>
        <pre>{r.contracts.join("\n")}</pre>
      </details>
      <details>
        <summary>
          {t("Public events")} ({r.events.length})
        </summary>
        {r.events.map((event, i) => (
          <Fields t={t} key={i} items={event} />
        ))}
      </details>
    </section>
  );
}
function WalletInfo({ session, t, rpc, open, err }: Context) {
  const [privacy, setPrivacy] = useState("Not Verified");
  const [error, fail] = useState("");
  return (
    <section className="panel">
      <h2>{t("Browser wallet")}</h2>
      {session ? (
        <>
          <Fields
            t={t}
            items={{
              Provider: session.wallet.name,
              "Wallet address": session.address,
              Network: same(session.chain, networks[rpc.network].chain)
                ? rpc.network
                : session.chain,
              "Wallet API": session.versions,
              Features: session.features.join(", "),
              "STRK20 balances": privacy,
            }}
          />
          <button
            onClick={async () => {
              try {
                fail("");
                await (
                  await walletAccount(session, rpc.network)
                ).strk20Balances([STRK]);
                setPrivacy("Supported");
              } catch (e) {
                setPrivacy("Not Verified");
                fail(
                  (e as Error).message === "mismatch"
                    ? err(e)
                    : t(
                        "Wallet rejected the request or this feature is unavailable.",
                      ),
                );
              }
            }}
          >
            {t("Check privacy API")}
          </button>
          <p role="alert">{error}</p>
        </>
      ) : (
        <>
          <p>{t("Wallet Connection Required")}</p>
          <button onClick={open}>{t("Connect Wallet")}</button>
        </>
      )}
    </section>
  );
}
export function Tools(props: Context & { page: string }) {
  const { page, t, session, rpc, err, tr } = props;
  const wallet = page === "wallet",
    forge = page === "forge";
  const [kind, setKind] = useState("Contract"),
    [value, setValue] = useState(""),
    [busy, setBusy] = useState(false),
    [error, fail] = useState("");
  const [report, setReport] = useState<Report | Account | Forge>(),
    [classHash, setClass] = useState("");
  const local = kind === "ABI JSON" || kind === "Sierra";
  useEffect(() => {
    if (!sessionStorage.pending) return;
    const pending = JSON.parse(sessionStorage.pending);
    if (pending.route === page) {
      setValue(pending.id);
      setKind(pending.type);
      sessionStorage.removeItem("pending");
    }
  }, [page]);
  if (page === "privacy" || page === "shadow") return <Lab {...props} />;
  const label = wallet
    ? "Wallet address"
    : forge
      ? kind === "Contract"
        ? "Contract address"
        : kind
      : "Transaction hash";
  return (
    <>
      <form
        className="panel"
        onSubmit={async (e) => {
          e.preventDefault();
          fail("");
          setReport(undefined);
          setClass("");
          setBusy(true);
          try {
            if (wallet) setReport(await inspectAccount(rpc, value.trim()));
            else if (!forge)
              setReport(await analyzeTransaction(rpc, value.trim()));
            else if (local) setReport(validatePrivacyABI(JSON.parse(value)));
            else {
              const result = await inspectContract(rpc, value.trim(), kind);
              setClass(result.classHash);
              setReport(result.report);
            }
          } catch (e) {
            fail(local ? t("Invalid ABI or artifact.") : err(e));
          } finally {
            setBusy(false);
          }
        }}
      >
        {forge && (
          <label>
            {t("Input type")}
            <select
              value={kind}
              onChange={(e) => {
                setKind(e.target.value);
                setValue("");
                setReport(undefined);
                fail("");
              }}
            >
              {["Contract", "Class hash", "ABI JSON", "Sierra"].map((k) => (
                <option key={k} value={k}>
                  {t(k)}
                </option>
              ))}
            </select>
          </label>
        )}
        <label>
          {t(label)}
          {forge && local ? (
            <textarea
              required
              maxLength={3000000}
              value={value}
              onChange={(e) => setValue(e.target.value)}
            />
          ) : (
            <input
              required
              placeholder="0x…"
              value={value}
              onChange={(e) => setValue(e.target.value)}
            />
          )}
        </label>
        <div className="actions">
          <button disabled={busy} className="primary">
            {t(
              busy
                ? "Loading…"
                : wallet
                  ? "Inspect"
                  : forge
                    ? "Validate"
                    : "Analyze",
            )}
          </button>
          {page === "lens" && rpc.network === "Sepolia" && (
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setReport(undefined);
                fail("");
                setValue(
                  "0x408dc51bffe29354230d325a681d0caf1896968bf2a67acbb76111d7cc7bf1e",
                );
              }}
            >
              {tr ? "STRK20 örneğini yükle" : "Load STRK20 example"}
            </button>
          )}
          {wallet && session && (
            <button type="button" onClick={() => setValue(session.address)}>
              {t("Use connected wallet")}
            </button>
          )}
        </div>
        {error && <p role="alert">{error}</p>}
      </form>
      {report && "deployed" in report && (
        <section className="panel">
          <h2>{t("On-chain account")}</h2>
          <Fields
            t={t}
            items={{
              Network: rpc.network,
              "Wallet address": report.address,
              Status: report.deployed,
              "Class hash": report.classHash,
              Contract: report.contract,
              "Account entrypoints": report.account,
              STRK: report.strk,
              "SNIP-9 v2": report.snip9,
              "SNIP-9 v1": report.snipV1,
              Paymaster: report.paymaster,
            }}
          />
        </section>
      )}
      {wallet && <WalletInfo {...props} />}
      {report && "matrix" in report && <Lens {...props} report={report} />}
      {report && "signatures" in report && (
        <section className="panel">
          <h2>{t("Interface checks")}</h2>
          <Fields
            t={t}
            items={{
              Network: classHash ? rpc.network : "Not Applicable",
              "Class hash": classHash,
              Status: report.valid ? "Supported" : "Not Verified",
              privacy_invoke: report.invoke,
              Selector: report.selector,
              Entrypoint:
                report.entry === null
                  ? "Not Verified"
                  : report.entry
                    ? "Supported"
                    : "Unsupported",
              Output: report.output || "—",
              OpenNoteDeposit: report.layout ? "Supported" : "Not Verified",
            }}
          />
          {!report.valid && (
            <p role="alert">
              {tr
                ? "Beklenen giriş noktası ve Span<OpenNoteDeposit> dönüş yapısını kontrol edin."
                : "Check the privacy_invoke entrypoint and Span<OpenNoteDeposit> return layout."}
            </p>
          )}
          <p>
            {tr
              ? "Kaynak kodu ve testlerle havuza verilen onayı, bakiye farkını ve işlem başına invoke sınırını kontrol edin. Bu bir güvenlik denetimi değildir."
              : "Review source and tests for pool approval, balance deltas and per-transaction invocation limits. This is an interface check, not a security audit."}
          </p>
          <details open>
            <summary>{t("Function signatures")}</summary>
            <pre>{report.signatures.join("\n")}</pre>
          </details>
        </section>
      )}
      {forge && <Examples tr={tr} t={t} />}
    </>
  );
}
