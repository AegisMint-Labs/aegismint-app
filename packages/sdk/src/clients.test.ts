import test from 'node:test';
import assert from 'node:assert/strict';
import { Keypair, StrKey } from '@stellar/stellar-sdk';
import {
  FactoryClient,
  AssetFactoryClient,
  RWAClient,
  RWATokenClient,
  EscrowClient,
  MarketplaceEscrowClient,
  ServerSorobanTxService,
  normalizeSalt,
  generateRandomSalt,
  hexToBytes,
  bytesToHex,
} from './index.js';

test('SDK Clients: Client initialization and aliases', () => {
  const dummyHash = Buffer.alloc(32, 5);
  const contractId = StrKey.encodeContract(dummyHash);

  const factory = new FactoryClient(contractId);
  assert.equal(factory.contractAddress, contractId);
  assert.ok(factory instanceof AssetFactoryClient);

  const rwa = new RWAClient(contractId);
  assert.equal(rwa.contractAddress, contractId);
  assert.ok(rwa instanceof RWATokenClient);

  const escrow = new EscrowClient(contractId);
  assert.equal(escrow.contractAddress, contractId);
  assert.ok(escrow instanceof MarketplaceEscrowClient);
});

test('SDK Utils: Salt generation and normalization', () => {
  const randomSalt = generateRandomSalt();
  assert.equal(randomSalt.length, 32);

  const hex = bytesToHex(randomSalt);
  assert.equal(hex.length, 64);

  const parsed = hexToBytes(hex);
  assert.deepEqual(parsed, randomSalt);

  const normalizedFromHex = normalizeSalt(hex);
  assert.equal(normalizedFromHex.length, 32);
  assert.deepEqual(normalizedFromHex, randomSalt);

  const shortStr = normalizeSalt('my-unique-salt');
  assert.equal(shortStr.length, 32);
});

test('SDK Services: ServerSorobanTxService configuration', () => {
  const service = new ServerSorobanTxService();
  assert.ok(service);
  assert.equal(typeof service.buildTransaction, 'function');
  assert.equal(typeof service.submitSignedTransaction, 'function');
  assert.equal(typeof service.pollTransaction, 'function');
});
