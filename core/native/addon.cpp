#include <napi.h>
#include "zk_engine.h"
#include <string>

Napi::Value GenerateKeyPair(const Napi::CallbackInfo& info) {
    Napi::Env env = info.Env();

    ZKEngine::Init();

    BIGNUM* priv_key = BN_new();
    Point pub_key;

    ZKEngine::GenerateKeyPair(priv_key, pub_key);

    char* priv_hex = BN_bn2hex(priv_key);
    std::string priv_str(priv_hex);
    OPENSSL_free(priv_hex);

    std::string pub_x_str = pub_key.GetXHex();
    std::string pub_y_str = pub_key.GetYHex();

    Napi::Object result = Napi::Object::New(env);
    result.Set("privateKey", Napi::String::New(env, priv_str));
    result.Set("publicKeyX", Napi::String::New(env, pub_x_str));
    result.Set("publicKeyY", Napi::String::New(env, pub_y_str));
    // For convenience, combine them if requested, but separated is safer.
    // Let's provide a combined publicKey string for drop-in replacement
    result.Set("publicKey", Napi::String::New(env, "04" + pub_x_str + pub_y_str));

    BN_free(priv_key);
    return result;
}

Napi::Value Prove(const Napi::CallbackInfo& info) {
    Napi::Env env = info.Env();
    if (info.Length() < 2 || !info[0].IsString() || !info[1].IsString()) {
        Napi::TypeError::New(env, "String arguments expected").ThrowAsJavaScriptException();
        return env.Null();
    }

    std::string priv_str = info[0].As<Napi::String>().Utf8Value();
    std::string pub_str = info[1].As<Napi::String>().Utf8Value();

    ZKEngine::Init();

    BIGNUM* priv_key = BN_new();
    BN_hex2bn(&priv_key, priv_str.c_str());

    Point pub_key;
    if (pub_str.rfind("04", 0) == 0 && pub_str.length() == 130) {
        pub_key.SetXHex(pub_str.substr(2, 64));
        pub_key.SetYHex(pub_str.substr(66, 64));
    } else {
        // Assume x and y are passed or fallback
        Napi::TypeError::New(env, "Invalid public key format (must be uncompressed 04...)").ThrowAsJavaScriptException();
        return env.Null();
    }

    Point T;
    BIGNUM* r = BN_new();

    ZKEngine::Prove(priv_key, pub_key, T, r);

    std::string tx_str = T.GetXHex();
    std::string ty_str = T.GetYHex();
    
    char* r_hex = BN_bn2hex(r);
    std::string r_str(r_hex);
    OPENSSL_free(r_hex);

    Napi::Object result = Napi::Object::New(env);
    result.Set("tx", Napi::String::New(env, tx_str));
    result.Set("ty", Napi::String::New(env, ty_str));
    result.Set("r", Napi::String::New(env, r_str));

    BN_free(priv_key);
    BN_free(r);

    return result;
}

Napi::Value Verify(const Napi::CallbackInfo& info) {
    Napi::Env env = info.Env();
    if (info.Length() < 2 || !info[0].IsString() || !info[1].IsObject()) {
        Napi::TypeError::New(env, "Expected (publicKey: string, proof: object)").ThrowAsJavaScriptException();
        return env.Null();
    }

    std::string pub_str = info[0].As<Napi::String>().Utf8Value();
    Napi::Object proof_obj = info[1].As<Napi::Object>();

    if (!proof_obj.Has("tx") || !proof_obj.Has("ty") || !proof_obj.Has("r")) {
         Napi::TypeError::New(env, "Proof must contain tx, ty, and r").ThrowAsJavaScriptException();
         return env.Null();
    }

    std::string tx_str = proof_obj.Get("tx").As<Napi::String>().Utf8Value();
    std::string ty_str = proof_obj.Get("ty").As<Napi::String>().Utf8Value();
    std::string r_str = proof_obj.Get("r").As<Napi::String>().Utf8Value();

    ZKEngine::Init();

    Point pub_key;
    if (pub_str.rfind("04", 0) == 0 && pub_str.length() == 130) {
        pub_key.SetXHex(pub_str.substr(2, 64));
        pub_key.SetYHex(pub_str.substr(66, 64));
    } else {
        Napi::TypeError::New(env, "Invalid public key format").ThrowAsJavaScriptException();
        return env.Null();
    }

    Point T;
    T.SetXHex(tx_str);
    T.SetYHex(ty_str);

    BIGNUM* r = BN_new();
    BN_hex2bn(&r, r_str.c_str());

    bool is_valid = ZKEngine::Verify(pub_key, T, r);

    BN_free(r);

    return Napi::Boolean::New(env, is_valid);
}

Napi::Object InitAll(Napi::Env env, Napi::Object exports) {
    exports.Set(Napi::String::New(env, "generateKeyPair"), Napi::Function::New(env, GenerateKeyPair));
    exports.Set(Napi::String::New(env, "prove"), Napi::Function::New(env, Prove));
    exports.Set(Napi::String::New(env, "verify"), Napi::Function::New(env, Verify));
    return exports;
}

NODE_API_MODULE(zk_engine, InitAll)
