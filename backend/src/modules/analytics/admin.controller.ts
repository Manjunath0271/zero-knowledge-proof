import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Delete,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { Role } from '../../common/roles';
import { AnalyticsService } from './analytics.service';
import { AuditService } from '../audit/audit.service';
import { UserService } from '../user/user.service';
import { PrismaService } from '../../prisma/prisma.service';
import { RedisService } from '../../redis/redis.service';

@UseGuards(AuthGuard, RolesGuard)
@Controller()
export class AdminController {
  constructor(
    private analyticsService: AnalyticsService,
    private auditService: AuditService,
    private userService: UserService,
    private prisma: PrismaService,
    private redisService: RedisService,
  ) {}

  @Get('analytics')
  @Roles(Role.SUPER_ADMIN, Role.SECURITY_ADMIN, Role.AUDITOR)
  async getAnalytics() {
    return this.analyticsService.getDashboardAnalytics();
  }

  @Get('security-events')
  @Roles(Role.SUPER_ADMIN, Role.SECURITY_ADMIN)
  async getSecurityEvents() {
    return this.auditService.getSecurityEvents(100);
  }

  @Get('audit-logs')
  @Roles(Role.SUPER_ADMIN, Role.AUDITOR)
  async getAuditLogs() {
    return this.auditService.getAuditLogs(100);
  }

  @Get('admin/users')
  @Roles(Role.SUPER_ADMIN)
  async getUsers() {
    return this.userService.getUsers();
  }

  @Post('admin/users/:id/role')
  @Roles(Role.SUPER_ADMIN)
  async updateUserRole(
    @Param('id') id: string,
    @Body('role') body: { role: Role },
  ) {
    return this.userService.updateUserRole(id, body.role);
  }

  @Delete('admin/sessions/:id')
  @Roles(Role.SUPER_ADMIN)
  async revokeSession(@Param('id') id: string) {
    await this.prisma.session.delete({ where: { id } });
    await this.redisService.del(`session:${id}`);
    return { success: true };
  }
}
