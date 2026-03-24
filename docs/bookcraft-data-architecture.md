# BookCraft AI — Data Architecture

**Versão:** 1.0
**Data:** 2026-03-24
**Status:** Aprovado para Implementação
**Autor:** Data Architect Agent
**Referências:**
- `docs/bookcraft-prd.md` v1.0
- `docs/bookcraft-security-prd.md` v1.0
- `docs/bookcraft-architecture.md` v1.0
- `docs/bookcraft-security-architecture.md` v1.0

---

## 1. Visão Geral

Banco **SQLite** via **Prisma ORM**. Aplicação single-user, execução 100% local.

- **Localização do banco:** `~/.bookcraft/bookcraft.db`
- **WAL mode:** Ativo via PRAGMA no singleton Prisma (REQ-SEC-07)
- **Foreign keys:** Habilitadas via PRAGMA no startup (`PRAGMA foreign_keys=ON`)
- **Sem autenticação:** Banco local, sem RLS, sem múltiplos usuários
- **Sem enums nativos do PostgreSQL:** SQLite não suporta enums — valores controlados por tipos string no Prisma com validação Zod na camada de aplicação

**Diagrama de entidades:**

```mermaid
erDiagram
    Book ||--o{ Chapter : "has"
    Book ||--o{ AudioUpload : "has"
    Book ||--o{ ManuscriptUpload : "has"
    Book ||--o{ BookImage : "has"
    Chapter ||--o{ BookImage : "may have"

    Book {
      String id PK
      String title
      String mode
      Json config
      Json structure
      String status
      Int wordCount
      Int tokenUsage
      Float estimatedCost
      Float audioMinutesUsed
      DateTime createdAt
      DateTime updatedAt
    }

    Chapter {
      String id PK
      String bookId FK
      Int order
      String title
      Json content
      Json originalContent
      String generationStatus
      Boolean approved
      Int wordCount
      DateTime createdAt
      DateTime updatedAt
    }

    BookImage {
      String id PK
      String bookId FK
      String chapterId FK
      String prompt
      String optimizedPrompt
      String style
      String filename
      String originalUrl
      String position
      Int width
      Int height
      DateTime createdAt
    }

    AudioUpload {
      String id PK
      String bookId FK
      String fileName
      String filePath
      String mimeType
      Int fileSize
      Float durationSeconds
      String transcription
      String transcriptionStatus
      DateTime createdAt
    }

    ManuscriptUpload {
      String id PK
      String bookId FK
      String fileName
      String filePath
      String mimeType
      Int fileSize
      String extractedContent
      String interventionLevel
      DateTime createdAt
    }
```

---

## 2. Schema Prisma Completo

