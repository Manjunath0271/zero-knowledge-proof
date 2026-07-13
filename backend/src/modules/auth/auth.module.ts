import { Module } from '@nestjs/common';
import { CryptoController } from './crypto.controller';

@Module({
  imports: [],
  providers: [],
  controllers: [CryptoController],
  exports: [],
})
export class AuthModule {}
