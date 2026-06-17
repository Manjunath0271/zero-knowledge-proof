import * as secp from '@noble/secp256k1';

export const CURVE_ORDER = BigInt('0xfffffffffffffffffffffffffffffffebaaedce6af48a03bbfd25e8cd0364141');

// Modulo arithmetic supporting negative values
export function mod(value: bigint, order: bigint = CURVE_ORDER): bigint {
  const result = value % order;
  return result >= 0n ? result : result + order;
}

// Compute SHA-256 hash using browser WebCrypto API
export async function sha256(message: string): Promise<string> {
  const msgBuffer = new TextEncoder().encode(message);
  const hashBuffer = await window.crypto.subtle.digest('SHA-256', msgBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

// Compute the challenge: c = SHA256(ID || Y || T || Timestamp) mod n
export async function computeChallenge(
  id: string,
  publicKeyHex: string,
  commitmentHex: string,
  timestamp: number
): Promise<bigint> {
  const message = `${id}:${publicKeyHex}:${commitmentHex}:${timestamp}`;
  const hash = await sha256(message);
  return mod(BigInt(`0x${hash}`));
}

// Generate client key pair
export function generateKeyPair(): { privateKey: string; publicKey: string } {
  const privBytes = secp.utils.randomSecretKey();
  const privHex = secp.etc.bytesToHex(privBytes);
  const pubPoint = secp.Point.BASE.multiply(BigInt(`0x${privHex}`));
  const pubHex = pubPoint.toHex(true);
  return { privateKey: privHex, publicKey: pubHex };
}

// Generate Schnorr Proof:
// 1. Generate random nonce v
// 2. T = v * G
// 3. c = SHA256(ID || Y || T || Timestamp)
// 4. r = (v - c * x) mod n
export async function generateProof(
  id: string,
  privateKeyHex: string,
  publicKeyHex: string
): Promise<{ challenge: string; response: string; timestamp: number }> {
  const timestamp = Date.now();
  
  // v is a random scalar (nonce)
  const vBytes = secp.utils.randomSecretKey();
  const vHex = secp.etc.bytesToHex(vBytes);
  const v = BigInt(`0x${vHex}`);
  
  // T = v * G
  const T = secp.Point.BASE.multiply(v);
  const tHex = T.toHex(true);
  
  // c = SHA256(ID || Y || T || Timestamp)
  const c = await computeChallenge(id, publicKeyHex, tHex, timestamp);
  
  // r = (v - c * x) mod n
  const x = BigInt(`0x${privateKeyHex}`);
  const r = mod(v - c * x);
  
  return {
    challenge: c.toString(16).padStart(64, '0'),
    response: r.toString(16).padStart(64, '0'),
    timestamp
  };
}