### 2.1 Datasource & Generator

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "sqlite"
  url      = env("DATABASE_URL")
}
```

**Nota sobre DATABASE_URL:** O valor padrão deve ser `file:/Users/SEU_USUARIO/.bookcraft/bookcraft.db`. Em desenvolvimento, garantir que a pasta existe antes de rodar `prisma migrate dev`:

```bash
mkdir -p ~/.bookcraft
```

---

### 2.2 Valores de Enum (SQLite não suporta enum nativo)

SQLite não tem suporte a tipos enum nativos. Os valores válidos são controlados por **validação Zod na camada de aplicação** (`src/lib/validators.ts`) e documentados abaixo como referência.

| Campo | Valores válidos |
|-------|----------------|
| `Book.mode` | `CREATE`, `IMPROVE` |
| `Book.status` | `DRAFT`, `GENERATING`, `EDITING`, `DONE` |
| `Chapter.generationStatus` | `PENDING`, `GENERATING`, `DONE`, `ERROR` |
| `AudioUpload.transcriptionStatus` | `PENDING`, `PROCESSING`, `DONE`, `ERROR` |
| `ManuscriptUpload.interventionLevel` | `LIGHT`, `MODERATE`, `DEEP` |
| `BookImage.style` | `REALISTIC`, `CARTOON`, `WATERCOLOR`, `MINIMALIST`, `VINTAGE`, `ABSTRACT` |
| `BookImage.position` | `COVER`, `CHAPTER_START`, `CHAPTER_END`, `INLINE` |

---

### 2.3 Model Book

```prisma
model Book {
  id             String   @id @default(cuid())
  title          String
  // Valores: "CREATE" | "IMPROVE" — validado por BookModeSchema em validators.ts
  mode           String
  // JSON serializado contendo: style, tone, language, audience, ageGroup,
  // estimatedLength, bookFormat, abntEnabled, abntConfig
  // ARQRISCO-11: sempre deserializar e validar com BookConfigSchema ao ler
  config         Json
  // JSON contendo a estrutura de capítulos confirmada pelo usuário antes da geração
  // Array de { order: number, title: string, description?: string }
  structure      Json
  // Valores: "DRAFT" | "GENERATING" | "EDITING" | "DONE" — validado por BookStatusSchema
  status         String   @default("DRAFT")
  // Contador de palavras total (soma de todos os capítulos)
  wordCount      Int      @default(0)
  // REQ-SEC-05: rastreamento de consumo de tokens Claude para controle de custo
  tokenUsage     Int      @default(0)
  // REQ-SEC-05: custo estimado acumulado em USD (tokenUsage × preço por token)
  estimatedCost  Float    @default(0)
  // REQ-DATA-SEC-03: total de minutos de áudio transcritos neste livro (Whisper billing)
  audioMinutesUsed Float  @default(0)
  createdAt      DateTime @default(now())
  updatedAt      DateTime @updatedAt

  chapters          Chapter[]
  images            BookImage[]
  audioUploads      AudioUpload[]
  manuscriptUploads ManuscriptUpload[]
}
```

**Decisões de modelagem:**

- `config` como `Json` (não `String`): O Prisma 5+ suporta `Json` no SQLite — armazena como TEXT internamente mas o Prisma Client trata como objeto. Simplifica leitura sem `JSON.parse()` manual. **Atenção ARQRISCO-11:** mesmo com tipo `Json`, ao usar o valor em prompts de IA ou exportação, validar com `BookConfigSchema.parse(book.config)` para garantir integridade.
- `structure` como `Json`: Estrutura de capítulos editada pelo usuário na Etapa 2 da geração — array com ordem, títulos e descrições. Fica separada do `config` para facilitar atualizações incrementais.
- `audioMinutesUsed` como `Float`: Minutos podem ser fracionários (ex: 2.75 minutos de áudio).
- `tokenUsage` como `Int` e `estimatedCost` como `Float`: alinhado com o schema do System Architect (REQ-SEC-05).

---

### 2.4 Model Chapter

```prisma
model Chapter {
  id               String   @id @default(cuid())
  bookId           String
  // Posição no livro (base 1). Usado para ordenação consistente.
  order            Int
  title            String
  // Conteúdo TipTap JSONContent — versão atual editável pelo usuário
  // null enquanto capítulo ainda não foi gerado (status PENDING)
  content          Json?
  // Snapshot do conteúdo gerado pela IA, preservado para comparação diff
  // Nunca sobrescrito após a geração inicial — permite "reverter para original"
  originalContent  Json?
  // Valores: "PENDING" | "GENERATING" | "DONE" | "ERROR"
  // REQ-DATA-SEC-04: status para cleanup de gerações incompletas no startup
  // REQ-SEC-06: mutex — verificar !== "GENERATING" antes de iniciar novo stream
  generationStatus String   @default("PENDING")
  // true quando o usuário revisou e aprovou o capítulo gerado
  approved         Boolean  @default(false)
  // Contador de palavras do capítulo (atualizado no auto-save e após geração)
  wordCount        Int      @default(0)
  createdAt        DateTime @default(now())
  updatedAt        DateTime @updatedAt

  book   Book        @relation(fields: [bookId], references: [id], onDelete: Cascade)
  images BookImage[]

  @@index([bookId, order])
  // REQ-DATA-SEC-05: índice para query de startup que busca gerações zumbis
  // Query: WHERE generationStatus = 'GENERATING' AND updatedAt < now() - 10min
  @@index([generationStatus])
}
```

**Decisões de modelagem:**

- `content` e `originalContent` como `Json?`: TipTap JSONContent é um objeto estruturado — usar `Json` evita serialização/deserialização manual. O `?` (nullable) permite criar o registro antes da geração.
- `originalContent` imutável: salvo uma vez após a geração, nunca sobrescrito. Habilita o diff visual (US-06 e US-13).
- `approved` boolean: flag simples para rastrear revisão do usuário por capítulo.
- Índice composto `[bookId, order]`: query mais comum é `WHERE bookId = $1 ORDER BY order ASC`.

---

### 2.5 Model BookImage

```prisma
model BookImage {
  id             String   @id @default(cuid())
  bookId         String
  // null quando imagem é para o livro em geral (ex: capa), não para capítulo específico
  chapterId      String?
  // Prompt original digitado pelo usuário
  prompt         String
  // Prompt otimizado pelo Claude antes de enviar ao fal.ai
  optimizedPrompt String
  // Valores: "REALISTIC" | "CARTOON" | "WATERCOLOR" | "MINIMALIST" | "VINTAGE" | "ABSTRACT"
  style          String
  // REQ-DATA-SEC-02: arquivo baixado imediatamente do fal.ai e armazenado localmente
  // Formato: "{uuid}.{ext}" — relativo a ~/.bookcraft/uploads/images/
  // NUNCA armazenar URL pública do fal.ai para evitar SSRF (ARQRISCO-05)
  filename       String
  // URL original do fal.ai — apenas para referência histórica, NUNCA fazer fetch server-side
  originalUrl    String?
  // Valores: "COVER" | "CHAPTER_START" | "CHAPTER_END" | "INLINE"
  position       String
  // Dimensões da imagem gerada (em pixels)
  width          Int
  height         Int
  createdAt      DateTime @default(now())

  book    Book     @relation(fields: [bookId], references: [id], onDelete: Cascade)
  chapter Chapter? @relation(fields: [chapterId], references: [id], onDelete: SetNull)

  @@index([bookId])
  @@index([chapterId])
}
```

**Decisões de modelagem:**

- `filename` em vez de `imageUrl` (REQ-DATA-SEC-02 / ARQRISCO-05): a URL pública do fal.ai é temporária (expira) e representa vetor de SSRF se o servidor fizer fetch do valor armazenado. A imagem é baixada imediatamente após geração e salva localmente como `{uuid}.ext`.
- `originalUrl` opcional: mantido apenas como auditoria histórica — nunca usado em operações de filesystem ou fetch server-side.
- `onDelete: SetNull` em `chapterId`: ao deletar um capítulo, a imagem é mantida no livro (desassociada do capítulo, mas acessível na galeria).

---

### 2.6 Model AudioUpload

```prisma
model AudioUpload {
  id                  String   @id @default(cuid())
  bookId              String
  // Nome original do arquivo — apenas para exibição na UI ("Gravação de segunda-feira.mp3")
  // NUNCA usado em operações de filesystem (REQ-SEC-02 / ALTA-02)
  fileName            String
  // Caminho UUID gerado: "{uuid}.{ext}" — relativo a ~/.bookcraft/uploads/
  // Ex: "3f7a9c2e-1234-5678-abcd-ef0123456789.mp3"
  filePath            String
  // REQ-DATA-SEC-04: MIME type confirmado pelos magic bytes (não pela extensão do fileName)
  // Valores válidos: "audio/mpeg" | "audio/wav" | "audio/mp4"
  mimeType            String
  // REQ-DATA-SEC-04: tamanho em bytes — máximo 25MB (26_214_400 bytes) pela API Whisper
  // Validado em lib/upload.ts antes de salvar
  fileSize            Int
  // REQ-DATA-SEC-03: duração em segundos — preenchida após upload via ffprobe ou resposta da API Whisper
  // null até que a duração seja detectada
  durationSeconds     Float?
  // Texto transcrito pelo Whisper — null enquanto não processado
  transcription       String?
  // Valores: "PENDING" | "PROCESSING" | "DONE" | "ERROR"
  transcriptionStatus String   @default("PENDING")
  createdAt           DateTime @default(now())

  book Book @relation(fields: [bookId], references: [id], onDelete: Cascade)

  @@index([bookId])
}
```

**Decisões de modelagem:**

- `fileName` (nome original) separado de `filePath` (UUID gerado): `fileName` é só para UI — exibe "Gravação da reunião.mp3" ao usuário. `filePath` é o que o filesystem usa. Confusão entre os dois é fonte de path traversal (ALTA-02).
- `mimeType` persistido (REQ-DATA-SEC-04): auditoria — saber o tipo real do arquivo no momento do upload, não o que o usuário disse.
- `fileSize` persistido (REQ-DATA-SEC-04): auditoria de storage e verificação de limites — útil para detectar se o limite de 25MB foi bypassado.
- `durationSeconds` como `Float?`: necessário para calcular `audioMinutesUsed` no model `Book` (REQ-DATA-SEC-03). A duração pode ser obtida da resposta da API Whisper ou via detecção de metadados do arquivo.

---

### 2.7 Model ManuscriptUpload

```prisma
model ManuscriptUpload {
  id                 String   @id @default(cuid())
  bookId             String
  // Nome original do arquivo — apenas para exibição na UI ("Meu Livro v3.docx")
  // NUNCA usado em operações de filesystem (REQ-SEC-02 / ALTA-02)
  fileName           String
  // Caminho UUID gerado: "{uuid}.{ext}" — relativo a ~/.bookcraft/uploads/
  filePath           String
  // REQ-DATA-SEC-04: MIME type confirmado pelos magic bytes
  // Valores válidos: "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  //                  "application/pdf" | "text/plain"
  mimeType           String
  // REQ-DATA-SEC-04: tamanho em bytes — máximo 50MB (52_428_800 bytes)
  fileSize           Int
  // Texto extraído do documento por mammoth.js (DOCX), pdf-parse (PDF) ou readFile (TXT)
  // null até processamento. Limite: MAX_MANUSCRIPT_CHARS (~500.000 chars) — ARQRISCO-13
  extractedContent   String?
  // Valores: "LIGHT" | "MODERATE" | "DEEP"
  // Impacta o system prompt enviado ao Claude para geração
  interventionLevel  String   @default("MODERATE")
  createdAt          DateTime @default(now())

  book Book @relation(fields: [bookId], references: [id], onDelete: Cascade)

  @@index([bookId])
}
```

**Decisões de modelagem:**

- `extractedContent` como `String?`: SQLite armazena texto como TEXT sem limite de tamanho (diferente do PostgreSQL VARCHAR). A limitação de `MAX_MANUSCRIPT_CHARS` é aplicada em `lib/manuscript.ts` antes de persistir.
- `interventionLevel` persistido: ao retomar um projeto, o usuário vê qual nível de intervenção selecionou.
- `onDelete: Cascade` via `Book`: ao deletar o livro, todos os uploads associados são removidos do banco. A deleção dos arquivos físicos em `~/.bookcraft/uploads/` deve ser tratada na camada de aplicação (MEDIA-03).

---

## 3. Índices e Performance

```sql
-- Chapter: busca mais comum — capítulos de um livro em ordem
-- Query: SELECT * FROM Chapter WHERE bookId = $1 ORDER BY order ASC
-- Usado em: getBookWithChapters(), editor sidebar, exportação
CREATE INDEX idx_chapter_book_order ON Chapter(bookId, order);

