import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { createClient, RedisClientType } from 'redis';

@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
  private client: RedisClientType | null = null;
  private memoryDb = new Map<
    string,
    { value: string; expiresAt: number | null }
  >();

  async onModuleInit() {
    const url = process.env.REDIS_URL || 'redis://localhost:6379';
    this.client = createClient({
      url,
      socket: {
        reconnectStrategy: false,
      },
    });

    this.client.on('error', (err) => {
      // Catch connection issues silently and flag fallback mode
      this.client = null;
    });

    try {
      await this.client.connect();
      console.log('Connected to Redis server successfully');
    } catch (err) {
      console.warn(
        'Could not connect to Redis - falling back to in-memory cache',
      );
      this.client = null;
    }
  }

  async onModuleDestroy() {
    if (this.client) {
      try {
        await this.client.disconnect();
      } catch (e) {}
    }
  }

  async set(key: string, value: string, ttlSeconds?: number): Promise<void> {
    if (this.client) {
      try {
        if (ttlSeconds) {
          await this.client.set(key, value, { EX: ttlSeconds });
        } else {
          await this.client.set(key, value);
        }
        return;
      } catch (e) {
        this.client = null;
      }
    }

    // In-memory fallback
    const expiresAt = ttlSeconds ? Date.now() + ttlSeconds * 1000 : null;
    this.memoryDb.set(key, { value, expiresAt });
  }

  async get(key: string): Promise<string | null> {
    if (this.client) {
      try {
        return await this.client.get(key);
      } catch (e) {
        this.client = null;
      }
    }

    // In-memory fallback
    const item = this.memoryDb.get(key);
    if (!item) return null;
    if (item.expiresAt && item.expiresAt < Date.now()) {
      this.memoryDb.delete(key);
      return null;
    }
    return item.value;
  }

  async del(key: string): Promise<void> {
    if (this.client) {
      try {
        await this.client.del(key);
        return;
      } catch (e) {
        this.client = null;
      }
    }

    // In-memory fallback
    this.memoryDb.delete(key);
  }
}
