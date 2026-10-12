'use client';

import React, { useState, useEffect } from 'react';
import { useWallet } from '../context/WalletContext';
import {
  RWAClient,
  DEFAULT_TESTNET_CONTRACTS,
  type ContractExecutionResult,
} from '@aegismint/sdk';
import {
  ShieldCheck,
  UserCheck,
  UserX,
  Plus,
  RefreshCw,
  Search,
  AlertCircle,
  CheckCircle2,
  Lock,
  Globe,
  Building,
  Key,
  Calendar,
  ExternalLink,
} from 'lucide-react';

export interface WhitelistedInvestor {
  address: string;
  tier: 'TIER_1_ACCREDITED' | 'TIER_2_QIB' | 'TIER_3_SOVEREIGN';
  jurisdiction: string;
  isAuthorized: boolean;
  addedAt: number;
  amlRefId: string;
}

export function ComplianceWhitelistPortal() {
  const { publicKey, isConnected, signer } = useWallet();

  // Selected RWA Token Contract
  const [selectedToken, setSelectedToken] = useState<string>(DEFAULT_TESTNET_CONTRACTS.USTB_TOKEN);
  const [customTokenInput, setCustomTokenInput] = useState<string>('');

  // Form states to add to whitelist
  const [investorAddress, setInvestorAddress] = useState<string>('');
  const [investorTier, setInvestorTier] = useState<'TIER_1_ACCREDITED' | 'TIER_2_QIB' | 'TIER_3_SOVEREIGN'>('TIER_2_QIB');
  const [jurisdiction, setJurisdiction] = useState<string>('US');
  const [amlRefId, setAmlRefId] = useState<string>('AML-2026-9042');

  // Filter & Search states
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'AUTHORIZED' | 'REVOKED'>('ALL');

  // Verify Single Address State
  const [verifyAddressInput, setVerifyAddressInput] = useState<string>('');
  const [verifyResult, setVerifyResult] = useState<{ checked: boolean; isWhitelisted: boolean; address: string } | null>(null);
  const [isVerifying, setIsVerifying] = useState<boolean>(false);

  // Status & error banners
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lastTxHash, setLastTxHash] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Whitelisted investors state
  const [investors, setInvestors] = useState<WhitelistedInvestor[]>([
    {
      address: 'GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5',
      tier: 'TIER_3_SOVEREIGN',
      jurisdiction: 'US',
      isAuthorized: true,
      addedAt: Date.now() - 86400 * 30 * 1000,
      amlRefId: 'AML-US-TREAS-01',
    },
    {
      address: 'GCXMWCP6ZLLGZJMR54H4EIK7Q3DLYC2XAQJLLU2LMDQ44N7PZZR3B4GZ',
      tier: 'TIER_2_QIB',
      jurisdiction: 'EU',
      isAuthorized: true,
      addedAt: Date.now() - 86400 * 14 * 1000,
      amlRefId: 'AML-EU-PRIME-08',
    },
    {
      address: 'GDC57HYOAP4YGL6M732Y2LZZQJ4X3G2Y7K9L2M5N8Q1R4T7V9X2Z4B6D',
      tier: 'TIER_1_ACCREDITED',
      jurisdiction: 'SG',
      isAuthorized: true,
      addedAt: Date.now() - 86400 * 5 * 1000,
      amlRefId: 'AML-SG-ALPHA-19',
    },
    {
      address: 'GA2C5RFPE6GCKMY3US5PAB6UZLKIGAHWKXX2GIOVPYWKH27JYEGJWTP5',
      tier: 'TIER_1_ACCREDITED',
      jurisdiction: 'UK',
      isAuthorized: false,
      addedAt: Date.now() - 86400 * 45 * 1000,
      amlRefId: 'AML-UK-EXPIRED-04',
    },
  ]);

  const activeContract = customTokenInput.trim() || selectedToken;

  // Add to Whitelist
  const handleAddToWhitelist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!publicKey || !signer) {
      setErrorMsg('Please connect your Freighter wallet as compliance admin.');
      return;
    }

    const cleanAddress = investorAddress.trim();
    if (!cleanAddress.startsWith('G') || cleanAddress.length !== 56) {
      setErrorMsg('Invalid Stellar investor address. Must start with G and be 56 characters.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);
    setStatusMsg(`Simulating add_to_whitelist on Soroban token contract (${activeContract.slice(0, 8)}...)...`);
    setLastTxHash(null);

    try {
      const client = new RWAClient(activeContract);

      setStatusMsg('Requesting Freighter wallet compliance signature...');

      const result: ContractExecutionResult = await client.add_to_whitelist(
        {
          admin: publicKey,
          id: cleanAddress,
        },
        signer
      );

      if (result.status === 'SUCCESS') {
        setStatusMsg(`Investor successfully whitelisted on-chain.`);
        setLastTxHash(result.transactionHash);

        // Update local list
        const existingIdx = investors.findIndex((inv) => inv.address === cleanAddress);
        if (existingIdx >= 0) {
          const updated = [...investors];
          updated[existingIdx] = {
            ...updated[existingIdx],
            isAuthorized: true,
            tier: investorTier,
            jurisdiction,
            amlRefId,
          };
          setInvestors(updated);
        } else {
          setInvestors([
            {
              address: cleanAddress,
              tier: investorTier,
              jurisdiction,
              isAuthorized: true,
              addedAt: Date.now(),
              amlRefId,
            },
            ...investors,
          ]);
        }

        setTimeout(() => {
          setIsSubmitting(false);
          setStatusMsg(null);
          setInvestorAddress('');
        }, 2000);
      } else {
        setErrorMsg(result.error || 'Failed to whitelist address on-chain');
        setIsSubmitting(false);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setErrorMsg(msg);
      setIsSubmitting(false);
    }
  };

  // Remove from Whitelist
  const handleRemoveFromWhitelist = async (invAddress: string) => {
    if (!publicKey || !signer) {
      setErrorMsg('Please connect your Freighter wallet as compliance admin.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);
    setStatusMsg(`Revoking whitelist authorization for ${invAddress.slice(0, 8)}... on Soroban...`);
    setLastTxHash(null);

    try {
      const client = new RWAClient(activeContract);

      setStatusMsg('Requesting Freighter signature for compliance revocation...');
      const result = await client.remove_from_whitelist(
        {
          admin: publicKey,
          id: invAddress,
        },
        signer
      );

      if (result.status === 'SUCCESS') {
        setStatusMsg(`Investor authorization revoked on-chain.`);
        setLastTxHash(result.transactionHash);

        setInvestors(
          investors.map((inv) =>
            inv.address === invAddress ? { ...inv, isAuthorized: false } : inv
          )
        );

        setTimeout(() => {
          setIsSubmitting(false);
          setStatusMsg(null);
        }, 2000);
      } else {
        setErrorMsg(result.error || 'Failed to revoke whitelist status');
        setIsSubmitting(false);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setErrorMsg(msg);
      setIsSubmitting(false);
    }
  };

  // Quick verification query
  const handleCheckAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    const addr = verifyAddressInput.trim();
    if (!addr.startsWith('G')) {
      setErrorMsg('Please enter a valid Stellar public key (starts with G).');
      return;
    }

    setIsVerifying(true);
    setErrorMsg(null);

    try {
      const client = new RWAClient(activeContract);
      const isAuth = await client.is_whitelisted(addr);
      setVerifyResult({
        checked: true,
        isWhitelisted: isAuth,
        address: addr,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setErrorMsg(`Verification query failed: ${msg}`);
    } finally {
      setIsVerifying(false);
    }
  };

  // Filtered list
  const filteredInvestors = investors.filter((inv) => {
    if (statusFilter === 'AUTHORIZED' && !inv.isAuthorized) return false;
    if (statusFilter === 'REVOKED' && inv.isAuthorized) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        inv.address.toLowerCase().includes(q) ||
        inv.jurisdiction.toLowerCase().includes(q) ||
        inv.amlRefId.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const authorizedCount = investors.filter((i) => i.isAuthorized).length;

  return (
    <div className="space-y-6">
      {/* Contract Selector & Summary Stats */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Token Selection Box */}
        <div className="p-5 rounded-2xl glass-panel space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-gold-400">
            <Building className="w-4 h-4" />
            <span>Target RWA Token Contract</span>
          </div>
          <select
            value={selectedToken}
            onChange={(e) => {
              setSelectedToken(e.target.value);
              setCustomTokenInput('');
            }}
            className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-aegis-700 bg-aegis-850 text-white focus:outline-none focus:border-gold-500"
          >
            <option value={DEFAULT_TESTNET_CONTRACTS.USTB_TOKEN}>
              USTB - US Treasury 4-Week T-Bills
            </option>
            <option value={DEFAULT_TESTNET_CONTRACTS.CRE_TOKEN}>
              CRE - Manhattan Commercial Prime Fund
            </option>
            <option value="CUSTOM">Custom Soroban Contract ID...</option>
          </select>

          {selectedToken === 'CUSTOM' && (
            <input
              type="text"
              value={customTokenInput}
              onChange={(e) => setCustomTokenInput(e.target.value)}
              placeholder="C... Soroban Contract ID"
              className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-aegis-700 bg-aegis-850 text-white placeholder-aegis-500 focus:outline-none focus:border-gold-500"
            />
          )}

          <div className="text-[11px] font-mono text-aegis-400 truncate">
            Active ID: {activeContract}
          </div>
        </div>

        {/* Compliance Officer Info */}
        <div className="p-5 rounded-2xl glass-panel space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-gold-400">
            <ShieldCheck className="w-4 h-4" />
            <span>Compliance Officer Authority</span>
          </div>
          <div className="text-sm font-bold text-white">
            {publicKey ? (
              <span className="font-mono text-xs">{publicKey.slice(0, 12)}...{publicKey.slice(-8)}</span>
            ) : (
              <span className="text-aegis-400 text-xs">Wallet Disconnected</span>
            )}
          </div>
          <div className="flex items-center gap-2 text-[11px] text-emerald-400">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>Authorized for add_to_whitelist / remove_from_whitelist</span>
          </div>
        </div>

        {/* Whitelist Metrics */}
        <div className="p-5 rounded-2xl glass-panel grid grid-cols-2 gap-4 text-center">
          <div className="p-3 rounded-xl bg-aegis-900/80 border border-aegis-800">
            <span className="text-2xl font-black text-white">{authorizedCount}</span>
            <span className="text-[10px] text-aegis-400 block uppercase font-mono tracking-wider mt-0.5">
              Whitelisted
            </span>
          </div>
          <div className="p-3 rounded-xl bg-aegis-900/80 border border-aegis-800">
            <span className="text-2xl font-black text-rose-400">{investors.length - authorizedCount}</span>
            <span className="text-[10px] text-aegis-400 block uppercase font-mono tracking-wider mt-0.5">
              Revoked
            </span>
          </div>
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

      {/* Main Grid: Add to Whitelist Form + Quick Verifier */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Form: Add to Whitelist */}
        <div className="lg:col-span-2 p-6 rounded-2xl glass-panel">
          <div className="flex items-center gap-3 mb-6 pb-4 border-b border-aegis-800">
            <div className="p-2.5 rounded-xl bg-gold-500/10 text-gold-400 border border-gold-500/20">
              <UserCheck className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white tracking-tight">
                Grant Compliance Whitelist Access
              </h2>
              <p className="text-xs text-aegis-400">
                Executes <code className="text-gold-400 font-mono">add_to_whitelist</code> on the Soroban RWA contract
              </p>
            </div>
          </div>

          <form onSubmit={handleAddToWhitelist} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-aegis-300 mb-1">
                Investor Stellar Public Key (G...)
              </label>
              <input
                type="text"
                required
                value={investorAddress}
                onChange={(e) => setInvestorAddress(e.target.value)}
                placeholder="GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5"
                className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-aegis-700 bg-aegis-850 text-white placeholder-aegis-500 focus:outline-none focus:border-gold-500"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-aegis-300 mb-1">
                  KYC Investor Tier
                </label>
                <select
                  value={investorTier}
                  onChange={(e) => setInvestorTier(e.target.value as any)}
                  className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-aegis-700 bg-aegis-850 text-white focus:outline-none focus:border-gold-500"
                >
                  <option value="TIER_1_ACCREDITED">Tier 1: Accredited Individual</option>
                  <option value="TIER_2_QIB">Tier 2: Qualified Institutional (QIB)</option>
                  <option value="TIER_3_SOVEREIGN">Tier 3: Sovereign / Supranational</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-aegis-300 mb-1">
                  Jurisdiction Code
                </label>
                <input
                  type="text"
                  required
                  value={jurisdiction}
                  onChange={(e) => setJurisdiction(e.target.value.toUpperCase())}
                  placeholder="US, EU, UK, SG..."
                  className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-aegis-700 bg-aegis-850 text-white placeholder-aegis-500 focus:outline-none focus:border-gold-500 uppercase"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-aegis-300 mb-1">
                  AML Compliance Ref ID
                </label>
                <input
                  type="text"
                  required
                  value={amlRefId}
                  onChange={(e) => setAmlRefId(e.target.value)}
                  placeholder="AML-2026-XXXX"
                  className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-aegis-700 bg-aegis-850 text-white placeholder-aegis-500 focus:outline-none focus:border-gold-500"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting || !isConnected || !investorAddress}
              className="w-full py-2.5 text-xs font-bold rounded-xl bg-gradient-to-r from-gold-400 to-gold-500 hover:from-gold-300 hover:to-gold-400 text-black transition-all shadow-md disabled:opacity-50"
            >
              {isSubmitting ? 'Signing & Whitelisting on Soroban...' : 'Sign & Add to Compliance Whitelist'}
            </button>
          </form>
        </div>

        {/* Quick Whitelist Status Verifier */}
        <div className="p-6 rounded-2xl glass-panel space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-aegis-800">
            <Search className="w-4 h-4 text-gold-400" />
            <h3 className="text-sm font-bold text-white">Live Whitelist Query</h3>
          </div>

          <p className="text-xs text-aegis-400">
            Simulates <code className="text-gold-400 font-mono">authorized(address)</code> on Soroban to verify compliance in real-time.
          </p>

          <form onSubmit={handleCheckAddress} className="space-y-3">
            <input
              type="text"
              value={verifyAddressInput}
              onChange={(e) => setVerifyAddressInput(e.target.value)}
              placeholder="Paste G... address"
              className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-aegis-700 bg-aegis-850 text-white placeholder-aegis-500 focus:outline-none focus:border-gold-500"
            />
            <button
              type="submit"
              disabled={isVerifying || !verifyAddressInput}
              className="w-full py-2 text-xs font-bold rounded-lg bg-aegis-800 hover:bg-aegis-750 text-gold-400 border border-gold-500/30 transition-all disabled:opacity-50"
            >
              {isVerifying ? 'Querying Soroban...' : 'Check Status'}
            </button>
          </form>

          {verifyResult && (
            <div
              className={`p-3 rounded-xl border text-xs space-y-1 ${
                verifyResult.isWhitelisted
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                  : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
              }`}
            >
              <div className="flex items-center gap-1.5 font-bold">
                {verifyResult.isWhitelisted ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-rose-400" />
                )}
                <span>
                  {verifyResult.isWhitelisted ? 'WHITELISTED / AUTHORIZED' : 'RESTRICTED / NOT WHITELISTED'}
                </span>
              </div>
              <p className="text-[11px] font-mono opacity-80 break-all">
                {verifyResult.address}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Whitelisted Investors Directory */}
      <div className="p-6 rounded-2xl glass-panel space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-aegis-800">
          <div>
            <h3 className="text-sm font-bold text-white">Whitelisted Investors Directory</h3>
            <p className="text-xs text-aegis-400">Institutional accounts authorized for secondary market trading</p>
          </div>

          <div className="flex items-center gap-3">
            {/* Search Input */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-aegis-500 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search address, jurisdiction, ref..."
                className="pl-8 pr-3 py-1.5 text-xs font-mono rounded-lg border border-aegis-700 bg-aegis-850 text-white placeholder-aegis-500 focus:outline-none focus:border-gold-500 w-56"
              />
            </div>

            {/* Status Filter */}
            <div className="flex items-center gap-1 p-0.5 rounded-lg bg-aegis-850 border border-aegis-700 text-xs">
              {(['ALL', 'AUTHORIZED', 'REVOKED'] as const).map((filter) => (
                <button
                  key={filter}
                  onClick={() => setStatusFilter(filter)}
                  className={`px-2.5 py-1 rounded text-[11px] font-bold transition-all ${
                    statusFilter === filter
                      ? 'bg-gold-500/20 text-gold-400 border border-gold-500/30'
                      : 'text-aegis-400 hover:text-white'
                  }`}
                >
                  {filter}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Directory Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-aegis-800 text-[11px] font-mono text-aegis-400 uppercase">
                <th className="py-3 px-4">Investor Address</th>
                <th className="py-3 px-4">KYC Tier</th>
                <th className="py-3 px-4">Jurisdiction</th>
                <th className="py-3 px-4">AML Ref ID</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-aegis-850">
              {filteredInvestors.map((inv) => (
                <tr key={inv.address} className="hover:bg-aegis-850/40 transition-colors">
                  <td className="py-3.5 px-4 font-mono font-medium text-white">
                    <span className="md:hidden">{inv.address.slice(0, 8)}...{inv.address.slice(-6)}</span>
                    <span className="hidden md:inline">{inv.address.slice(0, 16)}...{inv.address.slice(-10)}</span>
                  </td>
                  <td className="py-3.5 px-4 text-aegis-300 font-medium">
                    {inv.tier.replace('TIER_', 'Tier ').replace('_', ' ')}
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="px-2 py-0.5 text-[10px] font-mono font-bold rounded bg-aegis-800 text-aegis-200 border border-aegis-700">
                      {inv.jurisdiction}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 font-mono text-aegis-400 text-[11px]">
                    {inv.amlRefId}
                  </td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`px-2 py-0.5 text-[10px] font-mono font-bold rounded-full border ${
                        inv.isAuthorized
                          ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                          : 'bg-rose-500/10 border-rose-500/30 text-rose-400'
                      }`}
                    >
                      {inv.isAuthorized ? 'AUTHORIZED' : 'REVOKED'}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    {inv.isAuthorized ? (
                      <button
                        onClick={() => handleRemoveFromWhitelist(inv.address)}
                        disabled={isSubmitting || !isConnected}
                        className="flex items-center gap-1 ml-auto px-2.5 py-1 rounded text-[11px] font-bold text-rose-400 hover:text-white bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 transition-all disabled:opacity-50"
                      >
                        <UserX className="w-3 h-3" />
                        <span>Revoke</span>
                      </button>
                    ) : (
                      <button
                        onClick={() => {
                          setInvestorAddress(inv.address);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="flex items-center gap-1 ml-auto px-2.5 py-1 rounded text-[11px] font-bold text-gold-400 hover:text-white bg-gold-500/10 hover:bg-gold-500/20 border border-gold-500/30 transition-all"
                      >
                        <UserCheck className="w-3 h-3" />
                        <span>Re-Authorize</span>
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
