# XDR Encoders Reference

The AegisMint SDK provides comprehensive XDR (External Data Representation) encoding utilities for constructing Soroban contract arguments.

## Overview

Soroban contracts communicate using XDR-encoded `ScVal` types. The encoder utilities simplify the process of converting TypeScript values into the correct XDR format.

## Core Encoder Functions

### Address Encoding

#### `encodeAddress(address: string): xdr.ScVal`

Convert Stellar address string to ScVal.

**Parameters**:
- `address` - Stellar account ID (G...) or contract address (C...)

**Returns**: `xdr.ScVal` of type `scvAddress`

**Example**:
```typescript
import { encodeAddress } from '@aegismint/sdk';

const userAddress = encodeAddress('GABC...XYZ');
const contractAddress = encodeAddress('CABC...XYZ');
```

---

### Integer Encoding

#### `encodeU32(value: number): xdr.ScVal`

Encode unsigned 32-bit integer.

**Parameters**:
- `value` - Number (0 to 4,294,967,295)

**Returns**: `xdr.ScVal` of type `scvU32`

**Example**:
```typescript
import { encodeU32 } from '@aegismint/sdk';

const decimals = encodeU32(7);
const timeout = encodeU32(3600); // 1 hour in seconds
```

---

#### `encodeU64(value: bigint | string): xdr.ScVal`

Encode unsigned 64-bit integer.

**Parameters**:
- `value` - BigInt or string representation

**Returns**: `xdr.ScVal` of type `scvU64`

**Example**:
```typescript
import { encodeU64 } from '@aegismint/sdk';

const assetId = encodeU64(123n);
const timestamp = encodeU64('1704067200000');
```

---

#### `encodeI128(value: bigint | string): xdr.ScVal`

Encode signed 128-bit integer (used for token amounts).

**Parameters**:
- `value` - BigInt or string representation

**Returns**: `xdr.ScVal` of type `scvI128`

**Example**:
```typescript
import { encodeI128 } from '@aegismint/sdk';

const tokenAmount = encodeI128(1_000_0000000n); // 1000 tokens with 7 decimals
const price = encodeI128('50000000'); // $50 USDC (6 decimals)
```

**Note**: Always use `i128` for token amounts to match Soroban token standard.

---

### String & Symbol Encoding

#### `encodeString(value: string): xdr.ScVal`

Encode UTF-8 string.

**Parameters**:
- `value` - String (max 256 bytes)

**Returns**: `xdr.ScVal` of type `scvString`

**Example**:
```typescript
import { encodeString } from '@aegismint/sdk';

const tokenName = encodeString('US Treasury 4-Week T-Bill');
const symbol = encodeString('USTB');
```

---

#### `encodeSymbol(value: string): xdr.ScVal`

Encode symbol (identifier).

**Parameters**:
- `value` - Symbol string (max 32 chars, alphanumeric + underscore)

**Returns**: `xdr.ScVal` of type `scvSymbol`

**Example**:
```typescript
import { encodeSymbol } from '@aegismint/sdk';

const functionName = encodeSymbol('transfer');
const errorCode = encodeSymbol('InsufficientBalance');
```

**Note**: Symbols are used for function names, enum variants, and error codes.

---

### Bytes Encoding

#### `encodeBytes(value: Buffer | Uint8Array): xdr.ScVal`

Encode binary data.

**Parameters**:
- `value` - Buffer or Uint8Array

**Returns**: `xdr.ScVal` of type `scvBytes`

**Example**:
```typescript
import { encodeBytes } from '@aegismint/sdk';

const salt = encodeBytes(Buffer.from('deadbeef'.repeat(8), 'hex')); // 32 bytes
const wasmHash = encodeBytes(Buffer.from(hashString, 'hex'));
```

---

#### `encodeBytesN(value: Buffer | Uint8Array, length: number): xdr.ScVal`

Encode fixed-length binary data.

**Parameters**:
- `value` - Buffer or Uint8Array
- `length` - Expected byte length