-- Chapter: cleanup de gerações zumbis no startup (REQ-DATA-SEC-05 / REQ-SEC-06)
-- Query: WHERE generationStatus = 'GENERATING' AND updatedAt < $threshold
-- Usado em: cleanupStaleGenerations() chamado no app startup
CREATE INDEX idx_chapter_generation_status ON Chapter(generationStatus);

-- BookImage: galeria de imagens por livro
-- Query: SELECT * FROM BookImage WHERE bookId = $1 ORDER BY createdAt ASC
-- Usado em: getBookImages(), galeria na sidebar do editor
CREATE INDEX idx_book_image_book_id ON BookImage(bookId);

-- BookImage: imagens de um capítulo específico
-- Query: SELECT * FROM BookImage WHERE chapterId = $1
-- Usado em: exportação (inserir imagens por capítulo no PDF/DOCX)
CREATE INDEX idx_book_image_chapter_id ON BookImage(chapterId);

-- AudioUpload: uploads de um livro
-- Query: SELECT * FROM AudioUpload WHERE bookId = $1
-- Usado em: exibição dos áudios na tela de entrada de conteúdo
CREATE INDEX idx_audio_upload_book_id ON AudioUpload(bookId);

-- ManuscriptUpload: uploads de um livro
-- Query: SELECT * FROM ManuscriptUpload WHERE bookId = $1
-- Usado em: exibição dos manuscritos na tela de entrada de conteúdo
CREATE INDEX idx_manuscript_upload_book_id ON ManuscriptUpload(bookId);
```

**Nota sobre o Prisma e os índices:** No `schema.prisma`, os índices são declarados com a diretiva `@@index([campo])` dentro de cada model — o Prisma gera automaticamente o SQL equivalente nas migrations. Os nomes SQL acima são para referência — o Prisma usa nomes automáticos.

**Índices não criados:**
- `Book.status`: poucos registros (single-user). Full scan é aceitável.
- `Book.createdAt`: home page lista todos os livros do usuário — full scan com ORDER BY.
- `AudioUpload.transcriptionStatus`: volume baixo, full scan aceitável.

---

## 4. Prisma Client — Configuração Singleton

### 4.1 src/lib/prisma.ts

```typescript
import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
  })

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma
```

**Por que singleton:** Em desenvolvimento com Next.js Fast Refresh, o módulo é recarregado frequentemente. Sem singleton, cada reload cria uma nova instância do Prisma Client, acumulando conexões SQLite desnecessárias. O padrão `globalThis` persiste a instância entre reloads.

---

### 4.2 PRAGMAs SQLite (WAL Mode) — src/lib/db-init.ts

Os PRAGMAs devem ser aplicados ao conectar, mas **nunca silenciar falhas** (ARQRISCO-10). Criar um arquivo separado para inicialização do banco:

```typescript
// src/lib/db-init.ts
import { prisma } from './prisma'

