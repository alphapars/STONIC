# Validation notes

Mainnet and Sepolia chain IDs, latest blocks, RPC versions and STRK20 pool ABIs were queried against public RPC endpoints. The Sepolia anonymizer view returned the expected nonce, address and deployment flag for a synthetic input.

A public Mainnet receipt was used for the Lens export test. The wallet test checks that live signing is disabled on Mainnet and that the application requests exactly one transaction only after Sepolia confirmation. This is a simulated wallet response.

Before a public release, test each supported extension with a consenting tester on Sepolia. Confirm wallet support for the required STRK20 methods, verify screening and registration prerequisites, inspect the exact action sequence, and compare the resulting receipt with the corresponding explorer entry. For shadow invocation, verify deployment before and after the first successful call. Keep account associations out of shared reports.

The SDK is local to this workspace. The [public site](https://stonic-gamma.vercel.app) was checked on both networks. Lens read a [Sepolia STRK20 receipt](https://sepolia.voyager.online/tx/0x408dc51bffe29354230d325a681d0caf1896968bf2a67acbb76111d7cc7bf1e) at block 20120734 with a successful execution and L1 acceptance. Real wallet signatures and end-to-end STRK20 settlement remain unverified.
