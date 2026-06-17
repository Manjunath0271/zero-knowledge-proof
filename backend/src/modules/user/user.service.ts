import { Injectable, ConflictException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { Role } from '../../common/roles';

@Injectable()
export class UserService {
  constructor(private prisma: PrismaService) {}

  async findByEmail(email: string) {
    return this.prisma.user.findUnique({
      where: { email },
      include: {
        devices: true,
      },
    });
  }

  async findById(id: string) {
    return this.prisma.user.findUnique({
      where: { id },
      include: {
        devices: true,
      },
    });
  }

  async createUser(name: string, email: string, publicKey: string) {
    const existing = await this.findByEmail(email);
    if (existing) {
      throw new ConflictException('Email address already registered');
    }

    // Determine initial role (first user is SUPER_ADMIN, others are USER)
    const count = await this.prisma.user.count();
    const role = count === 0 ? Role.SUPER_ADMIN : Role.USER;

    return this.prisma.user.create({
      data: {
        name,
        email,
        publicKey,
        role,
      },
    });
  }

  async addDevice(
    userId: string,
    deviceName: string,
    deviceFingerprint: string,
  ) {
    return this.prisma.device.upsert({
      where: { deviceFingerprint },
      update: { lastLogin: new Date(), deviceName },
      create: {
        userId,
        deviceName,
        deviceFingerprint,
      },
    });
  }

  async removeDevice(id: string) {
    return this.prisma.device.delete({
      where: { id },
    });
  }

  async getUsers() {
    return this.prisma.user.findMany({
      include: {
        devices: {
          select: {
            id: true,
            deviceName: true,
            lastLogin: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async updateUserRole(id: string, role: Role) {
    return this.prisma.user.update({
      where: { id },
      data: { role },
    });
  }
}
