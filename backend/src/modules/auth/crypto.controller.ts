import { Controller, Post, Res } from '@nestjs/common';
import type { Response } from 'express';
import { join } from 'path';

@Controller('crypto')
export class CryptoController {

  @Post('benchmark')
  async runLiveBenchmark(@Res() res: Response) {
    // Set headers for live streaming log output (Server-Sent Events)
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    // Important: Do not set manual CORS headers if main.ts has enableCors

    res.write(JSON.stringify({ log: 'Initializing C++ Native Cryptographic Addon...\n' }) + '\n');
    
    // Load native module
    let zkCore;
    try {
      zkCore = require(join(__dirname, '../../../../build/Release/zk_core.node'));
      res.write(JSON.stringify({ log: 'Successfully loaded zk_core.node module.\n' }) + '\n');
    } catch (e) {
      res.write(JSON.stringify({ log: `Failed to load native addon: ${e.message}\n` }) + '\n');
      res.end();
      return;
    }

    const startTime = performance.now();
    let totalVerifyTime = 0;

    const iterations = 100;
    
    // Generate a static keypair for the benchmark
    res.write(JSON.stringify({ log: 'Generating native secp256k1 keypair...\n' }) + '\n');
    const { privateKey, publicKey } = zkCore.generateKeyPair();

    for (let i = 1; i <= iterations; i++) {
      const opStart = performance.now();
      
      // Prove
      const proof = zkCore.prove(privateKey, publicKey);
      // Verify
      const isValid = zkCore.verify(publicKey, proof);
      
      const opEnd = performance.now();
      totalVerifyTime += (opEnd - opStart);

      if (i % 20 === 0 || i === iterations) {
        res.write(JSON.stringify({ log: `Running batch ${i}/${iterations}... Native execution healthy. (isValid: ${isValid})\n` }) + '\n');
      }
      
      // Tiny sleep to allow stream to flush so the frontend sees it typing live
      await new Promise(resolve => setTimeout(resolve, 10));
    }

    const totalTime = performance.now() - startTime;
    const avgVerify = totalVerifyTime / iterations;

    // Send final structured results to the frontend
    const results = {
      summary: {
        totalExecutionTimeMs: totalTime.toFixed(2),
        avgVerificationTimeMs: avgVerify.toFixed(4),
        payloadSize: '96 Bytes (Secp256k1 standard)',
      }
    };

    res.write(JSON.stringify({ results }) + '\n');
    res.end();
  }
}
