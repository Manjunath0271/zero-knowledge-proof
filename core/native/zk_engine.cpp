#include "zk_engine.h"
#include <openssl/sha.h>
#include <openssl/rand.h>
#include <iomanip>
#include <sstream>
#include <vector>

BIGNUM* ZKEngine::P = nullptr;
BIGNUM* ZKEngine::A = nullptr;
BIGNUM* ZKEngine::B = nullptr;
Point ZKEngine::G;
BIGNUM* ZKEngine::N = nullptr;

Point::Point() {
    x = BN_new();
    y = BN_new();
    is_infinity = true;
}

Point::~Point() {
    if (x) BN_free(x);
    if (y) BN_free(y);
}

Point::Point(const Point& other) {
    x = BN_dup(other.x);
    y = BN_dup(other.y);
    is_infinity = other.is_infinity;
}

Point& Point::operator=(const Point& other) {
    if (this != &other) {
        BN_copy(x, other.x);
        BN_copy(y, other.y);
        is_infinity = other.is_infinity;
    }
    return *this;
}

void Point::Set(const BIGNUM* new_x, const BIGNUM* new_y) {
    BN_copy(x, new_x);
    BN_copy(y, new_y);
    is_infinity = false;
}

void Point::SetInfinity() {
    BN_zero(x);
    BN_zero(y);
    is_infinity = true;
}

std::string Point::GetXHex() const {
    char* hex = BN_bn2hex(x);
    std::string res(hex);
    OPENSSL_free(hex);
    return res;
}

std::string Point::GetYHex() const {
    char* hex = BN_bn2hex(y);
    std::string res(hex);
    OPENSSL_free(hex);
    return res;
}

void Point::SetXHex(const std::string& hex) {
    BN_hex2bn(&x, hex.c_str());
    is_infinity = false;
}

void Point::SetYHex(const std::string& hex) {
    BN_hex2bn(&y, hex.c_str());
    is_infinity = false;
}

BIGNUM* ZKEngine::ModInverse(const BIGNUM* a, const BIGNUM* m, BN_CTX* ctx) {
    BIGNUM* res = BN_new();
    BN_mod_inverse(res, a, m, ctx);
    return res;
}

void ZKEngine::Init() {
    if (P != nullptr) return; // Already initialized
    P = BN_new();
    BN_hex2bn(&P, "FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFEFFFFFC2F");
    A = BN_new();
    BN_set_word(A, 0);
    B = BN_new();
    BN_set_word(B, 7);
    
    BIGNUM* gx = BN_new();
    BIGNUM* gy = BN_new();
    BN_hex2bn(&gx, "79BE667EF9DCBBAC55A06295CE870B07029BFCDB2DCE28D959F2815B16F81798");
    BN_hex2bn(&gy, "483ADA7726A3C4655DA4FBFC0E1108A8FD17B448A68554199C47D08FFB10D4B8");
    G.Set(gx, gy);
    BN_free(gx);
    BN_free(gy);

    N = BN_new();
    BN_hex2bn(&N, "FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFEBAAEDCE6AF48A03BBFD25E8CD0364141");
}

void ZKEngine::Cleanup() {
    if (P) BN_free(P);
    if (A) BN_free(A);
    if (B) BN_free(B);
    if (N) BN_free(N);
}

void ZKEngine::PointAdd(const Point& p1, const Point& p2, Point& result, BN_CTX* ctx) {
    if (p1.is_infinity) { result = p2; return; }
    if (p2.is_infinity) { result = p1; return; }

    BIGNUM* lam = BN_new();
    BIGNUM* num = BN_new();
    BIGNUM* den = BN_new();

    if (BN_cmp(p1.x, p2.x) == 0) {
        if (BN_cmp(p1.y, p2.y) != 0 || BN_is_zero(p1.y)) {
            result.SetInfinity();
            BN_free(lam); BN_free(num); BN_free(den);
            return;
        }
        BIGNUM* three = BN_new();
        BN_set_word(three, 3);
        BIGNUM* x_sq = BN_new();
        BN_mod_mul(x_sq, p1.x, p1.x, P, ctx);
        BN_mod_mul(num, three, x_sq, P, ctx);
        BN_mod_add(num, num, A, P, ctx);
        
        BIGNUM* two = BN_new();
        BN_set_word(two, 2);
        BN_mod_mul(den, two, p1.y, P, ctx);
        
        BN_free(three); BN_free(x_sq); BN_free(two);
    } else {
        BN_mod_sub(num, p2.y, p1.y, P, ctx);
        BN_mod_sub(den, p2.x, p1.x, P, ctx);
        if (BN_is_negative(num)) BN_add(num, num, P);
        if (BN_is_negative(den)) BN_add(den, den, P);
    }

    BIGNUM* den_inv = ModInverse(den, P, ctx);
    BN_mod_mul(lam, num, den_inv, P, ctx);

    BIGNUM* lam_sq = BN_new();
    BN_mod_mul(lam_sq, lam, lam, P, ctx);
    
    BIGNUM* x3 = BN_new();
    BN_mod_sub(x3, lam_sq, p1.x, P, ctx);
    BN_mod_sub(x3, x3, p2.x, P, ctx);
    if (BN_is_negative(x3)) BN_add(x3, x3, P);

    BIGNUM* x_diff = BN_new();
    BN_mod_sub(x_diff, p1.x, x3, P, ctx);
    if (BN_is_negative(x_diff)) BN_add(x_diff, x_diff, P);
    
    BIGNUM* y3 = BN_new();
    BN_mod_mul(y3, lam, x_diff, P, ctx);
    BN_mod_sub(y3, y3, p1.y, P, ctx);
    if (BN_is_negative(y3)) BN_add(y3, y3, P);

    result.Set(x3, y3);

    BN_free(lam); BN_free(num); BN_free(den); BN_free(den_inv);
    BN_free(lam_sq); BN_free(x3); BN_free(x_diff); BN_free(y3);
}

