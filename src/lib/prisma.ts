import 'server-only'
import { PrismaClient } from '@prisma/client'
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3'

function getDbPath(): string {
  const dbUrl = process.env.DATABASE_URL ?? 'file:./bookcraft.db'
  return dbUrl.replace(/^file:/, '')
}

function createPrismaClient() {
  const dbPath = getDbPath()
  const adapter = new PrismaBetterSqlite3({ url: dbPath })

  return new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  })
}

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient | undefined }

export const prisma = globalForPrisma.prisma ?? createPrismaClient()

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma

// PRAGMAs SQLite — restaurados após refatoração para PrismaBetterSqlite3 (regressão Sprint 1 / W6)
// PRAGMA foreign_keys=ON é crítico para garantir onDelete: Cascade do schema
prisma.$executeRawUnsafe('PRAGMA journal_mode=WAL').catch((e) => console.error('[Prisma PRAGMA]', e))
prisma.$executeRawUnsafe('PRAGMA synchronous=NORMAL').catch((e) => console.error('[Prisma PRAGMA]', e))
prisma.$executeRawUnsafe('PRAGMA foreign_keys=ON').catch((e) => console.error('[Prisma PRAGMA]', e))