**Returns**: `xdr.ScVal` of type `scvBytes` with length validation

**Example**:
```typescript
import { encodeBytesN } from '@aegismint/sdk';

const salt32 = encodeBytesN(saltBuffer, 32);
const hash = encodeBytesN(hashBuffer, 32);
```

**Throws**: Error if `value.length !== length`

---

### Boolean Encoding

#### `encodeBool(value: boolean): xdr.ScVal`

Encode boolean value.

**Parameters**:
- `value` - true or false

**Returns**: `xdr.ScVal` of type `scvBool`

**Example**:
```typescript
import { encodeBool } from '@aegismint/sdk';

const whitelistStatus = encodeBool(true);
const isPaused = encodeBool(false);
```

---

### Collection Encoding

#### `encodeVec(values: xdr.ScVal[]): xdr.ScVal`

Encode vector (array) of ScVals.

**Parameters**:
- `values` - Array of pre-encoded `xdr.ScVal` elements

**Returns**: `xdr.ScVal` of type `scvVec`

**Example**:
```typescript
import { encodeVec, encodeAddress, encodeI128 } from '@aegismint/sdk';

// Batch transfer recipients
const recipients = encodeVec([
  encodeAddress('GABC...'),
  encodeAddress('GDEF...'),
  encodeAddress('GHIJ...')
]);

// Token amounts array
const amounts = encodeVec([
  encodeI128(1000n),
  encodeI128(2000n),
  encodeI128(3000n)
]);
```

---

#### `encodeMap(entries: [xdr.ScVal, xdr.ScVal][]): xdr.ScVal`

Encode map (dictionary) of key-value pairs.

**Parameters**:
- `entries` - Array of `[key, value]` tuples (both pre-encoded)

**Returns**: `xdr.ScVal` of type `scvMap`

**Example**:
```typescript
import { encodeMap, encodeAddress, encodeI128, encodeString } from '@aegismint/sdk';

// Allocation mapping: address -> amount
const allocations = encodeMap([
  [encodeAddress('GABC...'), encodeI128(5000n)],
  [encodeAddress('GDEF...'), encodeI128(3000n)]
]);

// Metadata mapping
const metadata = encodeMap([
  [encodeString('issuer'), encodeString('AegisMint Labs')],
  [encodeString('jurisdiction'), encodeString('US')]
]);
```

---

## XdrEncoder Class

The `XdrEncoder` class provides a fluent API for building contract invocations.

### Constructor

```typescript
class XdrEncoder {
  constructor(
    rpcUrl: string,
    networkPassphrase: string,
    contractId: string,
    sourceAccount: string
  )
}
```

**Parameters**:
- `rpcUrl` - Soroban RPC endpoint URL
- `networkPassphrase` - Network passphrase (testnet/mainnet)
- `contractId` - Target contract address
- `sourceAccount` - Invoker's Stellar address

---

### Methods

#### `buildInvocation(functionName: string, args: xdr.ScVal[])`

Build unsigned transaction XDR for contract invocation.

**Parameters**:
- `functionName` - Contract function to call
- `args` - Encoded function arguments

**Returns**: `Promise<string>` - Base64-encoded unsigned transaction XDR

**Example**:
```typescript
import { XdrEncoder, encodeAddress, encodeI128 } from '@aegismint/sdk';

const encoder = new XdrEncoder(
  'https://soroban-testnet.stellar.org',
  'Test SDF Network ; September 2015',
  'CABC...TOKEN',
  'GABC...USER'
);

const xdr = await encoder.buildInvocation('transfer', [
  encodeAddress('GABC...FROM'),
  encodeAddress('GDEF...TO'),
  encodeI128(1000_0000000n)
]);

// Sign with Freighter
const signedXdr = await freighter.signTransaction(xdr, { networkPassphrase });
```

---

## Practical Examples

### Deploy RWA Token

