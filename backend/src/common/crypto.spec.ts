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

  describe('Known-Answer Tests (KATs)', () => {
    const xHex = '0101010101010101010101010101010101010101010101010101010101010101';
    const vHex = '0202020202020202020202020202020202020202020202020202020202020202';
    const email = 'kat-user@example.com';
    const timestamp = 1700000000000;

    // Hardcoded precomputed values
    const expectedYHex = '031b84c5567b126440995d3ed5aaba0565d71e1834604819ff9c17f5e9d5dd078f';
    const expectedTHex = '024d4b6cd1361032ca9bd2aeb9d900aa4d45d9ead80ac9423374c451a7254d0766';
    const expectedChallengeHex = 'd9ab76e7e63bce7d04dffad11ce79034913c8ed849e5a7ca776773cad6385182';
    const expectedResponseHex = 'a195e17a103afc08926542a069158e83befe19d30c55890f71096508f2ca9ee4';

    it('should generate the expected public key from the known private key', () => {
      const pKeyBig = BigInt(`0x${xHex}`);
      const pubPoint = secp.Point.BASE.multiply(pKeyBig);
      expect(pubPoint.toHex(true)).toBe(expectedYHex);
    });

    it('should generate the expected commitment point T from the known nonce v', () => {
      const vBig = BigInt(`0x${vHex}`);
      const T = secp.Point.BASE.multiply(vBig);
      expect(T.toHex(true)).toBe(expectedTHex);
    });

    it('should compute the expected challenge hash c', () => {
      const message = `${email}:${expectedYHex}:${expectedTHex}:${timestamp}`;
      const hashHex = createHash('sha256').update(message).digest('hex');
      const c = mod(BigInt(`0x${hashHex}`));
      expect(c.toString(16)).toBe(expectedChallengeHex);
    });

    it('should compute the expected response scalar r', () => {
      const vBig = BigInt(`0x${vHex}`);
      const cBig = BigInt(`0x${expectedChallengeHex}`);
      const xBig = BigInt(`0x${xHex}`);
      const r = mod(vBig - cBig * xBig);
      expect(r.toString(16)).toBe(expectedResponseHex);
    });

    it('should successfully verify the precomputed KAT proof', () => {
      const isValid = verifyProof(
        email,
        expectedYHex,
        expectedChallengeHex,
        expectedResponseHex,
        timestamp,
        Infinity, // Allow infinite age for test vectors
      );
      expect(isValid).toBe(true);
    });
  });
});