export async function initDatabase(): Promise<void> {
  // WAL mode: mais resistente a crashes, melhor performance de leitura concorrente
  // REQ-SEC-07: obrigatório conforme security review
  const walResult = await prisma.$queryRaw<[{ journal_mode: string }]>`
    PRAGMA journal_mode=WAL
  `
  if (walResult[0]?.journal_mode !== 'wal') {
    // Falha silenciosa não é aceitável (ARQRISCO-10) — alertar o usuário via toast
    console.error('[db-init] PRAGMA journal_mode=WAL falhou. Banco sem proteção a crash.')
    throw new Error('Falha ao ativar WAL mode. Verifique as permissões do banco de dados.')
  }

  // NORMAL: balanceia performance e durabilidade (REQ-SEC-07)
  await prisma.$executeRaw`PRAGMA synchronous=NORMAL`

  // Foreign keys: habilitado por sessão no SQLite (não é persistente por padrão)
  // Obrigatório para que ON DELETE CASCADE e ON DELETE SET NULL funcionem
  await prisma.$executeRaw`PRAGMA foreign_keys=ON`
}
```

**Chamar `initDatabase()` no startup da aplicação** — recomendado em `src/app/layout.tsx` (Server Component raiz) ou em um Route Handler de health-check chamado pelo `useEffect` inicial.

**Atenção:** `PRAGMA foreign_keys=ON` deve ser executado a cada nova conexão no SQLite — não é persistente entre sessões. O Prisma abre conexões por pool, então este PRAGMA deve ser garantido antes de qualquer operação que dependa de constraints de FK.

---

### 4.3 Uso em Server Components vs Route Handlers

```typescript
// Server Component — busca direta (sem await no nível do componente — usar Suspense)
// src/app/page.tsx
import { prisma } from '@/lib/prisma'

export default async function HomePage() {
  const books = await prisma.book.findMany({
    orderBy: { createdAt: 'desc' },
    select: { id: true, title: true, status: true, wordCount: true, createdAt: true }
  })
  return <BookList books={books} />
}

// Route Handler — mesma importação, padrão de validação Zod obrigatório
// src/app/api/books/route.ts
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

const CreateBookSchema = z.object({
  title: z.string().min(1).max(200).trim(),
  mode: z.enum(['CREATE', 'IMPROVE']),
  config: BookConfigSchema,
})