void ZKEngine::PointMul(const Point& p, const BIGNUM* k, Point& result, BN_CTX* ctx) {
    BIGNUM* k_mod = BN_new();
    BN_nnmod(k_mod, k, N, ctx);
    
    Point res;
    res.SetInfinity();
    Point addend = p;
    
    for (int i = 0; i < BN_num_bits(k_mod); ++i) {
        if (BN_is_bit_set(k_mod, i)) {
            PointAdd(res, addend, res, ctx);
        }
        PointAdd(addend, addend, addend, ctx);
    }
    
    result = res;
    BN_free(k_mod);
}

void ZKEngine::GenerateKeyPair(BIGNUM* priv_key, Point& pub_key) {
    BN_CTX* ctx = BN_CTX_new();
    
    do {
        BN_rand_range(priv_key, N);
    } while (BN_is_zero(priv_key));
    
    PointMul(G, priv_key, pub_key, ctx);
    BN_CTX_free(ctx);
}

void ZKEngine::ComputeChallenge(const Point& pub_key, const Point& T, BIGNUM* challenge) {
    SHA256_CTX sha256;
    SHA256_Init(&sha256);
    
    auto hash_bn = [&sha256](const BIGNUM* bn) {
        std::vector<unsigned char> buf(32, 0);
        BN_bn2binpad(bn, buf.data(), 32);
        SHA256_Update(&sha256, buf.data(), 32);
    };
    
    hash_bn(pub_key.x);
    hash_bn(pub_key.y);
    hash_bn(T.x);
    hash_bn(T.y);
    
    unsigned char hash[SHA256_DIGEST_LENGTH];
    SHA256_Final(hash, &sha256);
    
    BIGNUM* raw_challenge = BN_bin2bn(hash, SHA256_DIGEST_LENGTH, NULL);
    BN_CTX* ctx = BN_CTX_new();
    BN_nnmod(challenge, raw_challenge, N, ctx);
    
    BN_free(raw_challenge);
    BN_CTX_free(ctx);
}

void ZKEngine::Prove(const BIGNUM* priv_key, const Point& pub_key, Point& T, BIGNUM* r) {
    BN_CTX* ctx = BN_CTX_new();
    
    BIGNUM* k = BN_new();
    do {
        BN_rand_range(k, N);
    } while (BN_is_zero(k));
    
    PointMul(G, k, T, ctx);
    
    BIGNUM* c = BN_new();
    ComputeChallenge(pub_key, T, c);
    
    BIGNUM* c_priv = BN_new();
    BN_mod_mul(c_priv, c, priv_key, N, ctx);
    BN_mod_add(r, k, c_priv, N, ctx);
    
    BN_free(k);
    BN_free(c);
    BN_free(c_priv);
    BN_CTX_free(ctx);
}

bool ZKEngine::Verify(const Point& pub_key, const Point& T, const BIGNUM* r) {
    if (pub_key.is_infinity || T.is_infinity) return false;
    
    BN_CTX* ctx = BN_CTX_new();
    BIGNUM* c = BN_new();
    ComputeChallenge(pub_key, T, c);
    
    Point lhs;
    PointMul(G, r, lhs, ctx);
    
    Point rhs_part;
    PointMul(pub_key, c, rhs_part, ctx);
    
    Point rhs;
    PointAdd(T, rhs_part, rhs, ctx);
    
    bool is_valid = (BN_cmp(lhs.x, rhs.x) == 0 && BN_cmp(lhs.y, rhs.y) == 0);
    
    BN_free(c);
    BN_CTX_free(ctx);
    
    return is_valid;
}
