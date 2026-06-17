import { Module } from '@nestjs/common';
import { AnalyticsService } from './analytics.service';
import { AdminController } from './admin.controller';
import { UserModule } from '../user/user.module';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [UserModule, AuthModule],
  providers: [AnalyticsService],
  controllers: [AdminController],
  exports: [AnalyticsService],
})
export class AnalyticsModule {}
