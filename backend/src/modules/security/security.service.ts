import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

export interface RiskEvaluationResult {
  riskScore: number;
  triggers: string[];
  recommendations: string[];
}

@Injectable()
export class SecurityEngineService {
  constructor(private prisma: PrismaService) {}

  async evaluateLoginRisk(
    email: string,
    ipAddress: string,
    deviceFingerprint: string,
    deviceName: string,
    proofTimestamp: number,
  ): Promise<RiskEvaluationResult> {
    const triggers: string[] = [];
    const recommendations: string[] = [];
    let riskScore = 0;

    // 1. Fetch user & historical data
    const user = await this.prisma.user.findUnique({
      where: { email },
      include: {
        devices: true,
        auditLogs: {
          take: 10,
          orderBy: { timestamp: 'desc' },
        },
      },
    });

    if (!user) {
      return {
        riskScore: 90,
        triggers: ['User not found'],
        recommendations: [
          'Check spelling of email',
          'Do not authenticate unknown accounts',
        ],
      };
    }

    // 2. Check Device Familiarity
    const knownDevice = user.devices.find(
      (d: any) => d.deviceFingerprint === deviceFingerprint,
    );
    if (!knownDevice) {
      riskScore += 20;
      triggers.push('New device access');
      recommendations.push('Verify identity via email confirmation or MFA');
    }

    // 3. Geographic Anomaly Check (Simulated via IP subnet comparison)
    if (user.auditLogs.length > 0) {
      const lastSuccessful = user.auditLogs.find(
        (log: any) => log.status === 'SUCCESS',
      );
      if (lastSuccessful && lastSuccessful.ipAddress !== ipAddress) {
        // Simple heuristic: compare first two octets of IP (IPv4)
        const currentSubnet = ipAddress.split('.').slice(0, 2).join('.');
        const lastSubnet = lastSuccessful.ipAddress
          .split('.')
          .slice(0, 2)
          .join('.');
        if (currentSubnet !== lastSubnet) {
          riskScore += 25;
          triggers.push('Geographic anomaly detected (IP prefix mismatch)');
          recommendations.push(
            'Monitor connection logs for unexpected login attempts',
          );
        }
      }
    }

    // 4. Rate of Failed Logins Check (Brute force detection)
    const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000);
    const recentFailedAttempts = await this.prisma.auditLog.count({
      where: {
        userId: user.id,
        status: 'FAILED',
        timestamp: { gte: tenMinutesAgo },
      },
    });

    if (recentFailedAttempts > 3) {
      riskScore += 30;
      triggers.push(
        `${recentFailedAttempts} failed login attempts in last 10 minutes`,
      );
      recommendations.push(
        'Temporarily lock account or prompt for additional validation',
      );
    }

    // 5. Proof Timestamp Anomaly Check (Replay or system clock drift)
    const timeDrift = Math.abs(Date.now() - proofTimestamp);
    if (timeDrift > 2 * 60 * 1000) {
      // More than 2 minutes drift
      riskScore += 25;
      triggers.push('Significant proof timestamp drift');
      recommendations.push(
        'Ensure client device clock is synchronized with UTC',
      );
    }

    // Cap the risk score at 100
    riskScore = Math.min(riskScore, 100);

    // Default recommendation if score is low
    if (riskScore < 20) {
      recommendations.push(
        'Maintain secure local storage of private key backup',
      );
    }

    return {
      riskScore,
      triggers,
      recommendations,
    };
  }
}