```typescript
import { 
  XdrEncoder, 
  encodeAddress, 
  encodeBytesN, 
  encodeString, 
  encodeU32, 
  encodeI128 
} from '@aegismint/sdk';

const encoder = new XdrEncoder(
  rpcUrl,
  networkPassphrase,
  FACTORY_CONTRACT_ID,
  deployerAddress
);

const salt = crypto.randomBytes(32);

const xdr = await encoder.buildInvocation('deploy_rwa_token', [
  encodeAddress(deployerAddress),
  encodeBytesN(salt, 32),
  encodeAddress(tokenAdmin),
  encodeString('Commercial Real Estate Fund'),
  encodeString('CRE'),
  encodeU32(7),
  encodeI128(10_000_000_0000000n)
]);
```

---

### Create Escrow Order

```typescript
import { 
  XdrEncoder, 
  encodeAddress, 
  encodeI128, 
  encodeU64 
} from '@aegismint/sdk';

const encoder = new XdrEncoder(
  rpcUrl,
  networkPassphrase,
  ESCROW_CONTRACT_ID,
  sellerAddress
);

const timeoutSeconds = 86400; // 24 hours
const currentTime = Math.floor(Date.now() / 1000);

const xdr = await encoder.buildInvocation('create_escrow', [
  encodeAddress(sellerAddress),
  encodeAddress(rwaTokenAddress),
  encodeI128(100_0000000n), // 100 tokens
  encodeI128(5000_000000n),  // $5000 USDC
  encodeU64(BigInt(currentTime + timeoutSeconds))
]);
```

---

### Batch Whitelist Update

```typescript
import { 
  XdrEncoder, 
  encodeAddress, 
  encodeVec, 
  encodeBool 
} from '@aegismint/sdk';

const encoder = new XdrEncoder(
  rpcUrl,
  networkPassphrase,
  TOKEN_CONTRACT_ID,
  adminAddress
);

const investorAddresses = [
  'GABC...INVESTOR1',
  'GDEF...INVESTOR2',
  'GHIJ...INVESTOR3'
];

// Note: Requires custom batch_whitelist function
const xdr = await encoder.buildInvocation('batch_whitelist', [
  encodeAddress(adminAddress),
  encodeVec(investorAddresses.map(encodeAddress)),
  encodeBool(true)
]);
```

---

## Type Reference

### Common Amount Conversions

```typescript
// User inputs display amount: 1000.50 tokens (7 decimals)
const displayAmount = 1000.50;
const decimals = 7;
const rawAmount = BigInt(Math.floor(displayAmount * 10 ** decimals));
const encoded = encodeI128(rawAmount); // 10005000000

// Decode from contract response
const rawBalance = BigInt(balanceScVal.i128().toString());
const displayBalance = Number(rawBalance) / (10 ** decimals);
```

---

### Address Validation

```typescript
import { StrKey } from '@stellar/stellar-sdk';

function isValidAddress(address: string): boolean {
  try {
    return StrKey.isValidEd25519PublicKey(address) || 
           StrKey.isValidContract(address);
  } catch {
    return false;
  }
}
```

---

## Error Handling

```typescript
try {
  const xdr = await encoder.buildInvocation('transfer', args);
} catch (error) {
  if (error.message.includes('insufficient balance')) {
    // Handle insufficient funds
  } else if (error.message.includes('not whitelisted')) {
    // Handle compliance error
  } else {
    // Generic error
    console.error('Transaction build failed:', error);
  }
}
```

---

## Best Practices

1. **Always use BigInt for amounts**: Prevents JavaScript floating-point precision issues
2. **Validate addresses before encoding**: Check with `StrKey` utilities
3. **Use correct integer types**: u32 for counts, i128 for tokens, u64 for timestamps
4. **Cache encoder instances**: Reuse for multiple invocations to same contract
5. **Handle encoding errors**: Wrap in try-catch for user input validation

---

## Next Steps

- [Client Overview](client.md) - Full RPC client usage
- [Asset Factory Client](factory-client.md) - High-level factory wrapper
- [RWA Token Client](token-client.md) - Token interaction helpers
- [Integration Guide](../guides/wallet-integration.md) - Complete wallet flow