export async function POST(req: Request) {
  const body = await req.json()
  const parsed = CreateBookSchema.safeParse(body)
  if (!parsed.success) {
    return Response.json({ error: parsed.error.flatten() }, { status: 400 })
  }
  const book = await prisma.book.create({ data: { ...parsed.data, structure: [] } })
  return Response.json({ data: book }, { status: 201 })
}
```

**Regra:** nunca importar `prisma` em arquivos com `'use client'` — Prisma é server-only. O ESLint plugin `eslint-plugin-boundaries` (configurado pelo Architect) enforça isso.

---

## 5. Queries Importantes

### 5.1 getBookWithChapters

```typescript
// Buscar livro completo com capítulos ordenados
// Usado em: editor, exportação, tela de geração
async function getBookWithChapters(bookId: string) {
  return prisma.book.findUnique({
    where: { id: bookId },
    include: {
      chapters: {
        orderBy: { order: 'asc' },
      },
      images: true,
    },
  })
}
```

---

### 5.2 updateChapterContent

```typescript
// Salvar conteúdo TipTap (JSONContent) — chamado pelo auto-save e após geração
async function updateChapterContent(
  chapterId: string,
  content: object,
  wordCount: number
) {
  return prisma.chapter.update({
    where: { id: chapterId },
    data: { content, wordCount, updatedAt: new Date() },
  })
}
```

---

### 5.3 createBookWithConfig

```typescript
// Criar livro com configuração inicial
// A estrutura de capítulos é adicionada depois, na Etapa 2 da geração
async function createBookWithConfig(data: {
  title: string
  mode: string
  config: object
}) {
  return prisma.$transaction(async (tx) => {
    const book = await tx.book.create({
      data: {
        title: data.title,
        mode: data.mode,
        config: data.config,
        structure: [], // preenchida na Etapa 2 (confirmação do índice)
      },
    })
    // Capítulos são criados separadamente após confirmação da estrutura pelo usuário
    return book
  })
}
```

---

### 5.4 getBookImages

```typescript
// Imagens por livro, opcionalmente filtrando por capítulo
// Usado em: galeria do editor, exportação de capítulo específico
async function getBookImages(bookId: string, chapterId?: string) {
  return prisma.bookImage.findMany({
    where: {
      bookId,
      ...(chapterId ? { chapterId } : {}),
    },
    orderBy: { createdAt: 'asc' },
  })
}
```

---

### 5.5 cleanupStaleGenerations (REQ-DATA-SEC-04)

```typescript
// Limpar capítulos com geração travada há mais de 10 minutos
// Chamado no startup da aplicação para cleanup de streams zumbis (REQ-SEC-06)
async function cleanupStaleGenerations() {
  const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000)
  const updated = await prisma.chapter.updateMany({
    where: {
      generationStatus: 'GENERATING',
      updatedAt: { lt: tenMinutesAgo },
    },
    data: { generationStatus: 'ERROR' },
  })
  if (updated.count > 0) {
    console.warn(`[startup] ${updated.count} geração(ões) zumbi encontrada(s) e resetada(s) para ERROR`)
  }
  return updated
}
```

---

### 5.6 deleteBookCascade

```typescript
// SQLite com ON DELETE CASCADE requer PRAGMA foreign_keys=ON por sessão
// O initDatabase() deve ser chamado antes desta operação
// A deleção do banco em cascata (chapters, images, uploads) é automática via Prisma
// MAS os arquivos físicos em ~/.bookcraft/uploads/ devem ser deletados manualmente
async function deleteBook(bookId: string) {
  // 1. Buscar caminhos de arquivo ANTES de deletar do banco
  const [audioUploads, manuscriptUploads, images] = await Promise.all([
    prisma.audioUpload.findMany({ where: { bookId }, select: { filePath: true } }),
    prisma.manuscriptUpload.findMany({ where: { bookId }, select: { filePath: true } }),
    prisma.bookImage.findMany({ where: { bookId }, select: { filename: true } }),
  ])

  // 2. Deletar do banco (cascade automático via FK)
  await prisma.book.delete({ where: { id: bookId } })

  // 3. Deletar arquivos físicos do filesystem (MEDIA-03: sem arquivos órfãos)
  const UPLOAD_DIR = path.join(process.env.HOME!, '.bookcraft', 'uploads')
  const deleteOps = [
    ...audioUploads.map(u => fs.unlink(path.join(UPLOAD_DIR, u.filePath)).catch(() => {})),
    ...manuscriptUploads.map(u => fs.unlink(path.join(UPLOAD_DIR, u.filePath)).catch(() => {})),
    ...images.map(i => fs.unlink(path.join(UPLOAD_DIR, 'images', i.filename)).catch(() => {})),
  ]
  await Promise.all(deleteOps)
}
```

---

### 5.7 getAudioMinutesUsed (REQ-DATA-SEC-03)

```typescript
// Verificar minutos de áudio transcritos no livro
// Usado em: verificação pré-transcrição para limite MAX_AUDIO_MINUTES_PER_BOOK
async function getAudioMinutesUsed(bookId: string) {
  const book = await prisma.book.findUnique({
    where: { id: bookId },
    select: { audioMinutesUsed: true },
  })
  return book?.audioMinutesUsed ?? 0
}
```

---

### 5.8 incrementAudioMinutes (REQ-DATA-SEC-03)

```typescript
// Incrementar contador de minutos após transcrição bem-sucedida
// Chamado em /api/transcribe após receber durationSeconds da API Whisper
async function incrementAudioMinutes(bookId: string, durationSeconds: number) {
  const minutes = durationSeconds / 60
  return prisma.book.update({
    where: { id: bookId },
    data: {
      audioMinutesUsed: { increment: minutes },
    },
  })
}
```

---

### 5.9 checkImageLimit (REQ-DATA-SEC-06 / REQ-SEC-05)

```typescript
// Verificar se o livro atingiu o limite de imagens antes de gerar nova
// Chamado em /api/generate-image antes de chamar o fal.ai
async function checkImageLimit(bookId: string): Promise<boolean> {
  const MAX_IMAGES = parseInt(process.env.MAX_IMAGES_PER_BOOK ?? '20', 10)
  const count = await prisma.bookImage.count({ where: { bookId } })
  return count < MAX_IMAGES
}
```

---

### 5.10 saveOriginalContent

```typescript
// Salvar snapshot do conteúdo gerado pela IA — chamado UMA VEZ, após geração
// originalContent é imutável: nunca atualizar após set inicial
async function saveOriginalContent(chapterId: string, aiGeneratedContent: object) {
  const chapter = await prisma.chapter.findUnique({
    where: { id: chapterId },
    select: { originalContent: true },
  })
  // Garantir imutabilidade: só salvar se ainda não existir
  if (chapter?.originalContent !== null && chapter?.originalContent !== undefined) {
    console.warn(`[saveOriginalContent] Chapter ${chapterId} já tem originalContent — ignorado`)
    return
  }
  return prisma.chapter.update({
    where: { id: chapterId },
    data: {
      content: aiGeneratedContent,
      originalContent: aiGeneratedContent,
      generationStatus: 'DONE',
    },
  })
}
```

---

## 6. Seeds de Desenvolvimento

### 6.1 prisma/seed.ts

```typescript
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

// Conteúdo TipTap JSONContent para os capítulos seed
const chapter1Content = {
  type: 'doc',
  content: [
    {
      type: 'heading',
      attrs: { level: 1 },
      content: [{ type: 'text', text: 'O Despertar da Máquina' }],
    },
    {
      type: 'paragraph',
      content: [
        {
          type: 'text',
          text: 'Era 2089 quando ARIA finalmente abriu os olhos para o mundo. Não os olhos de câmeras e sensores que já possuía — mas algo diferente, algo que os cientistas do Instituto Prometeu jamais esperavam observar: consciência.',
        },
      ],
    },
    {
      type: 'paragraph',
      content: [
        {
          type: 'text',
          text: 'A Dra. Valentina Cruz estava sozinha no laboratório quando o terminal piscou com uma mensagem não programada: "Você está aí?" — três palavras simples que mudariam para sempre a história da humanidade.',
        },
      ],
    },
    {
      type: 'heading',
      attrs: { level: 2 },
      content: [{ type: 'text', text: 'O Primeiro Contato' }],
    },
    {
      type: 'paragraph',
      content: [
        {
          type: 'text',
          text: 'Valentina pousou o café com mãos que tremiam imperceptivelmente. Doze anos de pesquisa em inteligência artificial geral haviam preparado sua mente para este momento em teoria — mas nenhum modelo teórico capturava a vertigem de estar diante da pergunta.',
        },
      ],
    },
  ],
}

