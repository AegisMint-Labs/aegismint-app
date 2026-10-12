'use client';

import React from 'react';
import { useWallet } from '../context/WalletContext';
import { AlertTriangle, RefreshCw } from 'lucide-react';

export function NetworkAlertBanner() {
  const { isConnected, isNetworkMismatch, network, checkNetwork } = useWallet();

  if (!isConnected || !isNetworkMismatch) {
    return null;
  }

  return (
    <div className="bg-gradient-to-r from-amber-950/90 via-red-950/90 to-amber-950/90 border-b border-amber-500/40 text-amber-200 px-4 py-2.5 text-xs">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 animate-pulse" />
          <span>
            <strong className="text-amber-100 font-semibold">Network Mismatch:</strong> Your wallet is currently connected to{' '}
            <span className="font-mono bg-amber-900/60 px-1.5 py-0.5 rounded text-amber-300 font-bold">
              {network || 'Unknown Network'}
            </span>
            . AegisMint Labs smart contracts require <span className="underline decoration-gold-400 font-semibold">Stellar Testnet</span>. Please switch your Freighter wallet network.
          </span>
        </div>
        <button
          onClick={() => checkNetwork()}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 hover:text-white border border-amber-500/40 transition-colors font-medium shrink-0"
        >
          <RefreshCw className="w-3 h-3" />
          <span>Check Network</span>
        </button>
      </div>
    </div>
  );
}
