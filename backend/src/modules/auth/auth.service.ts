import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UserService } from '../user/user.service';
import { RedisService } from '../../redis/redis.service';
import { AuditService } from '../audit/audit.service';
import { SecurityEngineService } from '../security/security.service';
import { verifyProof } from '../../common/crypto';
import {
  authLatencyHistogram,
  verificationLatencyHistogram,
  activeUsersGauge,
} from '../../common/metrics';
import * as crypto from 'crypto';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class AuthService {
  constructor(
    private userService: UserService,
    private jwtService: JwtService,
    private redisService: RedisService,
    private auditService: AuditService,
    private securityEngine: SecurityEngineService,
    private prisma: PrismaService,
  ) {}

  async register(
    name: string,
    email: string,
    publicKey: string,
    ipAddress: string,
  ) {
    const user = await this.userService.createUser(name, email, publicKey);
    await this.auditService.logAction(
      user.id,
      'USER_REGISTRATION',
      'SUCCESS',
      ipAddress,
    );
    return { id: user.id, name: user.name, email: user.email, role: user.role };
  }

  async authenticate(
    email: string,
    challenge: string,
    response: string,
    timestamp: number,
    deviceName: string,
    deviceFingerprint: string,
    ipAddress: string,
  ) {
    const startTime = Date.now();
    const user = await this.userService.findByEmail(email);

    if (!user) {
      authLatencyHistogram.observe(
        { status: 'fail_unknown_email' },
        (Date.now() - startTime) / 1000,
      );
      await this.auditService.logAction(
        null,
        'LOGIN_ATTEMPT_UNKNOWN_EMAIL',
        'FAILED',
        ipAddress,
      );
      throw new UnauthorizedException('Authentication failed');
    }

    // 1. Replay Attack Protection: Check if challenge was already used
    const redisChallengeKey = `zkp_challenge:${challenge}`;
    const alreadyUsed = await this.redisService.get(redisChallengeKey);
    if (alreadyUsed) {
      authLatencyHistogram.observe(
        { status: 'fail_replay' },
        (Date.now() - startTime) / 1000,
      );
      await this.auditService.logAction(
        user.id,
        'REPLAY_ATTACK_ATTEMPT',
        'FAILED',
        ipAddress,
      );
      await this.auditService.logSecurityEvent(
        'REPLAY_ATTACK',
        'CRITICAL',
        `Replayed challenge detected for user ${email}. Challenge: ${challenge}`,
      );
      throw new UnauthorizedException(
        'Authentication failed: Replay attack detected',
      );
    }

    // Mark challenge as used in Redis for 5 minutes
    await this.redisService.set(redisChallengeKey, 'used', 300);

    // 2. Perform NIZKP Verification
    const zkpStart = Date.now();
    const isValid = verifyProof(
      email,
      user.publicKey,
      challenge,
      response,
      timestamp,
    );
    const verificationTime = Date.now() - zkpStart;

    verificationLatencyHistogram.observe(
      { status: isValid ? 'success' : 'fail' },
      verificationTime / 1000,
    );

    // Log the verification metadata
    await this.prisma.proof.create({
      data: {
        userId: user.id,
        challenge,
        response,
        verificationTime,
      },
    });

    if (!isValid) {
      authLatencyHistogram.observe(
        { status: 'fail_invalid_proof' },
        (Date.now() - startTime) / 1000,
      );
      await this.auditService.logAction(
        user.id,
        'LOGIN_PROOF_VERIFICATION',
        'FAILED',
        ipAddress,
      );
      await this.auditService.logSecurityEvent(
        'FAILED_LOGIN',
        'HIGH',
        `Invalid Schnorr proof submitted for user ${email}`,
      );
      throw new UnauthorizedException('Authentication failed: Invalid proof');
    }

    // 3. AI Security Risk Evaluation
    const riskEval = await this.securityEngine.evaluateLoginRisk(
      email,
      ipAddress,
      deviceFingerprint,
      deviceName,
      timestamp,
    );

    // If risk score is too high (critical threat), log a high severity event
    if (riskEval.riskScore > 75) {
      await this.auditService.logSecurityEvent(
        'HIGH_RISK_LOGIN',
        'HIGH',
        `High risk login score (${riskEval.riskScore}) for ${email}. Triggers: ${riskEval.triggers.join(', ')}`,
      );
    }

    // Register/update device
    await this.userService.addDevice(user.id, deviceName, deviceFingerprint);

    // 4. Generate JWT & Session
    const payload = { sub: user.id, email: user.email, role: user.role };
    const accessToken = await this.jwtService.signAsync(payload, {
      expiresIn: '15m',
      secret: process.env.JWT_SECRET || 'zkauth-jwt-secret-key-12345',
    });

    const refreshToken = crypto.randomBytes(40).toString('hex');
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

    // Store session in DB
    const session = await this.prisma.session.create({
      data: {
        userId: user.id,
        token: crypto.createHash('sha256').update(accessToken).digest('hex'),
        refreshToken,
        expiresAt,
      },
    });

    // Cache session in Redis
    await this.redisService.set(
      `session:${session.id}`,
      user.id,
      7 * 24 * 60 * 60,
    );

    await this.auditService.logAction(
      user.id,
      'USER_LOGIN',
      'SUCCESS',
      ipAddress,
    );

    // Update active users metric
    const activeSessions = await this.prisma.session.count({
      where: { expiresAt: { gte: new Date() } },
    });
    activeUsersGauge.set(activeSessions);

    authLatencyHistogram.observe(
      { status: 'success' },
      (Date.now() - startTime) / 1000,
    );

    return {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
      riskScore: riskEval.riskScore,
      triggers: riskEval.triggers,
      recommendations: riskEval.recommendations,
    };
  }

  async verifyStandalone(
    email: string,
    challenge: string,
    response: string,
    timestamp: number,
  ) {
    const user = await this.userService.findByEmail(email);
    if (!user) {
      return { success: false, message: 'User not found' };
    }
    const isValid = verifyProof(
      email,
      user.publicKey,
      challenge,
      response,
      timestamp,
    );
    return {
      success: isValid,
      message: isValid
        ? 'Schnorr proof verified successfully'
        : 'Invalid Schnorr proof',
    };
  }

  async refresh(refreshToken: string) {
    const session = await this.prisma.session.findUnique({
      where: { refreshToken },
      include: { user: true },
    });

    if (!session || session.expiresAt < new Date()) {
      if (session) {
        await this.prisma.session.delete({ where: { id: session.id } });
        await this.redisService.del(`session:${session.id}`);
      }
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    // Rotate Refresh Token
    const newRefreshToken = crypto.randomBytes(40).toString('hex');
    const newExpiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    const payload = {
      sub: session.user.id,
      email: session.user.email,
      role: session.user.role,
    };
    const accessToken = await this.jwtService.signAsync(payload, {
      expiresIn: '15m',
      secret: process.env.JWT_SECRET || 'zkauth-jwt-secret-key-12345',
    });

    // Delete old session and write new one
    await this.prisma.session.delete({ where: { id: session.id } });
    await this.redisService.del(`session:${session.id}`);

    const newSession = await this.prisma.session.create({
      data: {
        userId: session.userId,
        token: crypto.createHash('sha256').update(accessToken).digest('hex'),
        refreshToken: newRefreshToken,
        expiresAt: newExpiresAt,
      },
    });

    await this.redisService.set(
      `session:${newSession.id}`,
      session.userId,
      7 * 24 * 60 * 60,
    );

    return {
      accessToken,
      refreshToken: newRefreshToken,
      user: {
        id: session.user.id,
        name: session.user.name,
        email: session.user.email,
        role: session.user.role,
      },
    };
  }

  async logout(accessToken: string) {
    const tokenHash = crypto
      .createHash('sha256')
      .update(accessToken)
      .digest('hex');
    const session = await this.prisma.session.findFirst({
      where: { token: tokenHash },
    });

    if (session) {
      await this.prisma.session.delete({ where: { id: session.id } });
      await this.redisService.del(`session:${session.id}`);

      const activeSessions = await this.prisma.session.count({
        where: { expiresAt: { gte: new Date() } },
      });
      activeUsersGauge.set(activeSessions);
    }
    return { success: true };
  }
}
