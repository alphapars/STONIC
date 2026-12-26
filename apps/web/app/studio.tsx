"use client";
import { useState, useEffect, useMemo } from "react";
import {
  ArrowUpRight,
  ArrowRight,
  BookOpen,
  Search,
  Wallet,
  Sun,
  Moon,
  Menu,
  X,
  ChevronDown,
  Globe,
  ScanLine,
  ShieldCheck,
  Layers,
  Focus,
  Box,
  CodeXml,
  Activity,
} from "lucide-react";
import {
  Rpc,
  Network,
  Session,
  discover,
  connect,
  getNetworkStatus,
  felt,
  same,
  networks,
} from "@stonic/sdk";
import { Mark } from "./art";
import { labels, translations, descriptions } from "./text";
import { Tools } from "./tools";
import { Guides } from "./guides";
const pages = Object.keys(descriptions);
const icons = [ScanLine, ShieldCheck, Layers, Focus, Box, CodeXml];
const types = ["Wallet", "Transaction", "Contract", "Class hash"];
export type Context = {
  t: (s: string) => string;
  tr: boolean;
  rpc: Rpc;
  session?: Session;
  open: () => void;
  err: (e: unknown) => string;
};
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
export function Studio() {
  const route = usePathname().slice(1);
  const page = Object.hasOwn(labels, route) ? route : "overview";
  const router = useRouter();
  const [tr, language] = useState(false),
    [dark, theme] = useState(true),
    [net, network] = useState<Network>("Mainnet");
  const [menu, setMenu] = useState(false),
    [dialog, show] = useState(false),
    [session, setSession] = useState<Session>();
  const [wallets, list] = useState<ReturnType<typeof discover>>([]),
    [busy, connecting] = useState(false);
  const [status, setStatus] = useState<Awaited<
      ReturnType<typeof getNetworkStatus>
    > | null>(),
    [query, search] = useState(""),
    [type, choose] = useState(""),
    [error, fail] = useState("");
  const rpc = useMemo(() => new Rpc(net, "/api/rpc?network=" + net), [net]);
  const t = (s: string) => (tr ? (translations[s] ?? s) : s);
  const err = (e: unknown) =>
    t(
      (
        {
          invalid: "Invalid input. Check the format and range.",
          abi: "Invalid ABI or artifact.",
          mismatch: "Check the connected wallet and network.",
          "20": "Resource not found on this network.",
          "28": "Resource not found on this network.",
          "29": "Resource not found on this network.",
        } as Record<string, string>
      )[(e as Error)?.message] ?? "Request failed. Check the RPC connection.",
    );
  useEffect(() => {
    theme(localStorage.theme !== "contrast");
    language(localStorage.language === "tr");
    network(localStorage.network === "Sepolia" ? "Sepolia" : "Mainnet");
  }, []);
  useEffect(() => {
    document.documentElement.lang = tr ? "tr" : "en";
    document.documentElement.dataset.theme = dark ? "dark" : "contrast";
  }, [tr, dark]);
  useEffect(() => {
    if (page !== "overview") return;
    let active = true;
    setStatus(undefined);
    const refresh = () =>
      getNetworkStatus(rpc)
        .then((r) => {
          if (active) setStatus(r);
        })
        .catch(() => {
          if (active) setStatus(null);
        });
    refresh();
    const timer = setInterval(refresh, 30000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [rpc, page]);
  useEffect(() => {
    if (!session) return;
    return session.wallet.features["standard:events"].on("change", () =>
      setSession(undefined),
    );
  }, [session]);
  useEffect(() => {
    if (!dialog) return;
    list(discover());
    const timer = setInterval(() => list(discover()), 1500);
    return () => clearInterval(timer);
  }, [dialog]);
  const open = () => {
    fail("");
    show(true);
  };
  const context = { tr, t, rpc, session, open, err };
  const nav = ["overview", ...pages].map((p) => (
    <Link
      key={p}
      href={p === "overview" ? "/" : "/" + p}
      aria-current={p === page ? "page" : undefined}
    >
      {t(labels[p])}
    </Link>
  ));
  useEffect(() => {
    setMenu(false);
    fail("");
  }, [page]);
  const mismatch = session && !same(session.chain, networks[net].chain);
  return (
    <>
      <header>
        <div className="bar wrap">
          <Link className="brand" href="/">
            <Mark />
            STONIC
          </Link>
          <nav className={menu ? "visible" : ""}>{nav}</nav>
          <div className="controls">
            <label className="network">
              <i className={status === null ? "offline" : ""} />
              <select
                aria-label={t("Network")}
                value={net}
                onChange={(e) => {
                  localStorage.network = e.target.value;
                  network(e.target.value as Network);
                }}
              >
                <option>Mainnet</option>
                <option>Sepolia</option>
              </select>
              <ChevronDown />
            </label>
            <button
              className="plain language"
              aria-label="Language"
              onClick={() => {
                language(!tr);
                localStorage.language = tr ? "en" : "tr";
              }}
            >
              <Globe />
              {tr ? "TR" : "EN"}
            </button>
            <button
              className="plain"
              aria-label={tr ? "Kontrast" : "Contrast"}
              onClick={() => {
                theme(!dark);
                localStorage.theme = dark ? "contrast" : "dark";
              }}
            >
              {dark ? <Sun /> : <Moon />}
            </button>
            <button className="primary connect" onClick={open}>
              <Wallet />
              {session
                ? session.address.slice(0, 6) + "…" + session.address.slice(-4)
                : t("Connect Wallet")}
            </button>
            <button
              className="plain mobile"
              aria-label="Menu"
              onClick={() => setMenu(!menu)}
            >
              {menu ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </header>
      {dialog && (
        <dialog
          ref={(d) => {
            if (d && !d.open) d.showModal();
          }}
          onCancel={() => show(false)}
        >
          <div className="row">
            <h2>{t("Connect Wallet")}</h2>
            <button
              className="plain"
              aria-label={t("Close")}
              onClick={() => show(false)}
            >
              <X />
            </button>
          </div>
          {session ? (
            <>
              <p>{session.wallet.name}</p>
              <code>{session.address}</code>
              <button
                onClick={() => {
                  session.wallet.features["standard:disconnect"]
                    ?.disconnect()
                    .catch(() => {});
                  setSession(undefined);
                  show(false);
                }}
              >
                {t("Disconnect")}
              </button>
            </>
          ) : wallets.length ? (
            wallets.map((w) => (
              <button
                disabled={busy}
                key={w.name}
                onClick={async () => {
                  connecting(true);
                  try {
                    setSession(await connect(w));
                    show(false);
                  } catch {
                    fail(
                      "Wallet rejected the request or this feature is unavailable.",
                    );
                  } finally {
                    connecting(false);
                  }
                }}
              >
                {w.name}
                <ArrowRight />
              </button>
            ))
          ) : (
            <p>{t("No compatible wallet found.")} Ready · Braavos · Xverse</p>
          )}
          <p role="alert">{t(error)}</p>
        </dialog>
      )}
      <div
        aria-hidden="true"
        className={page === "overview" ? "backdrop" : "backdrop interior"}
      >
        <div />
        <div />
        <div />
        <div />
      </div>
      <main className="wrap">
        {mismatch && (
          <p className="warning">
            {t("Check the connected wallet and network.")}
          </p>
        )}
        {page === "overview" ? (
          <>
            <section className="hero">
              <div className="copy">
                <h1>
                  {t("Everything Starknet.")}
                  <br />
                  <span>{t("Under One Interface.")}</span>
                </h1>
                <p>
                  {t(
                    "Inspect wallets, understand privacy, validate smart contracts and build confidently on Starknet.",
                  )}
                </p>
                <div className="actions">
                  <Link className="button primary" href="#tools">
                    {t("Explore Tools")}
                    <ArrowRight />
                  </Link>
                  <Link className="button" href="/docs">
                    <BookOpen />
                    {t("Developer Docs")}
                  </Link>
                </div>
              </div>
            </section>
            <form
              className="search"
              onSubmit={(e) => {
                e.preventDefault();
                try {
                  const id = felt(
                    query.trim(),
                    type === "Wallet" || type === "Contract",
                  );
                  if (!type) {
                    fail("Choose a type");
                    return;
                  }
                  const route = ["wallet", "lens", "forge", "forge"][
                    types.indexOf(type)
                  ];
                  sessionStorage.pending = JSON.stringify({ route, id, type });
                  router.push("/" + route);
                } catch {
                  fail("Invalid input. Check the format and range.");
                }
              }}
            >
              <Search />
              <input
                aria-label={t("Search")}
                placeholder={t(
                  "Search address, transaction hash or class hash",
                )}
                value={query}
                onChange={(e) => {
                  search(e.target.value);
                  fail("");
                }}
              />
              <select
                aria-label={t("Choose a type")}
                value={type}
                onChange={(e) => {
                  choose(e.target.value);
                  fail("");
                }}
              >
                <option value="">{t("Choose a type")}</option>
                {types.map((v) => (
                  <option key={v} value={v}>
                    {t(v)}
                  </option>
                ))}
              </select>
              <button className="primary">
                {t("Search")}
                <ArrowRight />
              </button>
            </form>
            {error && <p role="alert">{t(error)}</p>}
            <section className="stats">
              {[
                [
                  t("Network Status"),
                  status ? (
                    <>
                      <i />
                      {t("Online")}
                    </>
                  ) : status === null ? (
                    t("Network Error")
                  ) : (
                    "…"
                  ),
                ],
                [
                  t("Latest Block"),
                  status?.block.toLocaleString(tr ? "tr" : "en"),
                ],
                [t("Chain ID"), status?.chain],
                [t("RPC Latency"), status && status.latency + " ms"],
                [t("RPC Version"), status?.version],
              ].map(([label, value], i) => (
                <div key={i}>
                  <small>{label}</small>
                  <strong>{value ?? "—"}</strong>
                </div>
              ))}
            </section>
            <section id="tools">
              <div className="row">
                <h2>{t("Tools")}</h2>
                <span className="sub">
                  <Activity /> Starknet · {net}
                </span>
              </div>
              <div className="cards">
                {pages.map((p, i) => {
                  const Icon = icons[i];
                  return (
                    <Link href={"/" + p} key={p}>
                      <div className="row">
                        <span className="icon">
                          <Icon />
                        </span>
                        <ArrowUpRight />
                      </div>
                      <h3>{t(labels[p])}</h3>
                      <p>{t(descriptions[p])}</p>
                    </Link>
                  );
                })}
              </div>
            </section>
          </>
        ) : (
          <section
            className={page === "roadmap" ? "workspace roadmap" : "workspace"}
          >
            <h1 id="top" className={page === "roadmap" ? "sr-only" : undefined}>
              {t(labels[page])}
            </h1>
            {descriptions[page] && <p>{t(descriptions[page])}</p>}
            {pages.slice(0, 5).includes(page) ? (
              <Tools
                key={page + net + session?.address}
                page={page}
                {...context}
              />
            ) : (
              <Guides page={page} {...context} />
            )}
          </section>
        )}
      </main>
      <footer className="wrap">
        <a href="https://github.com/alphapars/STONIC">GitHub ↗</a>
        <Link className="brand" href="/">
          <Mark />
          STONIC
        </Link>
        {Object.keys(labels)
          .slice(7)
          .map((p) => (
            <Link key={p} href={"/" + p}>
              {t(labels[p])}
            </Link>
          ))}
      </footer>
    </>
  );
}
