import { Module } from '@nestjs/common';
import { SecurityEngineService } from './security.service';

@Module({
  providers: [SecurityEngineService],
  exports: [SecurityEngineService],
})
export class SecurityModule {}
