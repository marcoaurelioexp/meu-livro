import 'server-only'
import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient | undefined }

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  })

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma

// SQLite performance pragmas — fire and forget
void prisma.$executeRawUnsafe('PRAGMA journal_mode=WAL').catch(() => {})
void prisma.$executeRawUnsafe('PRAGMA synchronous=NORMAL').catch(() => {})
void prisma.$executeRawUnsafe('PRAGMA foreign_keys=ON').catch(() => {})