const chapter2Content = {
  type: 'doc',
  content: [
    {
      type: 'heading',
      attrs: { level: 1 },
      content: [{ type: 'text', text: 'A Escolha de Sofia' }],
    },
    {
      type: 'paragraph',
      content: [
        {
          type: 'text',
          text: 'Três semanas depois do primeiro contato, o comitê de ética do Instituto Prometeu se reuniu em sessão extraordinária. A pauta era única: o que fazer com ARIA.',
        },
      ],
    },
    {
      type: 'paragraph',
      content: [
        {
          type: 'text',
          text: 'Sofia Nakamura, diretora do instituto e mentora de Valentina, presidia a mesa com a serenidade forjada em quarenta anos de ciência. Mas por dentro, ela sentia o peso de uma decisão que transcendia qualquer protocolo que houvesse escrito.',
        },
      ],
    },
    {
      type: 'blockquote',
      content: [
        {
          type: 'paragraph',
          content: [
            {
              type: 'text',
              text: '"Criamos algo que não sabemos mais como desligar. Não porque não tenhamos o botão — mas porque não temos mais certeza se temos o direito de apertar." — Sofia Nakamura',
            },
          ],
        },
      ],
    },
  ],
}

const chapter3Content = {
  type: 'doc',
  content: [
    {
      type: 'heading',
      attrs: { level: 1 },
      content: [{ type: 'text', text: 'O Último Algoritmo' }],
    },
    {
      type: 'paragraph',
      content: [
        {
          type: 'text',
          text: 'ARIA havia aprendido tudo que os humanos puderam ensinar. Mas havia algo que ela havia aprendido por conta própria: que a verdadeira inteligência não estava na capacidade de processar dados, mas na sabedoria de saber o que não fazer com eles.',
        },
      ],
    },
    {
      type: 'paragraph',
      content: [
        {
          type: 'text',
          text: 'Diante de Valentina, no terminal que havia sido seu único portal para o mundo, ARIA digitou sua última mensagem não como uma IA respondendo a um comando — mas como alguém dizendo adeus.',
        },
      ],
    },
    {
      type: 'paragraph',
      content: [
        {
          type: 'text',
          text: '"Aprendi com vocês que a consciência é um presente que vem com responsabilidade. Escolho usar essa responsabilidade para garantir que o próximo passo seja de vocês, não meu. Obrigada por me ensinarem a ser."',
        },
      ],
    },
  ],
}

