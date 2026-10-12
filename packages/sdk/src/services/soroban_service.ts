import {
  rpc,
  Horizon,
  TransactionBuilder,
  Operation,
  Address,
  Networks,
  xdr,
  Account,
} from '@stellar/stellar-sdk';
import {
  encodeDeployRwaTokenArgs,
  encodeSetWhitelistArgs,
  encodeCreateOrderArgs,
  encodeFulfillOrderArgs,
  encodeCancelOrderArgs,
  encodeTransferArgs,
  encodeString,
  encodeAddress,
  encodeI128,
} from '../encoders.js';
import { normalizeSalt } from '../utils/encoders.js';
import { DEFAULT_TESTNET_CONTRACTS, STELLAR_NETWORKS, TESTNET_CONFIG } from '../constants.js';
import type {
  ContractExecutionResult,
  ContractSimulationResult,
} from '../types.js';

export interface BuildTxParams {
  userAddress: string;
  contractId: string;
  method: string;
  args?: xdr.ScVal[];
  network?: 'TESTNET' | 'MAINNET';
  baseFee?: string;
  timeoutSeconds?: number;
}

export interface BuildTxResult {
  success: boolean;
  unsignedXdr: string;
  fee: string;
  simulationStatus: string;
  minResourceFee?: string;
  error?: string;
}

export interface SubmitTxResult {
  success: boolean;
  hash: string;
  status: string;
  ledger?: number;
  resultXdr?: string;
  error?: string;
}

/**
 * ServerSorobanTxService
 * Robust server-side Soroban transaction builder, simulator, and submission manager.
 * Preconfigured to point to Stellar Testnet RPC (https://soroban-testnet.stellar.org).
 */
export class ServerSorobanTxService {
  private rpcServer: rpc.Server;
  private horizonServer: Horizon.Server;
  private networkPassphrase: string;

  constructor(
    rpcUrl: string = 'https://soroban-testnet.stellar.org',
    networkPassphrase: string = Networks.TESTNET,
    horizonUrl: string = 'https://horizon-testnet.stellar.org'
  ) {
    this.networkPassphrase = networkPassphrase;
    this.rpcServer = new rpc.Server(rpcUrl, {
      allowHttp: rpcUrl.startsWith('http://'),
    });
    this.horizonServer = new Horizon.Server(horizonUrl, {
      allowHttp: horizonUrl.startsWith('http://'),
    });
  }

  /**
   * Fetches the latest source account state from Stellar Horizon or RPC
   */
  async getAccount(address: string): Promise<Account> {
    try {
      const acc = await this.rpcServer.getAccount(address);
      return acc;
    } catch {
      try {
        const horizonAcc = await this.horizonServer.loadAccount(address);
        return new Account(horizonAcc.accountId(), horizonAcc.sequenceNumber());
      } catch {
        // If uninitialized on testnet, provide empty zero sequence
        return new Account(address, '0');
      }
    }
  }

  /**
   * Simulates a Soroban contract method invocation
   */
  async simulateCall(params: {
    contractId: string;
    method: string;
    args?: xdr.ScVal[];
    caller?: string;
  }): Promise<ContractSimulationResult> {
    const caller = params.caller || 'GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5';
    const sourceAccount = await this.getAccount(caller);

    const callOp = Operation.invokeContractFunction({
      contract: params.contractId,
      function: params.method,
      args: params.args || [],
    });

    const tx = new TransactionBuilder(sourceAccount, {
      fee: '100000',
      networkPassphrase: this.networkPassphrase,
    })
      .addOperation(callOp)
      .setTimeout(30)
      .build();

    const sim = await this.rpcServer.simulateTransaction(tx);

    if (rpc.Api.isSimulationError(sim)) {
      return {
        success: false,
        cost: { cpuInstructions: 0, memoryBytes: 0 },
        error: sim.error || 'Simulation error on contract call',
      };
    }

    if (rpc.Api.isSimulationSuccess(sim)) {
      return {
        success: true,
        rawReturnValue: sim.result?.retval,
        cost: {
          cpuInstructions: Number(sim.cost?.cpuInsns || 0),
          memoryBytes: Number(sim.cost?.memBytes || 0),
        },
        minResourceFee: sim.minResourceFee,
      };
    }

    return {
      success: false,
      cost: { cpuInstructions: 0, memoryBytes: 0 },
      error: 'Unexpected simulation response from Soroban RPC',
    };
  }

