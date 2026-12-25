# STONIC

Build Smarter. Verify Everything.

A free, MIT-licensed Starknet toolkit for Mainnet and Sepolia. English is the default language. Turkish and a high-contrast mode are available in the header.

[Live application](https://stonic-gamma.vercel.app) · [Source](https://github.com/alphapars/STONIC)

## Start locally

Use Node.js 24 and npm 11. From the project root run

```sh
npm ci
npm run build:sdk
npm run dev
```

Open http://localhost:3000. The local SDK is a private npm workspace. No registry installation is required. Use `npm run build` and `npm start` for the production build.

## Architecture

- `apps/web/app` contains Next.js routes, React components, the animated network illustration and the browser report exporter.
- `apps/web/app/api/rpc` validates public read requests and forwards them to the selected network. The proxy applies a 12-second timeout and a per-instance limit of 120 requests per minute per forwarded IP.
- `packages/sdk/src` contains the shared RPC client, account checks, wallet adapter, Lens event rules and Forge ABI validator.
- `tests` contains unit and browser scenarios. See [SDK examples](docs/SDK.md) and [validation notes](docs/VALIDATION.md).

## Tools

| Route | Scope |
| --- | --- |
| /wallet | Deployment, account entrypoints, STRK balance, SNIP-9 v1 and v2, browser API and opt-in STRK20 balance capability probe |
| /privacy | Five STRK20 action builders, educational preview and wallet-approved Sepolia execution |
| /shadow | Wallet commitment, direct address lookup, deployment flag and shadow invocation |
| /lens | Public receipt, optional trace, pool event classification, visibility matrix, JSON and PDF |
| /forge | Contract, class, ABI and Sierra input, interface checks and integration templates |
| /developers | Local SDK setup, API reference and examples |

## Network configuration

Defaults use PublicNode. Copy `.env.example` to `apps/web/.env.local` to override the two server-side RPC URLs. Use HTTPS endpoints with Starknet JSON-RPC 0.10 support. Set `NEXT_PUBLIC_REPOSITORY_URL` once the source repository has a public address. This is the only public environment setting.

For Vercel, import the root directory and use the included configuration, Node 24, npm ci and npm run build. Set the RPC URLs in project environment variables. The output directory is `apps/web/.next`. Run the checks below after deployment. The public deployment uses a direct Vercel source upload.

## Privacy and security

The browser handles signing, wallet capability checks and private action parameters. Public identifiers go through the proxy. Shadow resolution uses a direct browser call to PublicNode with the partial commitment and nonce. The provider can observe these values and the requesting IP. No wallet keys or private balances are stored. The app has no analytics. Preferences are stored locally and search handoff uses temporary session storage.

The proxy is read-only. The app checks the selected network and wallet address before signing. Mainnet supports analysis only. Wallet permission and signature behavior depends on the provider. Use test assets and review every request. STRK20 screening remains under protocol control.

## Limits

The simulation is an educational action preview. Fees depend on wallet support and are currently unknown before signing. The live path requires a compatible wallet and registered accounts where applicable. Shadow queries require browser access to the public RPC. A failed API probe leaves support unverified. Paymaster compatibility requires additional evidence. Lens interprets public events and does not independently verify proofs. Forge checks interfaces, not implementation behavior. The rate limiter is local to each server instance.

## Checks

```sh
npm test
npx playwright install chromium --only-shell
npm run build
npm run test:e2e
```

The browser suite starts the production server on port 3100. The live receipt test needs network access. The signing test uses a controlled wallet stub. No funds or keys are required.

## References

[STRK20](https://strk20.starknet.io/docs/overview) · [Contracts](https://strk20.starknet.io/docs/contract-addresses) · [Wallet API](https://strk20.starknet.io/docs/starknet-wallet-api/starknet-js) · [Shadow Accounts](https://strk20.starknet.io/docs/starknet-wallet-api/shadow-accounts) · [Helpers](https://strk20.starknet.io/docs/helpers/privacy-invoke) · [Compliance](https://strk20.starknet.io/docs/compliance) · [Get Starknet](https://github.com/starknet-io/get-starknet) · [Starknet Privacy](https://github.com/starkware-libs/starknet-privacy)