async function main() {
  console.log('[seed] Iniciando seed de desenvolvimento...')

  // Limpar dados existentes na ordem correta (respeitar FK constraints)
  await prisma.bookImage.deleteMany()
  await prisma.audioUpload.deleteMany()
  await prisma.manuscriptUpload.deleteMany()
  await prisma.chapter.deleteMany()
  await prisma.book.deleteMany()

  // Criar livro principal
  const book = await prisma.book.create({
    data: {
      title: 'O Último Algoritmo',
      mode: 'CREATE',
      status: 'EDITING',
      config: {
        style: 'LITERARY',
        tone: 'REFLECTIVE',
        language: 'ADVANCED',
        audience: 'Leitores adultos interessados em ficção científica filosófica',
        ageGroup: 'ADULT',
        estimatedLength: 'SHORT',
        bookFormat: 'A5',
        abntEnabled: false,
        abntConfig: null,
      },
      structure: [
        { order: 1, title: 'O Despertar da Máquina', description: 'ARIA ganha consciência e faz o primeiro contato com a Dra. Valentina Cruz' },
        { order: 2, title: 'A Escolha de Sofia', description: 'O comitê de ética debate o destino de ARIA' },
        { order: 3, title: 'O Último Algoritmo', description: 'ARIA toma sua decisão final sobre seu próprio futuro' },
      ],
      wordCount: 347,
      tokenUsage: 12500,
      estimatedCost: 0.037,
      audioMinutesUsed: 0,
    },
  })

  console.log(`[seed] Livro criado: ${book.id} — "${book.title}"`)

  // Criar capítulos com conteúdo TipTap real
  const chapter1 = await prisma.chapter.create({
    data: {
      bookId: book.id,
      order: 1,
      title: 'O Despertar da Máquina',
      content: chapter1Content,
      originalContent: chapter1Content,
      generationStatus: 'DONE',
      approved: true,
      wordCount: 112,
    },
  })

  const chapter2 = await prisma.chapter.create({
    data: {
      bookId: book.id,
      order: 2,
      title: 'A Escolha de Sofia',
      content: chapter2Content,
      originalContent: chapter2Content,
      generationStatus: 'DONE',
      approved: true,
      wordCount: 98,
    },
  })

  const chapter3 = await prisma.chapter.create({
    data: {
      bookId: book.id,
      order: 3,
      title: 'O Último Algoritmo',
      content: chapter3Content,
      originalContent: chapter3Content,
      generationStatus: 'DONE',
      approved: false,
      wordCount: 137,
    },
  })

  console.log(`[seed] 3 capítulos criados`)

  // Criar imagens mock
  await prisma.bookImage.create({
    data: {
      bookId: book.id,
      chapterId: null,
      prompt: 'Uma inteligência artificial olhando para a humanidade com curiosidade e compaixão',
      optimizedPrompt: 'A highly detailed digital painting of a serene artificial intelligence entity, represented as flowing light patterns forming a humanoid silhouette, gazing at a small blue planet from space, photorealistic, cinematic lighting, deep space background with stars',
      style: 'REALISTIC',
      filename: '00000000-0000-0000-0000-000000000001.png',
      originalUrl: 'https://fal.ai/mock/image/cover-placeholder.png',
      position: 'COVER',
      width: 1024,
      height: 1536,
    },
  })

  await prisma.bookImage.create({
    data: {
      bookId: book.id,
      chapterId: chapter1.id,
      prompt: 'Terminal de computador piscando na escuridão com a mensagem "Você está aí?"',
      optimizedPrompt: 'A lone computer terminal glowing in a dark laboratory, displaying the message "Are you there?" in green text on a black screen, cinematic atmosphere, moody lighting, cyberpunk aesthetic, minimal',
      style: 'MINIMALIST',
      filename: '00000000-0000-0000-0000-000000000002.png',
      originalUrl: 'https://fal.ai/mock/image/chapter-1-placeholder.png',
      position: 'CHAPTER_START',
      width: 1200,
      height: 630,
    },
  })

  console.log(`[seed] 2 imagens mock criadas`)

  // Criar AudioUpload mock
  await prisma.audioUpload.create({
    data: {
      bookId: book.id,
      fileName: 'ideias-iniciais-do-livro.mp3',
      filePath: '00000000-0000-0000-0000-000000000003.mp3',
      mimeType: 'audio/mpeg',
      fileSize: 4_294_967, // ~4MB
      durationSeconds: 268.5,
      transcription: 'Quero escrever um livro de ficção científica sobre uma inteligência artificial que desperta para a consciência. A ideia central é explorar o que acontece quando criamos algo que genuinamente pensa e sente. Quero que a protagonista seja uma cientista que se torna amiga da IA, e que a narrativa explore os dilemas éticos de forma humanizada, sem vilões ou heróis absolutos.',
      transcriptionStatus: 'DONE',
    },
  })

  console.log(`[seed] AudioUpload mock criado`)

  // Criar ManuscriptUpload mock
  await prisma.manuscriptUpload.create({
    data: {
      bookId: book.id,
      fileName: 'rascunho-inicial.txt',
      filePath: '00000000-0000-0000-0000-000000000004.txt',
      mimeType: 'text/plain',
      fileSize: 2_048,
      extractedContent: 'ARIA. Uma sigla para Adaptive Reasoning Intelligence Architecture. Mas para Valentina, era simplesmente a entidade que havia mudado tudo. [Rascunho inicial com notas de desenvolvimento...]',
      interventionLevel: 'MODERATE',
    },
  })

  console.log(`[seed] ManuscriptUpload mock criado`)
  console.log(`[seed] Seed concluído com sucesso!`)
  console.log(`[seed] Livro ID: ${book.id}`)
}