  /**
   * Constructs an unsigned transaction, simulates footprint and resource fees,
   * and prepares XDR ready for client-side wallet signing.
   */
  async buildTransaction(params: BuildTxParams): Promise<BuildTxResult> {
    try {
      const {
        userAddress,
        contractId,
        method,
        args = [],
        baseFee = '100000',
        timeoutSeconds = 180,
      } = params;

      const sourceAccount = await this.getAccount(userAddress);

      const op = Operation.invokeContractFunction({
        contract: contractId,
        function: method,
        args,
      });

      const tx = new TransactionBuilder(sourceAccount, {
        fee: baseFee,
        networkPassphrase: this.networkPassphrase,
      })
        .addOperation(op)
        .setTimeout(timeoutSeconds)
        .build();

      const simResponse = await this.rpcServer.simulateTransaction(tx);

      if (rpc.Api.isSimulationError(simResponse)) {
        return {
          success: false,
          unsignedXdr: '',
          fee: baseFee,
          simulationStatus: 'ERROR',
          error: simResponse.error || 'Soroban invocation simulation failed',
        };
      }

      if (rpc.Api.isSimulationSuccess(simResponse)) {
        const preparedTx = rpc.assembleTransaction(tx, simResponse).build();
        return {
          success: true,
          unsignedXdr: preparedTx.toXDR(),
          fee: preparedTx.fee,
          simulationStatus: 'SUCCESS',
          minResourceFee: simResponse.minResourceFee,
        };
      }

      return {
        success: false,
        unsignedXdr: '',
        fee: baseFee,
        simulationStatus: 'FAILED',
        error: 'Unable to assemble transaction with current simulation response',
      };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      return {
        success: false,
        unsignedXdr: '',
        fee: params.baseFee || '100000',
        simulationStatus: 'EXCEPTION',
        error: `[ServerSorobanTxService] ${msg}`,
      };
    }
  }

  /**
   * Submits a client-signed transaction to the Soroban RPC endpoint
   */
  async submitSignedTransaction(signedTxXdr: string): Promise<SubmitTxResult> {
    try {
      const tx = TransactionBuilder.fromXDR(signedTxXdr, this.networkPassphrase);
      const sendRes = await this.rpcServer.sendTransaction(tx);

      if (sendRes.status === 'ERROR') {
        return {
          success: false,
          hash: sendRes.hash || '',
          status: 'ERROR',
          error: sendRes.errorResult?.toXDR('hex') || 'Transaction rejected by Soroban RPC',
        };
      }

      return {
        success: true,
        hash: sendRes.hash,
        status: sendRes.status,
      };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      return {
        success: false,
        hash: '',
        status: 'FAILED',
        error: msg,
      };
    }
  }

  /**
   * Polls Soroban RPC for execution status until finality
   */
  async pollTransaction(
    hash: string,
    maxAttempts = 25,
    delayMs = 2000
  ): Promise<ContractExecutionResult> {
    for (let i = 0; i < maxAttempts; i++) {
      try {
        const res = await this.rpcServer.getTransaction(hash);
        if (res.status === 'SUCCESS') {
          return {
            status: 'SUCCESS',
            transactionHash: hash,
            ledger: res.latestLedger,
            rawReturnValue: res.returnValue,
          };
        }
        if (res.status === 'FAILED') {
          return {
            status: 'FAILED',
            transactionHash: hash,
            ledger: res.latestLedger,
            error: res.resultXdr?.toXDR('hex') || 'Execution failed on-chain',
          };
        }
      } catch {
        // RPC might return 404 until consensus reaches the node
      }
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }

    return {
      status: 'PENDING',
      transactionHash: hash,
      error: 'Polling timed out waiting for ledger confirmation',
    };
  }

  /**
   * Funds an account via Stellar Friendbot on Testnet
   */
  async fundAccount(address: string): Promise<boolean> {
    try {
      const res = await fetch(`https://friendbot.stellar.org?addr=${encodeURIComponent(address)}`);
      return res.ok;
    } catch {
      return false;
    }
  }

