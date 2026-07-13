import hashlib
import os
import secrets
from typing import NamedTuple, Tuple

# secp256k1 Elliptic Curve Parameters
P = 0xFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFEFFFFFC2F
A = 0
B = 7
# Base Point G
Gx = 0x79BE667EF9DCBBAC55A06295CE870B07029BFCDB2DCE28D959F2815B16F81798
Gy = 0x483ADA7726A3C4655DA4FBFC0E1108A8FD17B448A68554199C47D08FFB10D4B8
# Subgroup Order n
N = 0xFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFEBAAEDCE6AF48A03BBFD25E8CD0364141

class Point(NamedTuple):
    x: int
    y: int

G = Point(Gx, Gy)
INFINITY = Point(0, 0)

def inv(a: int, m: int = P) -> int:
    """Modular inverse using Extended Euclidean Algorithm."""
    if a == 0:
        return 0
    lm, hm = 1, 0
    low, high = a % m, m
    while low > 1:
        r = high // low
        nm, nano = hm - r * lm, high - r * low
        lm, low, hm, high = nm, nano, lm, low
    return lm % m

def point_add(p1: Point, p2: Point) -> Point:
    """Elliptic curve point addition."""
    if p1 == INFINITY: return p2
    if p2 == INFINITY: return p1
    if p1.x == p2.x and p1.y != p2.y: return INFINITY

    if p1 == p2:
        lam = (3 * p1.x * p1.x + A) * inv(2 * p1.y) % P
    else:
        lam = (p2.y - p1.y) * inv(p2.x - p1.x) % P

    x3 = (lam * lam - p1.x - p2.x) % P
    y3 = (lam * (p1.x - x3) - p1.y) % P
    return Point(x3, y3)

def point_mul(p: Point, k: int) -> Point:
    """Double-and-add scalar multiplication."""
    k = k % N
    result = INFINITY
    addend = p
    while k:
        if k & 1:
            result = point_add(result, addend)
        addend = point_add(addend, addend)
        k >>= 1
    return result

class ZKProof(NamedTuple):
    T_x: int
    T_y: int
    r: int

class ZKEngine:
    @staticmethod
    def generate_keypair() -> Tuple[int, Point]:
        """Generates a secure private scalar and public point."""
        priv_key = secrets.randbelow(N - 1) + 1
        pub_key = point_mul(G, priv_key)
        return priv_key, pub_key

    @staticmethod
    def compute_challenge(pub_key: Point, T: Point) -> int:
        """Fiat-Shamir Heuristic: Computes non-interactive deterministic challenge."""
        hasher = hashlib.sha256()
        for val in [pub_key.x, pub_key.y, T.x, T.y]:
            hasher.update(val.to_bytes(32, byteorder='big'))
        return int(hasher.hexdigest(), 16) % N

    @staticmethod
    def prove(priv_key: int, pub_key: Point, nonce: int = None) -> ZKProof:
        """Generates a Schnorr NIZKP of knowledge of the private key."""
        k = (secrets.randbelow(N - 1) + 1) if nonce is None else nonce
        T = point_mul(G, k)
        c = ZKEngine.compute_challenge(pub_key, T)
        r = (k + c * priv_key) % N
        return ZKProof(T.x, T.y, r)

    @staticmethod
    def verify(pub_key: Point, proof: ZKProof) -> bool:
        """Verifies the validity of the generated NIZKP."""
        T = Point(proof.T_x, proof.T_y)
        if T == INFINITY or pub_key == INFINITY:
            return False
        
        c = ZKEngine.compute_challenge(pub_key, T)
        
        # LHS = r * G
        lhs = point_mul(G, proof.r)
        # RHS = T + c * Public_Key
        rhs = point_add(T, point_mul(pub_key, c))
        
        return lhs == rhs