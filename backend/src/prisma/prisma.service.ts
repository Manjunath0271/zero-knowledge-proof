import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';
import * as crypto from 'crypto';

@Injectable()
export class PrismaService implements OnModuleInit, OnModuleDestroy {
  private prisma: PrismaClient | null = null;
  private useMock = false;
  private dbFile = path.join(process.cwd(), 'dev_db.json');
  private data: any = {
    users: [],
    devices: [],
    sessions: [],
    proofs: [],
    auditLogs: [],
    securityEvents: [],
  };

  // Model accessors that replicate the PrismaClient model delegate properties
  public user: any;
  public device: any;
  public session: any;
  public proof: any;
  public auditLog: any;
  public securityEvent: any;

  constructor() {
    this.initializeMockData();

    // Try to instantiate real Prisma client
    try {
      if (
        process.env.DATABASE_URL &&
        process.env.DATABASE_URL.startsWith('postgresql')
      ) {
        this.prisma = new PrismaClient();
      } else {
        // Fallback directly if no postgres URL is configured
        this.useMock = true;
      }
    } catch (e) {
      this.useMock = true;
    }

    // Set up model delegates to route calls to either Prisma or the local JSON DB
    this.user = this.createModelDelegate('users', 'user');
    this.device = this.createModelDelegate('devices', 'device');
    this.session = this.createModelDelegate('sessions', 'session');
    this.proof = this.createModelDelegate('proofs', 'proof');
    this.auditLog = this.createModelDelegate('auditLogs', 'auditLog');
    this.securityEvent = this.createModelDelegate(
      'securityEvents',
      'securityEvent',
    );
  }

  async onModuleInit() {
    if (!this.useMock && this.prisma) {
      try {
        await this.prisma.$connect();
        console.log('Connected to PostgreSQL database successfully via Prisma');
      } catch (err) {
        console.warn(
          'Could not connect to PostgreSQL database - falling back to JSON db',
        );
        this.useMock = true;
      }
    } else {
      console.log(
        'Using local JSON Database (dev_db.json) for zero-dependency development',
      );
    }
  }

  async onModuleDestroy() {
    if (this.prisma) {
      try {
        await this.prisma.$disconnect();
      } catch (e) {}
    }
  }

  // Load or initialize local JSON DB file
  private initializeMockData() {
    if (fs.existsSync(this.dbFile)) {
      try {
        this.data = JSON.parse(fs.readFileSync(this.dbFile, 'utf8'));
      } catch (e) {
        this.saveMockData();
      }
    } else {
      this.saveMockData();
    }
  }

  private saveMockData() {
    fs.writeFileSync(this.dbFile, JSON.stringify(this.data, null, 2), 'utf8');
  }

