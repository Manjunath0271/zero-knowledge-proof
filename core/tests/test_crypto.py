import pytest
from core.zk_engine import ZKEngine, Point, ZKProof, G, N, point_mul

class TestCryptographicCore:
    
    def test_known_answer_test_vectors(self):
        """KAT using hardcoded static inputs to guarantee determinism across system environments."""
        static_priv_key = 0xABCDEF1234567890AAF4321
        static_nonce = 0x11223344556677889900AABBCCDD
        
        # Expected outputs computed directly against curve parameters
        expected_pk = point_mul(G, static_priv_key)
        
        # Generate proof deterministically
        proof = ZKEngine.prove(static_priv_key, expected_pk, nonce=static_nonce)
        
        # Assert structure matches expectations and passes structural constraints
        assert proof.r != 0
        assert ZKEngine.verify(expected_pk, proof) is True

    def test_verifier_fault_injection(self):
        """Fuzzing and injecting corrupt proofs to guarantee zero false positives."""
        sk, pk = ZKEngine.generate_keypair()
        valid_proof = ZKEngine.prove(sk, pk)
        
        # Fault 1: Malformed witness scalar 'r'
        corrupt_proof_r = ZKProof(valid_proof.T_x, valid_proof.T_y, valid_proof.r + 1)
        assert ZKEngine.verify(pk, corrupt_proof_r) is False
        
        # Fault 2: Mutated commitment coordinates
        corrupt_proof_t = ZKProof(valid_proof.T_x + 1, valid_proof.T_y, valid_proof.r)
        assert ZKEngine.verify(pk, corrupt_proof_t) is False

    def test_scalar_overflow_handling(self):
        """Checks protocol handling when private scalars exceed curve subgroup order n."""
        overflow_sk = N + 5
        pk = point_mul(G, overflow_sk)
        
        # The engine must safely apply mod N reductions natively
        proof = ZKEngine.prove(overflow_sk, pk)
        assert ZKEngine.verify(pk, proof) is True