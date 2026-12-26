# STONIC Developer Documentation

## Introduction

Welcome to the STONIC developer documentation.

STONIC provides an open-source infrastructure and a unified set of tools designed to simplify application development, wallet inspection, transaction analysis, and privacy integration on Starknet.

Our goal is to make Starknet's advanced technologies more accessible to developers without compromising security, transparency, or user privacy.

## Getting Started

STONIC provides support for Starknet Mainnet and Sepolia Testnet.

Developers can explore the platform without connecting a wallet. Wallet authorization is required for operations involving private account information or transaction signing.

1. Select your preferred network.
2. Connect a compatible Starknet wallet when required.
3. Choose the developer tool relevant to your use case.
4. Configure your parameters.
5. Review and validate the results.

## Developer Toolkit

### Wallet Inspector

Inspect Starknet account contracts, deployment status, class hashes, STRK balances, wallet capabilities, and supported account abstraction features.

On-chain account information and browser wallet capabilities are evaluated separately.

### Privacy Lab

Explore STRK20 privacy workflows, including deposits, private transfers, withdrawals, and private contract interactions.

Educational previews and supported Sepolia transaction workflows are clearly distinguished.

### Shadow Lab

Explore persistent, application-specific identities through Starknet Shadow Accounts.

Inspect supported wallet capabilities, resolve account commitments, and experiment with supported Shadow Account integration methods.

### STONIC Lens

Analyze Starknet transactions using public blockchain information.

Inspect transaction receipts, available execution traces, contract interactions, and protocol events.

The visibility matrix helps developers understand which information remains public and which information is protected by the protocol.

### STONIC Forge

Validate contract interfaces against STRK20 integration requirements.

Inspect contract ABIs, function signatures, entry points, and expected return structures. Generate integration examples for supported development environments.

Forge provides preliminary interface validation and does not replace an independent smart contract security audit.

## STONIC SDK

The STONIC SDK provides reusable modules for integrating the platform's core capabilities into external applications.

Supported functionality includes:

- Account inspection
- Wallet capability detection
- Network status monitoring
- Transaction analysis
- Privacy interface validation
- Compatibility report generation

## Local Development

Clone the official STONIC repository:

https://github.com/alphapars/STONIC

Install the dependencies and build the SDK:

```bash
npm ci
npm run build:sdk
npm run dev
```

The development application will be available at localhost:3000.

The SDK is currently available through the project workspace. Refer to the repository for the latest installation requirements and release information.

## Network Configuration

STONIC supports:

- Starknet Mainnet
- Starknet Sepolia Testnet

Developers can configure their own compatible RPC endpoints through environment variables.

Public blockchain queries are separated from wallet-authorized operations.

Mainnet functionality focuses on inspection and analysis, while supported experimental transaction workflows are developed and tested on Sepolia.

## Security Guidelines

- Never expose private keys or recovery phrases.
- Never request unnecessary wallet permissions.
- Avoid storing sensitive wallet information on centralized servers.
- Validate network compatibility before submitting transactions.
- Require explicit wallet authorization for transaction signing.
- Treat unsupported or unverified capabilities as unknown.

## Privacy by Design

STONIC is a non-custodial platform.

The platform does not request private keys, seed phrases, or viewing keys.

Privacy-sensitive operations are handled through supported wallet interfaces. Developers should review the privacy implications of external RPC providers and avoid exposing sensitive account associations.

## Testing and Validation

STONIC separates educational examples, simulated tests, and real network operations.

Developers are encouraged to validate integrations on Sepolia before preparing production applications.

Transaction hashes, execution results, and reproducible test documentation should accompany live integration tests.

## Open Source Contributions

STONIC welcomes contributions from the Starknet developer community.

Developers can contribute through:

- Bug reports
- Feature proposals
- Documentation improvements
- SDK integrations
- Test cases
- Security recommendations

## Developer Resources

Official STONIC Repository:
https://github.com/alphapars/STONIC

STRK20 Documentation:
https://strk20.starknet.io/docs/overview

Starknet:
https://www.starknet.io/

**Build Smarter. Verify Everything.**