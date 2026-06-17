import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { securityEventsCounter } from '../../common/metrics';

@Injectable()
export class AuditService {
  constructor(private prisma: PrismaService) {}

  async logAction(
    userId: string | null,
    action: string,
    status: string,
    ipAddress: string,
  ) {
    return this.prisma.auditLog.create({
      data: {
        userId,
        action,
        status,
        ipAddress,
      },
    });
  }

  async logSecurityEvent(eventType: string, severity: string, details: string) {
    securityEventsCounter.inc({ event_type: eventType, severity });
    return this.prisma.securityEvent.create({
      data: {
        eventType,
        severity,
        details,
      },
    });
  }

  async getAuditLogs(limit: number = 100) {
    return this.prisma.auditLog.findMany({
      take: limit,
      orderBy: { timestamp: 'desc' },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });
  }

  async getSecurityEvents(limit: number = 100) {
    return this.prisma.securityEvent.findMany({
      take: limit,
      orderBy: { createdAt: 'desc' },
    });
  }
}
