import { generateKeyPair, verifyProof, mod, CURVE_ORDER } from './crypto';
import * as secp from '@noble/secp256k1';
import { createHash } from 'crypto';

describe('Schnorr NIZKP Cryptography Math', () => {
  it('should generate valid ECC key pairs', () => {
    const { privateKey, publicKey } = generateKeyPair();

    expect(privateKey).toHaveLength(64);
    expect(publicKey).toHaveLength(66); // compressed public key is 33 bytes (66 hex chars)

    // Reconstruct public key and check match
    const pKeyBig = BigInt(`0x${privateKey}`);
    const pubPoint = secp.Point.BASE.multiply(pKeyBig);
    expect(pubPoint.toHex(true)).toBe(publicKey);
  });

  it('should correctly execute modulo arithmetic support', () => {
    expect(mod(5n)).toBe(5n);
    expect(mod(CURVE_ORDER + 5n)).toBe(5n);
    expect(mod(-5n)).toBe(CURVE_ORDER - 5n);
  });

  it('should successfully verify valid generated proofs', () => {
    const email = 'test@example.com';
    const { privateKey, publicKey } = generateKeyPair();

    // Replicate client proof generation steps
    const timestamp = Date.now();
    const v = BigInt(
      '0x1234567890123456789012345678901234567890123456789012345678901234',
    );
    const T = secp.Point.BASE.multiply(v);
    const tHex = T.toHex(true);

    const message = `${email}:${publicKey}:${tHex}:${timestamp}`;
    const hashHex = createHash('sha256').update(message).digest('hex');
    const c = mod(BigInt(`0x${hashHex}`));

    const x = BigInt(`0x${privateKey}`);
    const r = mod(v - c * x);

    // Verify proof
    const isValid = verifyProof(
      email,
      publicKey,
      c.toString(16),
      r.toString(16),
      timestamp,
    );

    expect(isValid).toBe(true);
  });

  it('should reject invalid or forged proofs', () => {
    const email = 'test@example.com';
    const { privateKey, publicKey } = generateKeyPair();

    const timestamp = Date.now();
    const v = 9999n;
    const T = secp.Point.BASE.multiply(v);

    const message = `${email}:${publicKey}:${T.toHex(true)}:${timestamp}`;
    const hashHex = createHash('sha256').update(message).digest('hex');
    const c = mod(BigInt(`0x${hashHex}`));
    const x = BigInt(`0x${privateKey}`);

    // Forged response
    const forgedR = 123456n;

    const isValid = verifyProof(
      email,
      publicKey,
      c.toString(16),
      forgedR.toString(16),
      timestamp,
    );

    expect(isValid).toBe(false);
  });

  it('should reject expired proofs', () => {
    const email = 'test@example.com';
    const { privateKey, publicKey } = generateKeyPair();

    // Timestamp is 10 minutes in the past
    const expiredTimestamp = Date.now() - 10 * 60 * 1000;
    const v = 9999n;
    const T = secp.Point.BASE.multiply(v);

    const message = `${email}:${publicKey}:${T.toHex(true)}:${expiredTimestamp}`;
    const hashHex = createHash('sha256').update(message).digest('hex');
    const c = mod(BigInt(`0x${hashHex}`));
    const x = BigInt(`0x${privateKey}`);
    const r = mod(v - c * x);

    const isValid = verifyProof(
      email,
      publicKey,
      c.toString(16),
      r.toString(16),
      expiredTimestamp,
    );

    expect(isValid).toBe(false);
  });
});
