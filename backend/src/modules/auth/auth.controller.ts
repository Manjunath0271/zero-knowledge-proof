import {
  Controller,
  Post,
  Get,
  Body,
  Req,
  UseGuards,
  BadRequestException,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuthGuard } from './auth.guard';
import * as express from 'express';
import { PrismaService } from '../../prisma/prisma.service';

@Controller()
export class AuthController {
  constructor(
    private authService: AuthService,
    private prisma: PrismaService,
  ) {}

  @Post('register')
  async register(@Body() body: any, @Req() req: express.Request) {
    const { name, email, publicKey } = body;
    if (!name || !email || !publicKey) {
      throw new BadRequestException('Name, email, and publicKey are required');
    }
    return this.authService.register(
      name,
      email,
      publicKey,
      req.ip || '127.0.0.1',
    );
  }

  @Post('authenticate')
  async authenticate(@Body() body: any, @Req() req: express.Request) {
    const {
      email,
      challenge,
      response,
      timestamp,
      deviceName,
      deviceFingerprint,
    } = body;
    if (!email || !challenge || !response || !timestamp) {
      throw new BadRequestException(
        'email, challenge, response, and timestamp are required',
      );
    }
    return this.authService.authenticate(
      email,
      challenge,
      response,
      Number(timestamp),
      deviceName || 'Unknown Device',
      deviceFingerprint || 'Unknown Fingerprint',
      req.ip || '127.0.0.1',
    );
  }

  @Post('verify')
  async verify(@Body() body: any) {
    const { email, challenge, response, timestamp } = body;
    if (!email || !challenge || !response || !timestamp) {
      throw new BadRequestException(
        'email, challenge, response, and timestamp are required',
      );
    }
    return this.authService.verifyStandalone(
      email,
      challenge,
      response,
      Number(timestamp),
    );
  }

  @Post('refresh')
  async refresh(@Body() body: any) {
    const { refreshToken } = body;
    if (!refreshToken) {
      throw new BadRequestException('refreshToken is required');
    }
    return this.authService.refresh(refreshToken);
  }

  @Post('logout')
  async logout(@Req() req: express.Request) {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return { success: true };
    }
    const token = authHeader.split(' ')[1];
    return this.authService.logout(token);
  }

  @UseGuards(AuthGuard)
  @Get('profile')
  async getProfile(@Req() req: any) {
    return this.prisma.user.findUnique({
      where: { id: req.user.sub },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
      },
    });
  }

  @UseGuards(AuthGuard)
  @Get('sessions')
  async getSessions(@Req() req: any) {
    return this.prisma.session.findMany({
      where: { userId: req.user.sub },
      select: {
        id: true,
        expiresAt: true,
      },
    });
  }

  @UseGuards(AuthGuard)
  @Get('devices')
  async getDevices(@Req() req: any) {
    return this.prisma.device.findMany({
      where: { userId: req.user.sub },
    });
  }
}
