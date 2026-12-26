import { Documentation, Roadmap } from "./documentation";
import { useState } from "react";
import type { Context } from "./studio";
const snippets = {
  TypeScript: `import { discover, connect, walletAccount } from '@stonic/sdk'
import type { STRK20_ACTION } from 'starknet'

export async function submit(actions: STRK20_ACTION[]) {
  const wallet = discover()[0]
  if (!wallet) throw new Error('Install a Starknet wallet')
  const session = await connect(wallet)
  const account = await walletAccount(session, 'Sepolia')
  return account.strk20InvokeTransaction(actions)
}`,
  React: `import { useState } from 'react'
import { discover, connect } from '@stonic/sdk'

export function Connect() {
  const [status, set] = useState('Connect wallet')
  return <button onClick={async () => {
    try {
      const wallet = discover()[0]
      if (!wallet) return set('No wallet found')
      set((await connect(wallet)).address)
    } catch { set('Connection failed') }
  }}>{status}</button>
}`,
  Cairo: `use privacy::objects::OpenNoteDeposit;

#[starknet::interface]
pub trait IHelper<T> {
    fn privacy_invoke(
        ref self: T, note_id: felt252
    ) -> Span<OpenNoteDeposit>;
}

// Implement the interface in your contract.
// Authenticate the pool and measure output balance deltas.
// Approve the pool for the exact output before returning notes.`,
  Sepolia: `import { Rpc, networks, getNetworkStatus, inspectContract } from '@stonic/sdk'

async function testPool() {
  const rpc = new Rpc('Sepolia')
  const status = await getNetworkStatus(rpc)
  const { classHash } = await inspectContract(rpc, networks.Sepolia.pool, 'Contract')
  if (!classHash || !status.block) throw new Error('Check deployment')
  return { status, classHash }
}
testPool().then(console.log).catch(console.error)`,
};
export function Examples({ t, tr }: Pick<Context, "t" | "tr">) {
  const [kind, setKind] = useState<keyof typeof snippets>("TypeScript"),
    [copied, copy] = useState(false);
  return (
    <section className="panel">
      <h2>{t("Code generator")}</h2>
      <label>
        {t("Template")}
        <select
          value={kind}
          onChange={(e) => {
            setKind(e.target.value as keyof typeof snippets);
            copy(false);
          }}
        >
          {Object.keys(snippets).map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
      </label>
      <pre>{snippets[kind]}</pre>
      <button
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(snippets[kind]);
            copy(true);
          } catch {
            copy(false);
          }
        }}
      >
        {t(copied ? "Copied" : "Copy")}
      </button>
      {kind === "Cairo" && (
        <p>
          {tr
            ? "Arayüz taslağı. Sözleşme mantığını ve testleri ekleyin."
            : "Interface skeleton. Add contract logic and tests."}
        </p>
      )}
    </section>
  );
}
const content: Record<string, string[][]> = {
  about: [
    [
      "Build Smarter. Verify Everything.",
      "The advanced privacy and developer toolkit for Starknet. STONIC is free, open-source infrastructure for Mainnet and Sepolia.",
      "Starknet için gelişmiş gizlilik ve geliştirici araçları. STONIC, Mainnet ve Sepolia için ücretsiz, açık kaynaklı altyapıdır.",
    ],
  ],
  "privacy-policy": [
    [
      "Data handling",
      "Public lookups send addresses, hashes and method parameters through the STONIC RPC proxy to the configured provider. Providers may see IP addresses and request metadata. The proxy uses temporary IP counters for rate limiting.",
      "Açık sorgular adresleri, hash değerlerini ve yöntem parametrelerini STONIC RPC aracısı üzerinden sağlayıcıya iletir. Sağlayıcılar IP ve istek bilgilerini görebilir. Aracı geçici IP sayaçları kullanır.",
    ],
    [
      "Wallet privacy",
      "Wallet approvals and sensitive actions stay in the browser and wallet. Shadow resolution sends the partial commitment and nonce directly to PublicNode. STONIC stores language, network and theme preferences locally. Search handoff uses temporary tab storage. No analytics or key collection.",
      "Cüzdan onayları ve hassas işlemler tarayıcı ve cüzdanda kalır. Shadow çözümlemesi kısmi taahhüt ve nonce değerini doğrudan PublicNode’a yollar. Dil, ağ ve tema yerelde saklanır. Arama geçici sekme depolaması kullanır. Analiz takibi ve anahtar toplama yoktur.",
    ],
  ],
  terms: [
    [
      "Use of STONIC",
      "Use the tools for development and research. Check wallet prompts before signing. The software is provided as is under the MIT License. Network fees may apply to Sepolia transactions.",
      "Araçları geliştirme ve araştırma için kullanın. İmzalamadan önce cüzdan istemlerini kontrol edin. Yazılım MIT Lisansı ile olduğu gibi sunulur. Sepolia işlemlerinde ağ ücreti uygulanabilir.",
    ],
  ],
  changelog: [
    [
      "0.1.0 · Public release",
      "Initial SDK, six tools, network status, English and Turkish interface, report exports and Sepolia transaction review.",
      "İlk SDK, altı araç, ağ durumu, İngilizce ve Türkçe arayüz, rapor dışa aktarma ve Sepolia işlem önizlemesi.",
    ],
  ],
  developers: [
    [
      "Local installation",
      "Clone the public repository and build the workspace. The package is private and available locally.",
      "Herkese açık depoyu klonlayıp çalışma alanını derleyin. Paket yerel kullanım içindir.",
    ],
    [
      "API reference",
      "inspectAccount(rpc, address) reads account features. checkWalletCapabilities(wallet) reads advertised versions. analyzeTransaction(rpc, hash) returns public evidence. validatePrivacyABI(abi) checks the return layout. getNetworkStatus(rpc) reads chain status. buildCompatibilityReport(chain, wallet) combines results.",
      "inspectAccount(rpc, address) hesap özelliklerini okur. checkWalletCapabilities(wallet) sürümleri alır. analyzeTransaction(rpc, hash) açık verileri döndürür. validatePrivacyABI(abi) dönüş yapısını kontrol eder. getNetworkStatus(rpc) ağ durumunu okur. buildCompatibilityReport(chain, wallet) sonuçları birleştirir.",
    ],
  ],
};
export function Guides({ page, t, tr }: Context & { page: string }) {
  if (page === "docs" || page === "project-docs")
    return <Documentation page={page} t={t} />;
  if (page === "roadmap") return <Roadmap t={t} tr={tr} />;
  return (
    <>
      <section className="panel">
        {content[page].map(([heading, en, tu], i) => (
          <div key={heading}>
            <h3>{t(heading)}</h3>
            <p>{tr ? tu : en}</p>
            {page === "developers" && i === 0 && (
              <pre>
                {
                  'npm ci\nnpm run build:sdk\n\nimport { Rpc, getNetworkStatus } from "@stonic/sdk"\nconst rpc = new Rpc("Sepolia")\ngetNetworkStatus(rpc).then(console.log).catch(console.error)'
                }
              </pre>
            )}
          </div>
        ))}
        {page === "developers" && (
          <div className="actions">
            <a href="https://strk20.starknet.io/docs/overview">STRK20</a>
            <a href="https://github.com/starknet-io/get-starknet">
              Get Starknet
            </a>
            <a
              href={
                process.env.NEXT_PUBLIC_REPOSITORY_URL ||
                "https://github.com/alphapars/STONIC"
              }
            >
              STONIC GitHub
            </a>
          </div>
        )}
      </section>
      {page === "developers" && <Examples t={t} tr={tr} />}
    </>
  );
}
