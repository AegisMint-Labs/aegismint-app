import {
  Address,
  nativeToScVal,
  scValToNative,
  xdr,
} from '@stellar/stellar-sdk';

/**
 * Re-export all core encoders and decoders from base encoders
 */
export * from '../encoders.js';

/**
 * Helper to convert a 32-byte hex string (or arbitrary hex) to a Uint8Array / Buffer
 */
export function hexToBytes(hex: string): Buffer {
  const cleanHex = hex.startsWith('0x') ? hex.slice(2) : hex;
  if (cleanHex.length % 2 !== 0) {
    throw new Error(`[hexToBytes] Invalid hex string with odd length: ${hex}`);
  }
  return Buffer.from(cleanHex, 'hex');
}

/**
 * Helper to convert Uint8Array / Buffer to hex string
 */
export function bytesToHex(bytes: Buffer | Uint8Array): string {
  return Buffer.from(bytes).toString('hex');
}

/**
 * Generates a random 32-byte salt as a Buffer
 */
export function generateRandomSalt(): Buffer {
  const bytes = new Uint8Array(32);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < 32; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return Buffer.from(bytes);
}

/**
 * Normalizes a salt parameter (string, hex, Buffer, or Uint8Array) into a 32-byte Buffer
 */
export function normalizeSalt(salt?: string | Buffer | Uint8Array): Buffer {
  if (!salt) {
    return generateRandomSalt();
  }
  if (Buffer.isBuffer(salt)) {
    return salt.length === 32 ? salt : Buffer.concat([salt, Buffer.alloc(32 - salt.length)]).subarray(0, 32);
  }
  if (salt instanceof Uint8Array) {
    const buf = Buffer.from(salt);
    return buf.length === 32 ? buf : Buffer.concat([buf, Buffer.alloc(32 - buf.length)]).subarray(0, 32);
  }
  if (typeof salt === 'string') {
    const clean = salt.trim();
    if (/^[0-9a-fA-F]{64}$/.test(clean)) {
      return hexToBytes(clean);
    }
    const buf = Buffer.from(clean, 'utf-8');
    if (buf.length >= 32) return buf.subarray(0, 32);
    return Buffer.concat([buf, Buffer.alloc(32 - buf.length)]);
  }
  return generateRandomSalt();
}
