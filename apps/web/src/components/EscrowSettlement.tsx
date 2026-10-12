'use client';

import React, { useState } from 'react';
import { useWallet } from '../context/WalletContext';
import {
  EscrowClient,
  DEFAULT_TESTNET_CONTRACTS,
  type EscrowOrder,
} from '@aegismint/sdk';
import { CountdownTimer } from './CountdownTimer';
import { CreateOrderModal } from './CreateOrderModal';
import {
  Scale,
  ShieldAlert,
  CheckCircle,
  RefreshCw,
  Clock,
  ArrowRight,
  AlertCircle,
  Lock,
  RotateCcw,
  Zap,
  Plus,
  Coins,
  Search,
} from 'lucide-react';

export function EscrowSettlement() {
  const { publicKey, isConnected, signer } = useWallet();

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [filterTab, setFilterTab] = useState<'ALL' | 'LOCKED' | 'REFUNDABLE' | 'DISPUTED' | 'FILLED'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const [escrows, setEscrows] = useState<EscrowOrder[]>([
    {
      id: 'ESC-401',
      creator: 'GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5',
      orderType: 'SELL',
      assetAddress: DEFAULT_TESTNET_CONTRACTS.USTB_TOKEN,
      assetSymbol: 'USTB',
      quoteAssetAddress: DEFAULT_TESTNET_CONTRACTS.USDC_TOKEN,
      quoteAssetSymbol: 'USDC',
      amount: 50_000_0000000n,
      remainingAmount: 50_000_0000000n,
      pricePerUnit: 10_0000000n,
      totalPrice: 50_000_0000000n,
      escrowAddress: DEFAULT_TESTNET_CONTRACTS.MARKETPLACE_ESCROW,
      escrowLockedAmount: 50_000_0000000n,
      expirationTimestamp: Date.now() + 86400 * 2 * 1000 + 3600 * 5 * 1000,
      status: 'ESCROW_LOCKED',
      counterparty: 'GDC57HYOAP4YGL6M732Y2LZZQJ4X3G2Y7K9L2M5N8Q1R4T7V9X2Z4B6D',
      createdAt: Date.now() - 3600 * 6 * 1000,
    },
    {
      id: 'ESC-402',
      creator: 'GCXMWCP6ZLLGZJMR54H4EIK7Q3DLYC2XAQJLLU2LMDQ44N7PZZR3B4GZ',
      orderType: 'BUY',
      assetAddress: DEFAULT_TESTNET_CONTRACTS.CRE_TOKEN,
      assetSymbol: 'CRE',
      quoteAssetAddress: DEFAULT_TESTNET_CONTRACTS.USDC_TOKEN,
      quoteAssetSymbol: 'USDC',
      amount: 10_0000000n,
      remainingAmount: 10_0000000n,
      pricePerUnit: 100_0000000n,
      totalPrice: 1000_0000000n,
      escrowAddress: DEFAULT_TESTNET_CONTRACTS.MARKETPLACE_ESCROW,
      escrowLockedAmount: 1000_0000000n,
      expirationTimestamp: Date.now() - 3600 * 1000, // Expired
      status: 'DISPUTED',
      counterparty: 'GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5',
      disputeReason: 'Off-chain regulatory jurisdiction clearance pending under Sanctions Act',
      createdAt: Date.now() - 86400 * 3 * 1000,
    },
    {
      id: 'ESC-403',
      creator: 'GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5',
      orderType: 'SELL',
      assetAddress: DEFAULT_TESTNET_CONTRACTS.USTB_TOKEN,
      assetSymbol: 'USTB',
      quoteAssetAddress: DEFAULT_TESTNET_CONTRACTS.USDC_TOKEN,
      quoteAssetSymbol: 'USDC',
      amount: 25_000_0000000n,
      remainingAmount: 25_000_0000000n,
      pricePerUnit: 9_9900000n,
      totalPrice: 24_975_0000000n,
      escrowAddress: DEFAULT_TESTNET_CONTRACTS.MARKETPLACE_ESCROW,
      escrowLockedAmount: 25_000_0000000n,
      expirationTimestamp: Date.now() - 7200 * 1000, // Expired and refundable
      status: 'OPEN',
      createdAt: Date.now() - 86400 * 7 * 1000,
    },
    {
      id: 'ESC-404',
      creator: 'GDC57HYOAP4YGL6M732Y2LZZQJ4X3G2Y7K9L2M5N8Q1R4T7V9X2Z4B6D',
      orderType: 'BUY',
      assetAddress: DEFAULT_TESTNET_CONTRACTS.USTB_TOKEN,
      assetSymbol: 'USTB',
      quoteAssetAddress: DEFAULT_TESTNET_CONTRACTS.USDC_TOKEN,
      quoteAssetSymbol: 'USDC',
      amount: 30_000_0000000n,
      remainingAmount: 0n,
      pricePerUnit: 10_0000000n,
      totalPrice: 30_000_0000000n,
      escrowAddress: DEFAULT_TESTNET_CONTRACTS.MARKETPLACE_ESCROW,
      escrowLockedAmount: 0n,
      expirationTimestamp: Date.now() + 86400 * 5 * 1000,
      status: 'FILLED',
      counterparty: 'GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5',
      createdAt: Date.now() - 86400 * 1 * 1000,
    },
  ]);

  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lastTxHash, setLastTxHash] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  // Claim escrow release
  const handleClaim = async (escrow: EscrowOrder) => {
    if (!publicKey || !signer) {
      setErrorMsg('Please connect your Freighter wallet to claim escrow release.');
      return;
    }

    setIsProcessing(true);
    setStatusMsg(`Simulating claim for ${escrow.id}...`);
    setErrorMsg(null);
    setLastTxHash(null);

    try {
      const client = new EscrowClient(DEFAULT_TESTNET_CONTRACTS.MARKETPLACE_ESCROW);
      setStatusMsg('Requesting Freighter signature for escrow release...');
      const result = await client.claim_escrow(
        { claimant: publicKey, orderId: escrow.id },
        signer
      );

      if (result.status === 'SUCCESS') {
        setStatusMsg('Escrow funds successfully claimed and released on-chain.');
        setLastTxHash(result.transactionHash);
        setEscrows(
          escrows.map((e) => (e.id === escrow.id ? { ...e, status: 'FILLED' } : e))
        );
        setTimeout(() => {
          setIsProcessing(false);
          setStatusMsg(null);
        }, 2500);
      } else {
        setErrorMsg(result.error || 'Failed to claim escrow');
        setIsProcessing(false);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setErrorMsg(msg);
      setIsProcessing(false);
    }
  };

  // Timeout Refund: releases locked tokens when countdown expires
  const handleTimeoutRefund = async (escrow: EscrowOrder) => {
    if (!publicKey || !signer) {
      setErrorMsg('Please connect your Freighter wallet to execute timeout refund.');
      return;
    }

    setIsProcessing(true);
    setStatusMsg(`Simulating timeout refund for expired order ${escrow.id}...`);
    setErrorMsg(null);
    setLastTxHash(null);

    try {
      const client = new EscrowClient(DEFAULT_TESTNET_CONTRACTS.MARKETPLACE_ESCROW);
      setStatusMsg('Requesting Freighter signature for timeout refund...');
      const result = await client.refund_expired_order(
        { creator: publicKey, orderId: escrow.id },
        signer
      );

      if (result.status === 'SUCCESS') {
        setStatusMsg('Timeout refund executed! Locked assets returned to depositor.');
        setLastTxHash(result.transactionHash);
        setEscrows(
          escrows.map((e) => (e.id === escrow.id ? { ...e, status: 'CANCELLED' } : e))
        );
        setTimeout(() => {
          setIsProcessing(false);
          setStatusMsg(null);
        }, 2500);
      } else {
        setErrorMsg(result.error || 'Failed to process timeout refund');
        setIsProcessing(false);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setErrorMsg(msg);
      setIsProcessing(false);
    }
  };

  // Atomic Fulfillment with USDC
  const handleFulfillWithUsdc = async (escrow: EscrowOrder) => {
    if (!publicKey || !signer) {
      setErrorMsg('Please connect your Freighter wallet to fulfill order with USDC.');
      return;
    }

    setIsProcessing(true);
    setStatusMsg(`Simulating atomic fulfillment with USDC for ${escrow.id}...`);
    setErrorMsg(null);
    setLastTxHash(null);

    try {
      const client = new EscrowClient(DEFAULT_TESTNET_CONTRACTS.MARKETPLACE_ESCROW);
      setStatusMsg('Requesting Freighter signature for atomic USDC settlement...');
      const result = await client.fulfill_order(
        {
          orderId: escrow.id,
          buyerOrSeller: publicKey,
          fillAmount: escrow.remainingAmount,
        },
        signer
      );

      if (result.status === 'SUCCESS') {
        setStatusMsg(`Atomic fulfillment complete in Ledger ${result.ledger ?? 'Consensus'}!`);
        setLastTxHash(result.transactionHash);
        setEscrows(
          escrows.map((e) =>
            e.id === escrow.id
              ? { ...e, status: 'FILLED', remainingAmount: 0n, counterparty: publicKey }
              : e
          )
        );
        setTimeout(() => {
          setIsProcessing(false);
          setStatusMsg(null);
        }, 2500);
      } else {
        setErrorMsg(result.error || 'Failed to fulfill order with USDC');
        setIsProcessing(false);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setErrorMsg(msg);
      setIsProcessing(false);
    }
  };

  // Arbitration
  const handleResolveDispute = async (escrow: EscrowOrder, awardToCreator: boolean) => {
    if (!publicKey || !signer) return;

    setIsProcessing(true);
    setStatusMsg(`Arbitrating dispute for ${escrow.id}...`);
    setErrorMsg(null);
    setLastTxHash(null);

    try {
      const client = new EscrowClient(DEFAULT_TESTNET_CONTRACTS.MARKETPLACE_ESCROW);
      const result = await client.resolve_dispute(
        {
          arbitrator: publicKey,
          orderId: escrow.id,
          awardToCreator,
        },
        signer
      );

      if (result.status === 'SUCCESS') {
        setStatusMsg('Dispute resolved and collateral awarded.');
        setLastTxHash(result.transactionHash);
        setEscrows(
          escrows.map((e) => (e.id === escrow.id ? { ...e, status: 'FILLED' } : e))
        );
        setTimeout(() => {
          setIsProcessing(false);
          setStatusMsg(null);
        }, 2500);
      } else {
        setErrorMsg(result.error || 'Failed to resolve dispute');
        setIsProcessing(false);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setErrorMsg(msg);
      setIsProcessing(false);
    }
  };

  // Filtered escrows
  const filteredEscrows = escrows.filter((item) => {
    const isExpired = item.expirationTimestamp <= Date.now();

    if (filterTab === 'LOCKED' && item.status !== 'ESCROW_LOCKED') return false;
    if (filterTab === 'REFUNDABLE' && (!isExpired || item.status === 'FILLED' || item.status === 'CANCELLED')) return false;
    if (filterTab === 'DISPUTED' && item.status !== 'DISPUTED') return false;
    if (filterTab === 'FILLED' && item.status !== 'FILLED') return false;

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        item.id.toLowerCase().includes(q) ||
        item.creator.toLowerCase().includes(q) ||
        item.assetSymbol.toLowerCase().includes(q) ||
        item.quoteAssetSymbol.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Overview Stat Banners */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl glass-panel">
          <div className="flex items-center justify-between text-xs text-aegis-400 mb-1">
            <span>Locked in Soroban Escrow</span>
            <Lock className="w-4 h-4 text-gold-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-white">$75,975.00 USDC</div>
          <div className="text-[11px] text-aegis-400 mt-1 truncate">
            Escrow ID: {DEFAULT_TESTNET_CONTRACTS.MARKETPLACE_ESCROW.slice(0, 8)}...
          </div>
        </div>

        <div className="p-5 rounded-2xl glass-panel">
          <div className="flex items-center justify-between text-xs text-aegis-400 mb-1">
            <span>Settled P2P Swaps (30D)</span>
            <CheckCircle className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-white">1,482 Trades</div>
          <div className="text-[11px] text-emerald-400 mt-1">Atomic Delivery vs Payment (USDC)</div>
        </div>

        <div className="p-5 rounded-2xl glass-panel">
          <div className="flex items-center justify-between text-xs text-aegis-400 mb-1">
            <span>Timeout Refundable</span>
            <RotateCcw className="w-4 h-4 text-rose-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-white">
            {escrows.filter((e) => e.expirationTimestamp <= Date.now() && e.status !== 'FILLED' && e.status !== 'CANCELLED').length} Escrows
          </div>
          <div className="text-[11px] text-rose-400 mt-1">Ready for Automated Reclaim</div>
        </div>

        <div className="p-5 rounded-2xl glass-panel">
          <div className="flex items-center justify-between text-xs text-aegis-400 mb-1">
            <span>Compliance Arbitration</span>
            <ShieldAlert className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-white">
            {escrows.filter((e) => e.status === 'DISPUTED').length} Case
          </div>
          <div className="text-[11px] text-amber-400 mt-1">Reg S Compliance Review</div>
        </div>
      </div>

      {statusMsg && (
        <div className="p-3 rounded-xl bg-gold-500/10 border border-gold-500/20 text-gold-400 text-xs flex items-center justify-between gap-2 animate-in fade-in">
          <div className="flex items-center gap-2">
            <RefreshCw className="w-3.5 h-3.5 animate-spin shrink-0" />
            <span>{statusMsg}</span>
          </div>
          {lastTxHash && (
            <span className="font-mono text-[11px] text-gold-300">
              TX: {lastTxHash.slice(0, 10)}...
            </span>
          )}
        </div>
      )}

      {errorMsg && (
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs flex items-center gap-2 animate-in fade-in">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Escrow Custody Terminal */}
      <div className="p-6 rounded-2xl glass-panel space-y-4">
        {/* Terminal Header & Controls */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-aegis-800">
          <div>
            <h2 className="text-base font-bold text-white tracking-tight">
              Active Escrow Custody Records
            </h2>
            <p className="text-xs text-aegis-400">
              Smart contract locks awaiting atomic fulfillment with USDC or timeout refund
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Search */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-aegis-500 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search escrow ID, asset..."
                className="pl-8 pr-3 py-1.5 text-xs font-mono rounded-lg border border-aegis-700 bg-aegis-850 text-white placeholder-aegis-500 focus:outline-none focus:border-gold-500 w-48"
              />
            </div>

            {/* Filter Tabs */}
            <div className="flex items-center gap-1 p-0.5 rounded-lg bg-aegis-850 border border-aegis-700 text-xs">
              {(['ALL', 'LOCKED', 'REFUNDABLE', 'DISPUTED', 'FILLED'] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setFilterTab(tab)}
                  className={`px-2.5 py-1 rounded text-[11px] font-bold transition-all ${
                    filterTab === tab
                      ? 'bg-gold-500/20 text-gold-400 border border-gold-500/30'
                      : 'text-aegis-400 hover:text-white'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            {/* Create Escrow Button */}
            <button
              onClick={() => setIsCreateModalOpen(true)}
              disabled={!isConnected}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg bg-gradient-to-r from-gold-400 to-gold-500 text-black hover:from-gold-300 hover:to-gold-400 shadow-md transition-all disabled:opacity-50"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Escrow Order</span>
            </button>
          </div>
        </div>

        {/* Escrow Orders List */}
        <div className="space-y-4">
          {filteredEscrows.map((item) => {
            const size = Number(item.amount) / 10_000_000;
            const price = Number(item.pricePerUnit) / 10_000_000;
            const total = (Number(item.totalPrice) / 10_000_000).toLocaleString(undefined, {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            });
            const isExpired = item.expirationTimestamp <= Date.now();
            const isCreator = item.creator === publicKey;

            return (
              <div
                key={item.id}
                className="p-5 rounded-xl bg-aegis-850/80 border border-aegis-800 hover:border-gold-500/30 transition-all space-y-4"
              >
                {/* Header Row: ID, Badges, Timer, and Settlement Value */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-aegis-800/80 pb-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono font-bold text-white text-xs">{item.id}</span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold tracking-wider font-mono bg-gold-500/10 text-gold-400 border border-gold-500/20">
                      {item.orderType} {item.assetSymbol}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold tracking-wider font-mono ${
                        item.status === 'DISPUTED'
                          ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                          : item.status === 'FILLED'
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                          : item.status === 'CANCELLED'
                          ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                          : 'bg-sky-500/10 text-sky-400 border border-sky-500/20'
                      }`}
                    >
                      {item.status}
                    </span>

                    {/* Live Countdown Timer */}
                    {item.status !== 'FILLED' && item.status !== 'CANCELLED' && (
                      <CountdownTimer expirationTimestamp={item.expirationTimestamp} />
                    )}
                  </div>

                  <div className="text-xs font-mono text-aegis-400">
                    Settlement Cost:{' '}
                    <span className="text-white font-bold font-mono">
                      ${total} {item.quoteAssetSymbol}
                    </span>
                  </div>
                </div>

                {/* Details Row: Depositor, Counterparty, Locked Escrow Amount */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs font-mono">
                  <div>
                    <span className="text-aegis-500 block text-[11px]">Depositor / Creator</span>
                    <span className="text-aegis-200 break-all">{item.creator}</span>
                  </div>
                  <div>
                    <span className="text-aegis-500 block text-[11px]">Counterparty</span>
                    <span className="text-aegis-200 break-all">
                      {item.counterparty || 'Open Market Settlement'}
                    </span>
                  </div>
                  <div>
                    <span className="text-aegis-500 block text-[11px]">Locked Collateral</span>
                    <span className="text-gold-400 font-bold">
                      {(Number(item.escrowLockedAmount) / 10_000_000).toLocaleString()}{' '}
                      {item.orderType === 'SELL' ? item.assetSymbol : item.quoteAssetSymbol}
                    </span>
                  </div>
                </div>

                {/* Dispute Reason Banner if any */}
                {item.disputeReason && (
                  <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/20 text-xs text-amber-300 flex items-start gap-2">
                    <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold">Dispute In Progress: </span>
                      <span>{item.disputeReason}</span>
                    </div>
                  </div>
                )}

                {/* Actions Row: Atomic Fulfillment with USDC, Timeout Refund, Escrow Claim */}
                <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-aegis-800/80">
                  {/* Timeout Refund Button */}
                  {isExpired && item.status !== 'FILLED' && item.status !== 'CANCELLED' && (
                    <button
                      onClick={() => handleTimeoutRefund(item)}
                      disabled={isProcessing || !isConnected}
                      className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg bg-rose-500/20 text-rose-300 hover:bg-rose-500/30 border border-rose-500/40 transition-colors disabled:opacity-50"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Claim Timeout Refund</span>
                    </button>
                  )}

                  {/* Atomic Fulfill with USDC Button (if open and not expired) */}
                  {!isExpired && (item.status === 'OPEN' || item.status === 'PARTIALLY_FILLED') && !isCreator && (
                    <button
                      onClick={() => handleFulfillWithUsdc(item)}
                      disabled={isProcessing || !isConnected}
                      className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold rounded-lg bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30 border border-emerald-500/40 transition-colors disabled:opacity-50"
                    >
                      <Zap className="w-3.5 h-3.5" />
                      <span>Fulfill with USDC (${total})</span>
                    </button>
                  )}

                  {/* Claim Escrow Release */}
                  {item.status === 'ESCROW_LOCKED' && (
                    <button
                      onClick={() => handleClaim(item)}
                      disabled={isProcessing || !isConnected}
                      className="px-3.5 py-1.5 text-xs font-bold rounded-lg bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/30 transition-colors disabled:opacity-40"
                    >
                      Claim Escrow Release
                    </button>
                  )}

                  {/* Dispute arbitration buttons */}
                  {item.status === 'DISPUTED' && (
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleResolveDispute(item, true)}
                        disabled={isProcessing || !isConnected}
                        className="px-3 py-1.5 text-xs font-bold rounded-lg border border-aegis-700 bg-aegis-800 text-aegis-200 hover:text-white transition-colors disabled:opacity-40"
                      >
                        Award Depositor
                      </button>
                      <button
                        onClick={() => handleResolveDispute(item, false)}
                        disabled={isProcessing || !isConnected}
                        className="px-3 py-1.5 text-xs font-bold rounded-lg bg-gold-500/20 text-gold-400 border border-gold-500/30 hover:bg-gold-500/30 transition-colors disabled:opacity-40"
                      >
                        Award Counterparty
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Create Order Modal */}
      <CreateOrderModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onOrderCreated={() => {
          setIsCreateModalOpen(false);
          setStatusMsg('Order created successfully in Escrow Contract.');
          setTimeout(() => setStatusMsg(null), 2500);
        }}
      />
    </div>
  );
}
