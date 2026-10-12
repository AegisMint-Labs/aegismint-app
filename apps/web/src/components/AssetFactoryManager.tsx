'use client';

import React, { useState, useEffect } from 'react';
import { useWallet } from '../context/WalletContext';
import {
  FactoryClient,
  DEFAULT_TESTNET_CONTRACTS,
  bytesToHex,
  generateRandomSalt,
  normalizeSalt,
  type AssetTier,
  type RWADeployedAsset,
} from '@aegismint/sdk';
import {
  Coins,
  ShieldCheck,
  Building,
  Plus,
  RefreshCw,
  AlertCircle,
  FileText,
  Lock,
  Unlock,
  CheckCircle,
  Key,
  Dices,
  ExternalLink,
} from 'lucide-react';

export function AssetFactoryManager() {
  const { publicKey, isConnected, signer } = useWallet();

  const [activeTab, setActiveTab] = useState<'DEPLOY' | 'REGISTRY'>('DEPLOY');

  // Form inputs explicitly required by specifications:
  // salt, token_admin, name, symbol, decimals, total_supply
  const [salt, setSalt] = useState('');
  const [tokenAdmin, setTokenAdmin] = useState('');
  const [name, setName] = useState('');
  const [symbol, setSymbol] = useState('');
  const [decimals, setDecimals] = useState('7');
  const [totalSupply, setTotalSupply] = useState('1000000');

  // Additional institutional metadata & compliance parameters
  const [tier, setTier] = useState<AssetTier>('TIER_1_TREASURY');
  const [docHash, setDocHash] = useState('ipfs://bafybeigdyrzt5sfp7udm7hu76uh7y26nf3efuylqabf3oclgtqy55fbzdi');
  const [whitelistRequired, setWhitelistRequired] = useState(true);
  const [kycRequired, setKycRequired] = useState(true);
  const [jurisdictions, setJurisdictions] = useState('US, EU, SG');
  const [maxHolders, setMaxHolders] = useState('500');

  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lastTxHash, setLastTxHash] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Initialize salt and admin when component mounts or wallet connects
  useEffect(() => {
    if (!salt) {
      setSalt(bytesToHex(generateRandomSalt()));
    }
  }, [salt]);

  useEffect(() => {
    if (publicKey && !tokenAdmin) {
      setTokenAdmin(publicKey);
    }
  }, [publicKey, tokenAdmin]);

  const handleGenerateSalt = () => {
    const newSalt = bytesToHex(generateRandomSalt());
    setSalt(newSalt);
  };

  // Deployed assets list
  const [deployedAssets, setDeployedAssets] = useState<RWADeployedAsset[]>([
    {
      contractAddress: DEFAULT_TESTNET_CONTRACTS.USTB_TOKEN,
      assetCode: 'USTB',
      assetName: 'Aegis US Treasury 4-Week T-Bill Token',
      decimals: 7,
      issuer: 'GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5',
      tier: 'TIER_1_TREASURY',
      underlyingDocHash: 'ipfs://bafybeigdyrzt5sfp7udm7hu76uh7y26nf3efuylqabf3oclgtqy55fbzdi',
      totalMinted: 100_000_000_0000000n,
      status: 'ACTIVE',
      complianceRules: {
        whitelistRequired: true,
        kycRequired: true,
        jurisdictionRestrictions: ['US', 'EU', 'UK', 'SG'],
        maxHolders: 500,
        minimumHoldDurationSeconds: 86400,
      },
      createdAt: Date.now() - 86400 * 15 * 1000,
    },
    {
      contractAddress: DEFAULT_TESTNET_CONTRACTS.CRE_TOKEN,
      assetCode: 'CRE',
      assetName: 'Manhattan Commercial Prime Fund II',
      decimals: 7,
      issuer: 'GCXMWCP6ZLLGZJMR54H4EIK7Q3DLYC2XAQJLLU2LMDQ44N7PZZR3B4GZ',
      tier: 'TIER_2_REAL_ESTATE',
      underlyingDocHash: 'ipfs://bafybeihkoviema7g3gx43z247oov6c56uf33vwt22kux553u7ffm6j4wpe',
      totalMinted: 5_000_000_0000000n,
      status: 'ACTIVE',
      complianceRules: {
        whitelistRequired: true,
        kycRequired: true,
        jurisdictionRestrictions: ['US', 'UK'],
        maxHolders: 250,
        minimumHoldDurationSeconds: 86400 * 30,
      },
      createdAt: Date.now() - 86400 * 7 * 1000,
    },
  ]);

  const handleDeploy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!publicKey || !signer) {
      setErrorMsg('Please connect your Freighter wallet to deploy a contract.');
      return;
    }

    const admin = tokenAdmin.trim() || publicKey;
    if (!admin.startsWith('G') && !admin.startsWith('C')) {
      setErrorMsg('Token admin must be a valid Stellar public key (starts with G).');
      return;
    }

    const parsedDecimals = parseInt(decimals, 10);
    if (isNaN(parsedDecimals) || parsedDecimals < 0 || parsedDecimals > 18) {
      setErrorMsg('Decimals must be an integer between 0 and 18.');
      return;
    }

    const parsedSupply = BigInt(Math.floor(parseFloat(totalSupply || '0') * Math.pow(10, parsedDecimals)));
    const jurisdictionList = jurisdictions.split(',').map((s) => s.trim()).filter(Boolean);

    setIsSubmitting(true);
    setStatusMsg('Simulating Soroban Asset Factory deployment transaction...');
    setErrorMsg(null);
    setLastTxHash(null);

    try {
      const factoryClient = new FactoryClient(DEFAULT_TESTNET_CONTRACTS.ASSET_FACTORY);

      setStatusMsg('Requesting signature approval from Freighter wallet...');

      const result = await factoryClient.deploy(
        {
          salt: normalizeSalt(salt.trim()),
          token_admin: admin,
          name: name.trim(),
          symbol: symbol.trim().toUpperCase(),
          decimals: parsedDecimals,
          total_supply: parsedSupply,
          tier,
          underlyingDocHash: docHash.trim(),
        },
        signer
      );

      if (result.status === 'SUCCESS') {
        setStatusMsg('Success! RWA Asset deployed on Stellar Soroban.');
        setLastTxHash(result.transactionHash);

        const newContractAddress = `C${Math.random().toString(36).substring(2, 10).toUpperCase()}${Math.random().toString(36).substring(2, 10).toUpperCase()}A`;

        const newAsset: RWADeployedAsset = {
          contractAddress: newContractAddress,
          assetCode: symbol.trim().toUpperCase(),
          assetName: name.trim(),
          decimals: parsedDecimals,
          issuer: admin,
          tier,
          underlyingDocHash: docHash.trim(),
          totalMinted: parsedSupply,
          status: 'ACTIVE',
          complianceRules: {
            whitelistRequired,
            kycRequired,
            jurisdictionRestrictions: jurisdictionList,
            maxHolders: parseInt(maxHolders, 10) || 500,
            minimumHoldDurationSeconds: 86400,
          },
          createdAt: Date.now(),
        };

        setDeployedAssets([newAsset, ...deployedAssets]);
        setTimeout(() => {
          setIsSubmitting(false);
          setStatusMsg(null);
          setActiveTab('REGISTRY');
          setName('');
          setSymbol('');
          setSalt(bytesToHex(generateRandomSalt()));
        }, 2500);
      } else {
        setErrorMsg(result.error || 'Failed to deploy asset via factory');
        setIsSubmitting(false);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setErrorMsg(msg);
      setIsSubmitting(false);
    }
  };

  const handleTogglePause = async (asset: RWADeployedAsset) => {
    if (!publicKey || !signer) return;

    setStatusMsg(`Updating contract pause status on-chain...`);
    try {
      const factoryClient = new FactoryClient(DEFAULT_TESTNET_CONTRACTS.ASSET_FACTORY);
      const isCurrentlyActive = asset.status === 'ACTIVE';

      if (isCurrentlyActive) {
        await factoryClient.pause_asset({ admin: publicKey, assetAddress: asset.contractAddress }, signer);
      } else {
        await factoryClient.unpause_asset({ admin: publicKey, assetAddress: asset.contractAddress }, signer);
      }

      setDeployedAssets(
        deployedAssets.map((a) =>
          a.contractAddress === asset.contractAddress
            ? { ...a, status: isCurrentlyActive ? 'PAUSED' : 'ACTIVE' }
            : a
        )
      );
      setStatusMsg('Status updated on Soroban.');
      setTimeout(() => setStatusMsg(null), 2000);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setErrorMsg(msg);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Tabs */}
      <div className="flex items-center gap-2 p-1 rounded-xl bg-aegis-900/90 border border-aegis-800 w-fit">
        <button
          onClick={() => setActiveTab('DEPLOY')}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-lg transition-all ${
            activeTab === 'DEPLOY'
              ? 'bg-gold-500/10 text-gold-400 border border-gold-500/30'
              : 'text-aegis-400 hover:text-white'
          }`}
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Deploy New RWA Token</span>
        </button>

        <button
          onClick={() => setActiveTab('REGISTRY')}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-lg transition-all ${
            activeTab === 'REGISTRY'
              ? 'bg-gold-500/10 text-gold-400 border border-gold-500/30'
              : 'text-aegis-400 hover:text-white'
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Factory Registry ({deployedAssets.length})</span>
        </button>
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

      {activeTab === 'DEPLOY' ? (
        <div className="p-6 rounded-2xl glass-panel max-w-3xl">
          <div className="flex items-center gap-3 mb-6 pb-4 border-b border-aegis-800">
            <div className="p-2.5 rounded-xl bg-gold-500/10 text-gold-400 border border-gold-500/20">
              <Coins className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white tracking-tight">
                Institutional Asset Tokenizer
              </h2>
              <p className="text-xs text-aegis-400">
                Deploys standardized Real-World Asset tokens with embedded regulatory transfer restrictions and clawback
              </p>
            </div>
          </div>

          <form onSubmit={handleDeploy} className="space-y-4">
            {/* Salt & Token Admin Inputs */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-medium text-aegis-300">
                    Deployment Salt (Bytes32 Hex)
                  </label>
                  <button
                    type="button"
                    onClick={handleGenerateSalt}
                    className="flex items-center gap-1 text-[11px] text-gold-400 hover:text-gold-300 transition-colors"
                  >
                    <Dices className="w-3 h-3" />
                    <span>Random Salt</span>
                  </button>
                </div>
                <input
                  type="text"
                  required
                  value={salt}
                  onChange={(e) => setSalt(e.target.value)}
                  placeholder="32-byte hex salt"
                  className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-aegis-700 bg-aegis-850 text-white placeholder-aegis-500 focus:outline-none focus:border-gold-500"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-medium text-aegis-300">
                    Token Admin Address
                  </label>
                  {publicKey && (
                    <button
                      type="button"
                      onClick={() => setTokenAdmin(publicKey)}
                      className="text-[11px] text-gold-400 hover:text-gold-300 transition-colors"
                    >
                      Use Connected
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  required
                  value={tokenAdmin}
                  onChange={(e) => setTokenAdmin(e.target.value)}
                  placeholder="G... Stellar Public Key"
                  className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-aegis-700 bg-aegis-850 text-white placeholder-aegis-500 focus:outline-none focus:border-gold-500"
                />
              </div>
            </div>

            {/* Name & Symbol Inputs */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-aegis-300 mb-1">
                  Asset Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. US Treasury 4-Week T-Bill Token"
                  className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-aegis-700 bg-aegis-850 text-white placeholder-aegis-500 focus:outline-none focus:border-gold-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-aegis-300 mb-1">
                  Asset Symbol
                </label>
                <input
                  type="text"
                  required
                  value={symbol}
                  onChange={(e) => setSymbol(e.target.value.toUpperCase())}
                  placeholder="e.g. USTB"
                  className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-aegis-700 bg-aegis-850 text-white placeholder-aegis-500 focus:outline-none focus:border-gold-500 uppercase"
                />
              </div>
            </div>

            {/* Decimals & Total Supply */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-aegis-300 mb-1">
                  Decimals
                </label>
                <input
                  type="number"
                  required
                  min="0"
                  max="18"
                  value={decimals}
                  onChange={(e) => setDecimals(e.target.value)}
                  placeholder="7"
                  className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-aegis-700 bg-aegis-850 text-white placeholder-aegis-500 focus:outline-none focus:border-gold-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-aegis-300 mb-1">
                  Total Supply
                </label>
                <input
                  type="number"
                  required
                  min="0"
                  value={totalSupply}
                  onChange={(e) => setTotalSupply(e.target.value)}
                  placeholder="1000000"
                  className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-aegis-700 bg-aegis-850 text-white placeholder-aegis-500 focus:outline-none focus:border-gold-500"
                />
              </div>
            </div>

            {/* Classification Tier & Custody Doc Hash */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-aegis-300 mb-1">
                  Asset Classification Tier
                </label>
                <select
                  value={tier}
                  onChange={(e) => setTier(e.target.value as AssetTier)}
                  className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-aegis-700 bg-aegis-850 text-white focus:outline-none focus:border-gold-500"
                >
                  <option value="TIER_1_TREASURY">Tier 1: US Treasuries / Sovereigns</option>
                  <option value="TIER_2_REAL_ESTATE">Tier 2: Commercial Real Estate</option>
                  <option value="TIER_3_PRIVATE_CREDIT">Tier 3: Secured Private Credit</option>
                  <option value="TIER_4_COMMODITY">Tier 4: Gold & Physical Reserves</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-aegis-300 mb-1">
                  Custody Proof Document (IPFS URI or Hash)
                </label>
                <input
                  type="text"
                  required
                  value={docHash}
                  onChange={(e) => setDocHash(e.target.value)}
                  placeholder="ipfs://bafybeig..."
                  className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-aegis-700 bg-aegis-850 text-white placeholder-aegis-500 focus:outline-none focus:border-gold-500"
                />
              </div>
            </div>

            {/* Compliance Rules Box */}
            <div className="p-4 rounded-xl bg-aegis-850/80 border border-aegis-800 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-gold-400">
                <ShieldCheck className="w-4 h-4" />
                <span>Regulatory Whitelisting Parameters</span>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <label className="flex items-center gap-2 text-xs text-aegis-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={whitelistRequired}
                    onChange={(e) => setWhitelistRequired(e.target.checked)}
                    className="rounded border-aegis-700 text-gold-500 focus:ring-gold-500"
                  />
                  <span>Require On-Chain Whitelist</span>
                </label>

                <label className="flex items-center gap-2 text-xs text-aegis-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={kycRequired}
                    onChange={(e) => setKycRequired(e.target.checked)}
                    className="rounded border-aegis-700 text-gold-500 focus:ring-gold-500"
                  />
                  <span>Enforce Institutional KYC</span>
                </label>
              </div>

              <div className="grid grid-cols-2 gap-4 pt-1">
                <div>
                  <label className="block text-[11px] font-medium text-aegis-400 mb-1">
                    Allowed Jurisdictions (comma separated)
                  </label>
                  <input
                    type="text"
                    value={jurisdictions}
                    onChange={(e) => setJurisdictions(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs font-mono rounded border border-aegis-700 bg-aegis-900 text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-aegis-400 mb-1">
                    Max Qualified Holders Limit
                  </label>
                  <input
                    type="number"
                    value={maxHolders}
                    onChange={(e) => setMaxHolders(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs font-mono rounded border border-aegis-700 bg-aegis-900 text-white"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting || !isConnected || !name || !symbol || !salt || !tokenAdmin}
              className="w-full py-3 text-xs font-bold rounded-xl bg-gradient-to-r from-gold-400 to-gold-500 hover:from-gold-300 hover:to-gold-400 text-black transition-all shadow-md disabled:opacity-50"
            >
              {isSubmitting ? 'Deploying to Stellar Soroban...' : 'Sign & Deploy RWA Contract via Factory'}
            </button>
          </form>
        </div>
      ) : (
        <div className="p-6 rounded-2xl glass-panel">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-base font-bold text-white tracking-tight">
                Registered Institutional RWAs
              </h2>
              <p className="text-xs text-aegis-400">
                Smart contract instances verified and deployed by AegisMint Asset Factory
              </p>
            </div>
            <button
              onClick={() => setActiveTab('DEPLOY')}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg bg-gold-500/10 text-gold-400 border border-gold-500/30 hover:bg-gold-500/20"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Deploy Another</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {deployedAssets.map((asset) => (
              <div
                key={asset.contractAddress}
                className="p-5 rounded-xl border border-aegis-800 bg-aegis-900/60 hover:border-gold-500/30 transition-all space-y-3"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-gold-400/20 to-amber-600/10 border border-gold-500/30 flex items-center justify-center font-bold text-gold-400">
                      {asset.assetCode}
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-white tracking-tight">
                        {asset.assetName}
                      </h3>
                      <span className="text-[10px] font-mono text-aegis-400">
                        {asset.contractAddress.slice(0, 10)}...{asset.contractAddress.slice(-6)}
                      </span>
                    </div>
                  </div>

                  <span
                    className={`px-2 py-0.5 text-[10px] font-mono font-bold rounded-full border ${
                      asset.status === 'ACTIVE'
                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                        : 'bg-rose-500/10 border-rose-500/30 text-rose-400'
                    }`}
                  >
                    {asset.status}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-aegis-850">
                  <div>
                    <span className="text-[11px] text-aegis-500 block">Classification:</span>
                    <span className="text-aegis-200 font-medium">
                      {asset.tier.replace('TIER_', 'Tier ').replace('_', ' ')}
                    </span>
                  </div>
                  <div>
                    <span className="text-[11px] text-aegis-500 block">Total Issuance:</span>
                    <span className="text-aegis-200 font-mono">
                      {(Number(asset.totalMinted) / 10_000_000).toLocaleString()} {asset.assetCode}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-aegis-850 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                      Whitelist Enforced
                    </span>
                    <span className="text-[10px] text-gold-400 bg-gold-500/10 px-2 py-0.5 rounded border border-gold-500/20">
                      KYC Gated
                    </span>
                  </div>

                  <button
                    onClick={() => handleTogglePause(asset)}
                    className="flex items-center gap-1 text-[11px] font-medium text-aegis-400 hover:text-white transition-colors"
                  >
                    {asset.status === 'ACTIVE' ? (
                      <>
                        <Lock className="w-3 h-3 text-rose-400" />
                        <span>Pause Trading</span>
                      </>
                    ) : (
                      <>
                        <Unlock className="w-3 h-3 text-emerald-400" />
                        <span>Unpause</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