  // Helper to create a proxy model delegate imitating Prisma's CRUD APIs
  private createModelDelegate(collectionKey: string, singleKey: string) {
    const self = this;
    return {
      async count(args?: any) {
        if (!self.useMock && self.prisma)
          return (self.prisma as any)[singleKey].count(args);

        let list = self.data[collectionKey] || [];
        if (args?.where) {
          list = list.filter((item: any) => self.matchFilter(item, args.where));
        }
        return list.length;
      },

      async findUnique(args: any) {
        if (!self.useMock && self.prisma)
          return (self.prisma as any)[singleKey].findUnique(args);

        const list = self.data[collectionKey] || [];
        const found = list.find((item: any) =>
          self.matchFilter(item, args.where),
        );
        if (!found) return null;
        return self.resolveIncludes(found, args.include);
      },

      async findFirst(args: any) {
        if (!self.useMock && self.prisma)
          return (self.prisma as any)[singleKey].findFirst(args);

        const list = self.data[collectionKey] || [];
        const found = list.find((item: any) =>
          self.matchFilter(item, args.where),
        );
        if (!found) return null;
        return self.resolveIncludes(found, args.include);
      },

      async findMany(args?: any) {
        if (!self.useMock && self.prisma)
          return (self.prisma as any)[singleKey].findMany(args);

        let list = [...(self.data[collectionKey] || [])];
        if (args?.where) {
          list = list.filter((item: any) => self.matchFilter(item, args.where));
        }
        if (args?.orderBy) {
          const key = Object.keys(args.orderBy)[0];
          const dir = args.orderBy[key];
          list.sort((a: any, b: any) => {
            if (a[key] < b[key]) return dir === 'desc' ? 1 : -1;
            if (a[key] > b[key]) return dir === 'desc' ? -1 : 1;
            return 0;
          });
        }
        if (args?.take) {
          list = list.slice(0, args.take);
        }
        return list.map((item) => self.resolveIncludes(item, args?.include));
      },

      async create(args: any) {
        if (!self.useMock && self.prisma)
          return (self.prisma as any)[singleKey].create(args);

        const newItem = {
          id: crypto.randomUUID(),
          createdAt: new Date(),
          updatedAt: new Date(),
          timestamp: new Date(),
          ...args.data,
        };
        self.data[collectionKey].push(newItem);
        self.saveMockData();
        return newItem;
      },

      async update(args: any) {
        if (!self.useMock && self.prisma)
          return (self.prisma as any)[singleKey].update(args);

        const list = self.data[collectionKey] || [];
        const index = list.findIndex((item: any) =>
          self.matchFilter(item, args.where),
        );
        if (index === -1) throw new Error('Record to update not found.');

        const updated = {
          ...list[index],
          ...args.data,
          updatedAt: new Date(),
        };
        list[index] = updated;
        self.saveMockData();
        return updated;
      },

      async upsert(args: any) {
        if (!self.useMock && self.prisma)
          return (self.prisma as any)[singleKey].upsert(args);

        const list = self.data[collectionKey] || [];
        const index = list.findIndex((item: any) =>
          self.matchFilter(item, args.where),
        );
        if (index !== -1) {
          const updated = {
            ...list[index],
            ...args.update,
            updatedAt: new Date(),
          };
          list[index] = updated;
          self.saveMockData();
          return updated;
        } else {
          const newItem = {
            id: crypto.randomUUID(),
            createdAt: new Date(),
            updatedAt: new Date(),
            ...args.create,
          };
          list.push(newItem);
          self.saveMockData();
          return newItem;
        }
      },

      async delete(args: any) {
        if (!self.useMock && self.prisma)
          return (self.prisma as any)[singleKey].delete(args);

        const list = self.data[collectionKey] || [];
        const index = list.findIndex((item: any) =>
          self.matchFilter(item, args.where),
        );
        if (index === -1) throw new Error('Record to delete not found.');

        const deleted = list[index];
        self.data[collectionKey].splice(index, 1);
        self.saveMockData();
        return deleted;
      },
    };
  }

  // Simple query filtering engine
  private matchFilter(item: any, filter: any): boolean {
    for (const key of Object.keys(filter)) {
      const val = filter[key];
      if (val && typeof val === 'object' && !Array.isArray(val)) {
        if (val.in) {
          if (!val.in.includes(item[key])) return false;
        } else if (val.gte) {
          if (new Date(item[key]) < new Date(val.gte)) return false;
        } else {
          // Nested match
          if (!this.matchFilter(item[key], val)) return false;
        }
      } else {
        if (item[key] !== val) return false;
      }
    }
    return true;
  }

  // Resolves relations by linking collections in-memory
  private resolveIncludes(item: any, include: any): any {
    if (!include) return item;
    const resolved = { ...item };

    if (include.devices) {
      resolved.devices = this.data.devices.filter(
        (d: any) => d.userId === item.id,
      );
    }
    if (include.sessions) {
      resolved.sessions = this.data.sessions.filter(
        (s: any) => s.userId === item.id,
      );
    }
    if (include.proofs) {
      resolved.proofs = this.data.proofs.filter(
        (p: any) => p.userId === item.id,
      );
    }
    if (include.auditLogs) {
      resolved.auditLogs = this.data.auditLogs.filter(
        (a: any) => a.userId === item.id,
      );
    }
    if (include.user) {
      resolved.user = this.data.users.find((u: any) => u.id === item.userId);
    }

    return resolved;
  }
}
