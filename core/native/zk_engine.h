#pragma once

#include <openssl/bn.h>
#include <string>

struct Point {
    BIGNUM* x;
    BIGNUM* y;
    bool is_infinity;

    Point();
    ~Point();
    Point(const Point& other);
    Point& operator=(const Point& other);
    void Set(const BIGNUM* new_x, const BIGNUM* new_y);
    void SetInfinity();
    std::string GetXHex() const;
    std::string GetYHex() const;
    void SetXHex(const std::string& hex);
    void SetYHex(const std::string& hex);
};

class ZKEngine {
public:
    static void Init();
    static void Cleanup();
    static void GenerateKeyPair(BIGNUM* priv_key, Point& pub_key);
    static void ComputeChallenge(const Point& pub_key, const Point& T, BIGNUM* challenge);
    static void Prove(const BIGNUM* priv_key, const Point& pub_key, Point& T, BIGNUM* r);
    static bool Verify(const Point& pub_key, const Point& T, const BIGNUM* r);

    // Mathematical primitives exposed for internal use
    static void PointAdd(const Point& p1, const Point& p2, Point& result, BN_CTX* ctx);
    static void PointMul(const Point& p, const BIGNUM* k, Point& result, BN_CTX* ctx);
    
    static BIGNUM* P;
    static BIGNUM* A;
    static BIGNUM* B;
    static Point G;
    static BIGNUM* N;

private:
    static BIGNUM* ModInverse(const BIGNUM* a, const BIGNUM* m, BN_CTX* ctx);
};