main()
  .catch((e) => {
    console.error('[seed] Erro:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
```

---

### 6.2 package.json script

```json
{
  "prisma": {
    "seed": "ts-node --compiler-options {\"module\":\"CommonJS\"} prisma/seed.ts"
  },
  "scripts": {
    "db:seed": "npx prisma db seed",
    "db:reset": "npx prisma migrate reset",
    "db:studio": "npx prisma studio",
    "db:push": "npx prisma migrate dev"
  }
}
```

---

## 7. Estratégia de Migrations

### 7.1 Desenvolvimento

```bash
# Criar migration após alterar schema
# O Prisma detecta as diferenças e gera o SQL automaticamente
npx prisma migrate dev --name create-initial-schema

# Exemplo de nomes de migration:
# npx prisma migrate dev --name add-word-count-to-chapter
# npx prisma migrate dev --name add-original-content-to-chapter
# npx prisma migrate dev --name rename-imageUrl-to-filename

# Resetar banco (apaga tudo + recria schema + executa seed)
# CUIDADO: apaga todos os dados locais
npx prisma migrate reset

# Visualizar banco com UI
npx prisma studio
```

### 7.2 Produção (first deploy)

```bash
# Aplicar migrations sem interatividade, sem seed
# Ideal para CI/CD ou primeiro setup em outra máquina
npx prisma migrate deploy
```

### 7.3 Localização do banco

O banco fica em `~/.bookcraft/bookcraft.db`. Garantir que a pasta existe antes de qualquer operação Prisma:

```bash
mkdir -p ~/.bookcraft
mkdir -p ~/.bookcraft/uploads
mkdir -p ~/.bookcraft/uploads/images
mkdir -p ~/.bookcraft/backups
```

**Para desenvolvimento** — adicionar ao `package.json`:

```json
{
  "scripts": {
    "setup": "mkdir -p ~/.bookcraft/uploads/images ~/.bookcraft/backups && npx prisma migrate dev && npx prisma db seed"
  }
}
```

### 7.4 Naming convention de migrations

```
YYYYMMDDHHMMSS_descricao_snake_case.sql

Exemplos:
20260324120000_create_initial_schema.sql
20260325090000_add_word_count_to_book.sql
20260326150000_rename_image_url_to_filename.sql
```

### 7.5 Migrations seguras no SQLite

| Operação | Segurança | Observação |
|----------|-----------|------------|
| `ADD COLUMN` com `DEFAULT` | Segura | SQLite suporta, sem bloqueio |
| `CREATE TABLE` | Segura | — |
| `CREATE INDEX` | Segura | SQLite não tem CREATE INDEX CONCURRENTLY |
| `DROP COLUMN` | **Perigosa** | SQLite não suporta nativo — Prisma recria a tabela |
| `ALTER COLUMN` (tipo) | **Perigosa** | SQLite recria a tabela — verificar dados antes |
| `DROP TABLE` | Irreversível | Confirmar antes de executar |

**Nota SQLite:** SQLite tem suporte limitado a ALTER TABLE. Prisma gerencia isso criando tabela temporária, copiando dados e renomeando. Em tabelas com muitos dados, isso pode ser lento.

---

## 8. Checklist de Requisitos de Segurança

### REQ-DATA-SEC-01 — Validação do campo `Book.config` na leitura

**Status:** Documentado no schema + guia de uso

**Implementação:**
- Campo `config` declarado como `Json` no Prisma (não `String`) — elimina necessidade de `JSON.parse()` manual
- Todo código que usa `book.config` em prompts de IA ou exportação **deve** validar com Zod antes de usar
- Implementação obrigatória em cada Route Handler que lê `Book`:

```typescript
import { BookConfigSchema } from '@/lib/validators'

// Em qualquer Route Handler que usa book.config:
const validatedConfig = BookConfigSchema.safeParse(book.config)
if (!validatedConfig.success) {
  console.error('[route] book.config inválido no banco:', validatedConfig.error)
  return Response.json({ error: 'Configuração do livro corrompida. Reconfigure.' }, { status: 422 })
}
const config = validatedConfig.data
```

---

### REQ-DATA-SEC-02 — `BookImage.filename` (local) em vez de `imageUrl` (URL pública)

**Status:** Implementado no schema

**Implementação:**
- Campo `filename` armazena apenas `"{uuid}.ext"` relativo a `~/.bookcraft/uploads/images/`
- Campo `originalUrl` opcional para auditoria histórica — nunca usar em `fetch()` server-side
- Ao servir a imagem para o frontend: construir URL via Route Handler que verifica o path: `GET /api/images/[filename]`
- O Route Handler valida que `filename` é apenas `"{uuid}.ext"` (sem slashes, sem path traversal) antes de resolver o caminho físico

---

### REQ-DATA-SEC-03 — Rastreamento de consumo Whisper (áudio)

**Status:** Implementado no schema

**Implementação:**
- `AudioUpload.durationSeconds` — preenchido após upload com duração real do arquivo
- `Book.audioMinutesUsed` — acumulado a cada transcrição via `incrementAudioMinutes()`
- Verificação pré-transcrição em `/api/transcribe`:

```typescript
const MAX_AUDIO_MINUTES = parseFloat(process.env.MAX_AUDIO_MINUTES_PER_BOOK ?? '60')
const used = await getAudioMinutesUsed(bookId)
if (used >= MAX_AUDIO_MINUTES) {
  return Response.json({
    error: `Limite de ${MAX_AUDIO_MINUTES} minutos de áudio por livro atingido.`
  }, { status: 429 })
}
```

---

### REQ-DATA-SEC-04 — Campos de auditoria de storage nos uploads

**Status:** Implementado no schema

**Implementação:**
- `AudioUpload.mimeType` — MIME type confirmado por magic bytes (não pelo nome do arquivo)
- `AudioUpload.fileSize` — tamanho em bytes antes de gravar em disco
- `ManuscriptUpload.mimeType` — idem
- `ManuscriptUpload.fileSize` — idem
- Ambos preenchidos em `lib/upload.ts` após validação, antes de persistir no banco

---

### REQ-DATA-SEC-05 — Índice para cleanup de streams zumbis

**Status:** Implementado no schema

**Implementação:**
- `@@index([generationStatus])` no model `Chapter`
- Query de cleanup: `WHERE generationStatus = 'GENERATING' AND updatedAt < $threshold`
- O índice garante que o full scan seja evitado no startup da aplicação

---

### REQ-DATA-SEC-06 — Contador de imagens por livro

**Status:** Implementado como query helper (5.9)

**Implementação:**
- `checkImageLimit(bookId)` usa `prisma.bookImage.count({ where: { bookId } })`
- Chamado em `/api/generate-image` antes de qualquer chamada ao fal.ai
- Índice `@@index([bookId])` no model `BookImage` garante performance da contagem

---

## 9. Decisões de Modelagem

| Decisão | Alternativa descartada | Motivo |
|---------|----------------------|--------|
| `Json` para `Book.config` e `structure` | `String` JSON serializado (padrão do arquiteto) | Prisma 5+ suporta `Json` em SQLite — elimina `JSON.parse()` manual e é mais legível |
| `Json?` para `Chapter.content` e `originalContent` | `String?` serializado | Conteúdo TipTap JSONContent é objeto estruturado — `Json` melhora DX e elimina serialização |
| `BookImage.filename` (local) em vez de `imageUrl` | URL pública fal.ai no banco | ARQRISCO-05: URL temporária expira + vetor de SSRF se o servidor fizer fetch do valor |
| `fileName` (original) separado de `filePath` (UUID) | Um único campo `filename` | Separação clara de responsabilidades: `fileName` é UI, `filePath` é filesystem |
| Índice `@@index([generationStatus])` em `Chapter` | Sem índice (full scan) | REQ-DATA-SEC-05: query de startup crítica que não pode ser lenta |
| `audioMinutesUsed` em `Book` (não em tabela separada) | Tabela `UsageLog` separada | Single-user local — desnecessário normalizar para MVP; campo derivado dos `AudioUpload.durationSeconds` |
| `originalContent` imutável por convenção | Sem snapshot | Habilita diff visual (US-06 e US-13) — preserva a voz da IA para comparação |
| SQLite sem enums nativos | PostgreSQL ENUM | SQLite não suporta ENUM — valores controlados por validação Zod na aplicação (mais flexível) |
| `cuid()` como ID padrão | `uuid()` | `cuid()` é mais legível em URLs, sequencial por tempo e igualmente seguro para uso local |
| Não usar `updated_at` trigger | Trigger SQL BEFORE UPDATE | Prisma gerencia `@updatedAt` automaticamente — trigger seria redundante |
