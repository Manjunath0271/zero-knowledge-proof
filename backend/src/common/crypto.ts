import * as secp from '@noble/secp256k1';
import { createHash } from 'crypto';

export const CURVE_ORDER = BigInt(
  '0xfffffffffffffffffffffffffffffffebaaedce6af48a03bbfd25e8cd0364141',
);

// Modulo arithmetic supporting negative values
export function mod(value: bigint, order: bigint = CURVE_ORDER): bigint {
  const result = value % order;
  return result >= 0n ? result : result + order;
}

// Compute the Fiat-Shamir challenge hash: c = SHA256(ID || Y || T || Timestamp) mod n
export function computeChallenge(
  id: string,
  publicKeyHex: string,
  commitmentHex: string,
  timestamp: number,
): bigint {
  const message = `${id}:${publicKeyHex}:${commitmentHex}:${timestamp}`;
  const hash = createHash('sha256').update(message).digest('hex');
  return mod(BigInt(`0x${hash}`));
}

// Verify the Schnorr proof: T' = r * G + c * Y
export function verifyProof(
  id: string,
  publicKeyHex: string,
  challengeHex: string,
  responseHex: string,
  timestamp: number,
  maxAgeMs: number = 5 * 60 * 1000, // 5 minutes validity
): boolean {
  try {
    // Replay attack prevention: verify timestamp is within acceptable range
    const now = Date.now();
    if (Math.abs(now - timestamp) > maxAgeMs) {
      return false;
    }

    const c = BigInt(`0x${challengeHex}`);
    const r = BigInt(`0x${responseHex}`);

    const Y = secp.Point.fromHex(publicKeyHex);

    // Compute T' = r * G + c * Y
    const rG = secp.Point.BASE.multiply(r);
    const cY = Y.multiply(c);
    const T_prime = rG.add(cY);

    const tPrimeHex = T_prime.toHex(true);

    const c_prime = computeChallenge(id, publicKeyHex, tPrimeHex, timestamp);

    return c_prime === c;
  } catch (error) {
    return false;
  }
}

// Helper to generate a new ECC keypair
export function generateKeyPair(): { privateKey: string; publicKey: string } {
  const privBytes = secp.utils.randomSecretKey();
  const privHex = secp.etc.bytesToHex(privBytes);
  const pubPoint = secp.Point.BASE.multiply(BigInt(`0x${privHex}`));
  const pubHex = pubPoint.toHex(true);
  return { privateKey: privHex, publicKey: pubHex };
}