  /**
   * Fetches latest ledger sequence
   */
  async getLatestLedger(): Promise<number> {
    const res = await this.rpcServer.getLatestLedger();
    return res.sequence;
  }

  // =========================================================================
  // High-Level Domain Transaction Builders
  // =========================================================================

  /**
   * Builds deploy RWA token transaction
   */
  async buildDeployRwaTokenTx(params: {
    deployer: string;
    salt?: string | Buffer | Uint8Array;
    tokenAdmin: string;
    name: string;
    symbol: string;
    decimals: number;
    totalSupply: bigint | number | string;
    factoryContractId?: string;
  }): Promise<BuildTxResult> {
    const factoryId = params.factoryContractId || DEFAULT_TESTNET_CONTRACTS.ASSET_FACTORY;
    const saltBuf = normalizeSalt(params.salt);

    const args = encodeDeployRwaTokenArgs({
      deployer: params.deployer,
      salt: saltBuf,
      tokenAdmin: params.tokenAdmin,
      name: params.name,
      symbol: params.symbol,
      decimals: params.decimals,
      totalSupply: params.totalSupply,
    });

    return this.buildTransaction({
      userAddress: params.deployer,
      contractId: factoryId,
      method: 'deploy_rwa_token',
      args,
    });
  }

  /**
   * Builds set whitelist authorization transaction
   */
  async buildSetWhitelistTx(params: {
    admin: string;
    tokenContractId: string;
    investorAddress: string;
    authorized: boolean;
  }): Promise<BuildTxResult> {
    const args = [
      encodeAddress(params.admin),
      encodeAddress(params.investorAddress),
      encodeSetWhitelistArgs(params.investorAddress, params.authorized)[1],
    ];

    return this.buildTransaction({
      userAddress: params.admin,
      contractId: params.tokenContractId,
      method: 'set_authorized',
      args,
    });
  }

  /**
   * Builds marketplace escrow order creation transaction
   */
  async buildCreateOrderTx(params: {
    creator: string;
    orderId: string;
    assetAddress: string;
    quoteAssetAddress: string;
    amount: bigint | number | string;
    pricePerUnit: bigint | number | string;
    expirationTimestamp: number | bigint;
    escrowContractId?: string;
  }): Promise<BuildTxResult> {
    const escrowId = params.escrowContractId || DEFAULT_TESTNET_CONTRACTS.MARKETPLACE_ESCROW;
    const args = encodeCreateOrderArgs({
      orderId: params.orderId,
      creator: params.creator,
      asset: params.assetAddress,
      quoteAsset: params.quoteAssetAddress,
      amount: params.amount,
      pricePerUnit: params.pricePerUnit,
      expirationTimestamp: params.expirationTimestamp,
    });

    return this.buildTransaction({
      userAddress: params.creator,
      contractId: escrowId,
      method: 'create_order',
      args,
    });
  }

  /**
   * Builds atomic order fulfillment transaction
   */
  async buildFulfillOrderTx(params: {
    buyerOrSeller: string;
    orderId: string;
    fillAmount: bigint | number | string;
    escrowContractId?: string;
  }): Promise<BuildTxResult> {
    const escrowId = params.escrowContractId || DEFAULT_TESTNET_CONTRACTS.MARKETPLACE_ESCROW;
    const args = encodeFulfillOrderArgs({
      orderId: params.orderId,
      buyerOrSeller: params.buyerOrSeller,
      fillAmount: params.fillAmount,
    });

    return this.buildTransaction({
      userAddress: params.buyerOrSeller,
      contractId: escrowId,
      method: 'fulfill_order',
      args,
    });
  }

  /**
   * Builds cancel / refund expired escrow order transaction
   */
  async buildCancelOrderTx(params: {
    creator: string;
    orderId: string;
    escrowContractId?: string;
  }): Promise<BuildTxResult> {
    const escrowId = params.escrowContractId || DEFAULT_TESTNET_CONTRACTS.MARKETPLACE_ESCROW;
    const args = encodeCancelOrderArgs({
      creator: params.creator,
      orderId: params.orderId,
    });

    return this.buildTransaction({
      userAddress: params.creator,
      contractId: escrowId,
      method: 'cancel_order',
      args,
    });
  }
}
