# Local SDK

Run npm run build:sdk first. The SDK uses Starknet.js 10.8.0 and Wallet API 0.10.4. Import from @stonic/sdk inside the workspace.

```ts
import { Rpc, networks, getNetworkStatus, inspectAccount, buildCompatibilityReport } from '@stonic/sdk'

const rpc = new Rpc('Sepolia')
try {
  const status = await getNetworkStatus(rpc)
  const account = await inspectAccount(rpc, networks.Sepolia.pool)
  const report = buildCompatibilityReport(account)
  console.log(status.block, report.chain.deployed)
} catch {
  console.error('Check network availability and the selected chain')
}
```

Use `analyzeTransaction(rpc, hash)` to read the receipt and available trace. Use `validatePrivacyABI(abi)` for an ABI array or an artifact object. `inspectContract(rpc, id, 'Contract')` reads deployed code. Pass 'Class hash' to inspect a declared class.

Browser applications can use `discover()` to list compatible wallets and `connect(wallet)` after a user gesture. `checkWalletCapabilities(wallet)` reads advertised API versions and chain ID. Probe specific features before relying on them. `walletAccount(session, 'Sepolia')` checks the authorized account and network. Use a separate confirmation step before invoking transactions.

`resolveShadow(session, network, namespace, nonce)` requests the full and partial commitments and reads the anonymizer view. Keep the result in memory. Do not include commitments in reports or logs.

Errors include invalid input, malformed ABI, network mismatch and RPC error codes. Missing optional trace data leaves the receipt available. Treat unknown capability results as unverified.
