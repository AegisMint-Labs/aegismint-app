import {
  ServerSorobanTxService,
  type BuildTxParams,
  type BuildTxResult,
  type SubmitTxResult,
  type ContractExecutionResult,
  type WalletSigner,
} from '@aegismint/sdk';
import type { xdr } from '@stellar/stellar-sdk';

/**
 * Singleton instance of ServerSorobanTxService configured for Stellar Testnet
 */
let serviceInstance: ServerSorobanTxService | null = null;

export function getSorobanService(): ServerSorobanTxService {
  if (!serviceInstance) {
    serviceInstance = new ServerSorobanTxService(
      'https://soroban-testnet.stellar.org',
      'Test SDF Network ; September 2015',
      'https://horizon-testnet.stellar.org'
    );
  }
  return serviceInstance;
}

/**
 * Client-Side RPC submission wrapper that builds, signs, and polls for Soroban consensus
 */
export async function executeSorobanTransaction(params: {
  contractId: string;
  method: string;
  args?: xdr.ScVal[];
  userAddress: string;
  signer: WalletSigner;
  onStatusUpdate?: (status: string) => void;
}): Promise<ContractExecutionResult> {
  const { contractId, method, args = [], userAddress, signer, onStatusUpdate } = params;
  const service = getSorobanService();

  // 1. Build & Simulate unsigned transaction
  onStatusUpdate?.('Simulating contract call and assembling resource footprint...');
  const buildResult = await service.buildTransaction({
    userAddress,
    contractId,
    method,
    args,
  });

  if (!buildResult.success || !buildResult.unsignedXdr) {
    throw new Error(buildResult.error || 'Failed to simulate transaction footprint');
  }

  // 2. Client-side signing with Freighter
  onStatusUpdate?.('Awaiting signature approval from Freighter wallet...');
  const signedXdr = await signer.signTransaction(buildResult.unsignedXdr, {
    networkPassphrase: 'Test SDF Network ; September 2015',
    accountToSign: userAddress,
  });

  if (!signedXdr) {
    throw new Error('Transaction signing was cancelled or rejected');
  }

  // 3. Submit signed XDR to Soroban RPC
  onStatusUpdate?.('Submitting signed transaction to Soroban Testnet RPC...');
  const submitResult = await service.submitSignedTransaction(signedXdr);

  if (!submitResult.success || !submitResult.hash) {
    throw new Error(submitResult.error || 'Transaction submission rejected by RPC node');
  }

  // 4. Poll transaction status
  onStatusUpdate?.(`Awaiting ledger inclusion (TX: ${submitResult.hash.slice(0, 8)}...)...`);
  const finalResult = await service.pollTransaction(submitResult.hash);

  return finalResult;
}

/**
 * Submits signed XDR via the internal API route
 */
export async function submitViaApi(signedTxXdr: string): Promise<SubmitTxResult> {
  const res = await fetch('/api/tx/submit', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ signedTxXdr }),
  });
  return res.json();
}

/**
 * Builds unsigned XDR via the internal API route
 */
export async function buildViaApi(params: BuildTxParams): Promise<BuildTxResult> {
  const res = await fetch('/api/tx/build', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  return res.json();
}
