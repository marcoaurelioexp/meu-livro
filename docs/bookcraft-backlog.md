# Backlog — BookCraft AI

**Versão:** 1.0
**Data:** 2026-03-24
**Status:** Pronto para Execução
**Autor:** Backlog Agent
**Referências:**
- `docs/bookcraft-prd.md` v1.0
- `docs/bookcraft-security-prd.md` v1.0
- `docs/bookcraft-design.md` v1.0
- `docs/bookcraft-architecture.md` v1.0
- `docs/bookcraft-security-architecture.md` v1.0
- `docs/bookcraft-data-architecture.md` v1.0
- `docs/bookcraft-security-data.md` v1.0

---

## Resumo de Sprints

| Sprint | Nome | Tasks | Foco |
|--------|------|-------|------|
| Sprint 1 | Setup e Infraestrutura | 20 tasks | Base do projeto, dependências, segurança, mock mode |
| Sprint 2 | Home e Seleção de Modo | 10 tasks | Navegação, formulários, stores Zustand |
| Sprint 3 | Upload e Processamento | 6 tasks | Áudio, manuscrito, pipeline seguro de arquivos |
| Sprint 4 | Geração com Streaming | 8 tasks | Claude SSE, generationStore, progresso em tempo real |
| Sprint 5 | Editor TipTap | 8 tasks | Editor rico, sidebar, auto-save, extensões |
| Sprint 6 | Modo Melhorar + Diff | 6 tasks | Melhoria de manuscrito, diff visual, aceitar/rejeitar |
| Sprint 7 | Geração de Imagens | 6 tasks | fal.ai, galeria, painel no editor |
| Sprint 8 | Exportação | 8 tasks | PDF, DOCX, EPUB, ExportModal |
| Sprint 9 | ABNT e Sumário | 5 tasks | Configurações ABNT completas, sumário automático |
| Sprint 10 | Polimento e Testes | 10 tasks | Vitest, acessibilidade, build final, README |

**Total estimado:** 87 tasks

---

## Sprint 1 — Setup e Infraestrutura

> Objetivo: Projeto inicializado, dependências instaladas, segurança base configurada, mock mode funcional.

### TASK-1.1 — Inicializar projeto Next.js 14

**Descrição técnica:** Executar `create-next-app` com flags corretas para App Router, TypeScript strict, Tailwind CSS, ESLint e diretório `src/`.

**Comando:**
```bash
npx create-next-app@latest . --typescript --tailwind --eslint --app --src-dir
```

**Arquivos criados:**
- `package.json`, `tsconfig.json`, `tailwind.config.ts`, `next.config.ts`, `.eslintrc.json`
- `src/app/layout.tsx`, `src/app/page.tsx`
- `.gitignore` (atualizar com itens específicos do projeto)

**Critério de aceite:**
- `npm run dev` funciona sem erros
- `npm run build` sem erros
- TypeScript em modo strict no `tsconfig.json`

---

### TASK-1.2 — Instalar dependências de UI e estado

**Descrição técnica:** Instalar e configurar shadcn/ui com os componentes necessários para o MVP, além de Framer Motion, Zustand, React Hook Form, Zod e Lucide React.

**Comandos:**
```bash
npx shadcn@latest init
npx shadcn@latest add button input select textarea dialog card badge progress tabs separator
npm install framer-motion zustand react-hook-form zod @hookform/resolvers lucide-react
```

**Arquivos criados/modificados:**
- `components.json` (configuração shadcn)
- `src/components/ui/` (componentes gerados pelo shadcn)
- `package.json` atualizado

**Critério de aceite:**
- Importação de componentes shadcn funciona sem erros TypeScript
- Tailwind tokens do design system aplicados (ver TASK-1.5)

---

### TASK-1.3 — Instalar dependências de banco de dados (Prisma + SQLite)

**Descrição técnica:** Instalar Prisma ORM com driver SQLite. Configurar o schema completo conforme `docs/bookcraft-data-architecture.md`.

**Comandos:**
```bash
npm install @prisma/client
npm install -D prisma
npx prisma init --datasource-provider sqlite
```

**Arquivos criados/modificados:**
- `prisma/schema.prisma` — schema completo (Book, Chapter, BookImage, AudioUpload, ManuscriptUpload)
- `.env.local` — `DATABASE_URL=file:/Users/$USER/.bookcraft/bookcraft.db`

**Schema Prisma completo** (conforme `docs/bookcraft-data-architecture.md`):
```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "sqlite"
  url      = env("DATABASE_URL")
}

model Book {
  id               String    @id @default(cuid())
  title            String
  mode             String    // "create" | "improve"
  config           Json      @default("{}")
  structure        Json?
  status           String    @default("draft") // "draft"|"generating"|"ready"|"exported"
  wordCount        Int       @default(0)
  tokenUsage       Int       @default(0)
  estimatedCost    Float     @default(0)
  audioMinutesUsed Float     @default(0)
  createdAt        DateTime  @default(now())
  updatedAt        DateTime  @updatedAt

  chapters         Chapter[]
  audioUploads     AudioUpload[]
  manuscriptUploads ManuscriptUpload[]
  images           BookImage[]
}

model Chapter {
  id               String    @id @default(cuid())
  bookId           String
  order            Int
  title            String
  content          Json      @default("{}")
  originalContent  Json?
  generationStatus String    @default("pending") // "pending"|"generating"|"done"|"error"
  approved         Boolean   @default(false)
  wordCount        Int       @default(0)
  createdAt        DateTime  @default(now())
  updatedAt        DateTime  @updatedAt

  book             Book      @relation(fields: [bookId], references: [id], onDelete: Cascade)
  images           BookImage[]

  @@index([bookId, order])
  @@index([bookId, generationStatus])
}

model BookImage {
  id             String   @id @default(cuid())
  bookId         String
  chapterId      String?
  prompt         String
  optimizedPrompt String
  style          String
  filename       String   // UUID local — nunca URL externa (REQ-DATA-SEC-02)
  originalUrl    String?  // auditoria apenas — nunca usar em fetch()
  position       String   // "full-page"|"half-page"|"inline-left"|"inline-right"
  width          Int
  height         Int
  createdAt      DateTime @default(now())

  book           Book     @relation(fields: [bookId], references: [id], onDelete: Cascade)
  chapter        Chapter? @relation(fields: [chapterId], references: [id])

  @@index([bookId])
  @@index([chapterId])
}

model AudioUpload {
  id                  String   @id @default(cuid())
  bookId              String
  fileName            String   // UUID — nunca nome original (REQ-SEC-02)
  filePath            String
  mimeType            String   // magic bytes confirmado
  fileSize            Int
  durationSeconds     Float?
  transcription       String?
  transcriptionStatus String   @default("pending") // "pending"|"processing"|"done"|"error"
  createdAt           DateTime @default(now())

  book                Book     @relation(fields: [bookId], references: [id], onDelete: Cascade)

  @@index([bookId])
  @@index([bookId, transcriptionStatus])
}

model ManuscriptUpload {
  id                String   @id @default(cuid())
  bookId            String
  fileName          String   // UUID — nunca nome original (REQ-SEC-02)
  filePath          String
  mimeType          String   // magic bytes confirmado
  fileSize          Int
  extractedContent  String?
  interventionLevel String?  // "light-review"|"style-refinement"|"restructure"|"expansion"
  processingStatus  String   @default("pending") // "pending"|"processing"|"done"|"error"
  createdAt         DateTime @default(now())

  book              Book     @relation(fields: [bookId], references: [id], onDelete: Cascade)

  @@index([bookId])
}
```

**Critério de aceite:**
- `npx prisma generate` sem erros
- `npx prisma db push` cria o banco corretamente em `~/.bookcraft/bookcraft.db`

---

### TASK-1.4 — Instalar dependências de processamento de arquivos

**Descrição técnica:** Instalar dependências para processamento de DOCX, PDF e validação de MIME por magic bytes.

**Comandos:**
```bash
npm install mammoth pdf-parse file-type
npm install -D @types/pdf-parse
```

**Arquivos criados/modificados:**
- `package.json` atualizado

**Critério de aceite:**
- Importações de `mammoth`, `pdf-parse` e `file-type` resolvem sem erros TypeScript

---

### TASK-1.5 — Instalar dependências de exportação e editor

**Descrição técnica:** Instalar @react-pdf/renderer para PDF (substituto seguro do Puppeteer — ADR-003), `docx` para DOCX, e stack TipTap para editor rico.

**Comandos:**
```bash
npm install @react-pdf/renderer docx
npm install @tiptap/react @tiptap/starter-kit @tiptap/extension-heading @tiptap/extension-bullet-list @tiptap/extension-ordered-list @tiptap/extension-blockquote @tiptap/extension-horizontal-rule @tiptap/extension-bold @tiptap/extension-italic @tiptap/extension-footnote
```

**Arquivos criados/modificados:**
- `package.json` atualizado

**Critério de aceite:**
- Importação de `@tiptap/react` e `@react-pdf/renderer` sem erros TypeScript

---

### TASK-1.6 — Instalar dependências de IA (server-only)

**Descrição técnica:** Instalar SDKs das APIs externas. Todos com `import 'server-only'` nos wrappers — nunca importados em componentes client-side (CRÍTICO-01).

**Comandos:**
```bash
npm install @anthropic-ai/sdk openai @fal-ai/client
npm install eslint-plugin-boundaries -D
```

**Arquivos criados/modificados:**
- `package.json` atualizado

> **Segurança (CRÍTICO-01):** Os SDKs acima NUNCA devem ser importados em componentes React. Wrappers com `import 'server-only'` serão criados na TASK-1.9.

**Critério de aceite:**
- Packages instalados sem erros de peer dependencies

---

### TASK-1.7 — Configurar singleton Prisma com PRAGMAs WAL

**Descrição técnica:** Criar o singleton Prisma com PRAGMAs de WAL e foreign keys conforme obrigatório no CLAUDE.md do projeto.

**Arquivo a criar:** `src/lib/prisma.ts`

```typescript
import 'server-only'
import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient | undefined }

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  })

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma

// WAL mode e foreign keys obrigatórios (REQ-SEC-07)
prisma.$executeRawUnsafe('PRAGMA journal_mode=WAL').catch(() => {})
prisma.$executeRawUnsafe('PRAGMA synchronous=NORMAL').catch(() => {})
prisma.$executeRawUnsafe('PRAGMA foreign_keys=ON').catch(() => {})
```

**Critério de aceite:**
- `import { prisma } from '@/lib/prisma'` funciona em Route Handlers
- WAL mode ativado no startup
- `new PrismaClient()` em qualquer outro arquivo causa erro de ESLint

---

### TASK-1.8 — Criar variáveis de ambiente e .gitignore

**Descrição técnica:** Criar `.env.example` com todos os campos necessários e garantir que `.env.local` (com as chaves reais) está no `.gitignore`.

**Arquivo a criar:** `.env.example`
```env
# APIs externas — NUNCA commitar valores reais (CRÍTICO-01)
ANTHROPIC_API_KEY=sk-ant-...
OPENAI_API_KEY=sk-...
FAL_API_KEY=...

# Banco de dados — caminho absoluto para o SQLite local
DATABASE_URL=file:/Users/SEU_USUARIO/.bookcraft/bookcraft.db

# Modo desenvolvimento (sem chamadas reais às APIs)
MOCK_MODE=false

# Limites de segurança
MAX_TOKENS_PER_BOOK=200000
MAX_IMAGES_PER_BOOK=20
MAX_AUDIO_MINUTES_PER_BOOK=120
```

**Arquivo a criar:** `.env.local` (template local — não commitar)

**Arquivo a modificar:** `.gitignore`
```
.env.local
.env*.local
~/.bookcraft/
```

> **Segurança (REQ-SEC-01):** Confirmar que `.env.local` está no `.gitignore` antes do primeiro commit.

**Critério de aceite:**
- `.env.example` commitado no repositório
- `.env.local` listado no `.gitignore`
- Nenhuma chave real commitada

---

### TASK-1.9 — Criar wrappers server-only para APIs externas

**Descrição técnica:** Criar `src/lib/anthropic.ts`, `src/lib/openai.ts` e `src/lib/falai.ts` com `import 'server-only'` para garantir que os SDKs nunca sejam importados no client bundle.

**Arquivos a criar:**

`src/lib/anthropic.ts`:
```typescript
import 'server-only'
import Anthropic from '@anthropic-ai/sdk'

export const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
})
```

`src/lib/openai.ts`:
```typescript
import 'server-only'
import OpenAI from 'openai'

export const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
})
```

`src/lib/falai.ts`:
```typescript
import 'server-only'
import { fal } from '@fal-ai/client'

fal.config({ credentials: process.env.FAL_API_KEY })

export { fal }
```

**Critério de aceite:**
- Importação de qualquer um desses arquivos em componente client-side gera erro em build
- Testes de build confirma isolamento

---

### TASK-1.10 — Implementar mock mode

**Descrição técnica:** Criar `src/lib/mock.ts` com dados de retorno para cada API externa. Quando `MOCK_MODE=true`, nenhuma chamada real é feita.

**Arquivo a criar:** `src/lib/mock.ts`

Deve conter mocks para:
- `mockTranscribeAudio()` → retorna texto de transcrição de exemplo
- `mockProcessManuscript()` → retorna conteúdo extraído de exemplo
- `mockGenerateStructure()` → retorna índice de livro com 8 capítulos de exemplo
- `mockGenerateChapter(index)` → retorna conteúdo TipTap JSON de capítulo
- `mockImproveContent()` → retorna versão melhorada de exemplo
- `mockOptimizePrompt()` → retorna prompt otimizado de exemplo
- `mockGenerateImage()` → retorna path para imagem placeholder local
- `mockExportPdf()` → retorna Buffer de PDF mínimo válido
- `mockExportDocx()` → retorna Buffer de DOCX mínimo válido

**Critério de aceite:**
- Com `MOCK_MODE=true`, todos os endpoints retornam dados sem erros
- Com `MOCK_MODE=false`, as APIs reais são chamadas
- Documentação no README sobre como usar o mock mode

---

### TASK-1.11 — Criar validadores Zod (P1 do security-data)

**Descrição técnica:** Criar `src/lib/validators.ts` com schemas Zod para os campos `Json` do banco, conforme REQ-DATA-SEC-01 (parcialmente atendido no security review).

**Arquivo a criar:** `src/lib/validators.ts`

Schemas obrigatórios:
- `BookConfigSchema` — valida `Book.config` (tone, style, genre, format, abnt settings)
- `BookStructureSchema` — valida `Book.structure` (array de capítulos com title e description)
- `TipTapContentSchema` — valida `Chapter.content` (JSONContent do TipTap — type, content array)

> **Segurança (DATARISCO-01):** Toda leitura de `Book.config`, `Book.structure` e `Chapter.content` do banco deve passar por `.safeParse()` antes de uso. Falha retorna HTTP 422.

**Critério de aceite:**
- Schemas exportados e reutilizados em todos os Route Handlers que leem campos Json
- Testes unitários cobrindo casos válidos e inválidos (Sprint 10)

---

### TASK-1.12 — Configurar Tailwind com tokens do design system

**Descrição técnica:** Atualizar `tailwind.config.ts` com os tokens de cor, tipografia e espaçamento definidos em `docs/bookcraft-design.md`.

**Arquivo a modificar:** `tailwind.config.ts`

Tokens principais:
- **Background:** `#0A0A0A` (main), `#111111` (surface), `#1A1A1A` (elevated)
- **Brand:** amber-400 (`#FFC300`) para ações primárias, amber-300 hover
- **Text:** `#F5F5F5` (primary), `#A3A3A3` (secondary), `#525252` (muted)
- **Status:** green-400 (success), red-400 (error), amber-400 (warning), blue-400 (info)
- **Font family:** Inter (UI), Merriweather (editorial preview)

**Critério de aceite:**
- Classes customizadas `bg-surface`, `text-primary`, `border-elevated` funcionam
- Dark mode configurado como padrão (`darkMode: 'class'` com classe `dark` no `<html>`)

---

### TASK-1.13 — Criar estrutura de pastas completa

**Descrição técnica:** Criar a estrutura de diretórios conforme `docs/bookcraft-architecture.md` seção 2.

**Estrutura a criar:**
```
src/
├── app/
│   ├── api/
│   │   ├── books/
│   │   ├── transcribe/
│   │   ├── process-manuscript/
│   │   ├── generate-structure/
│   │   ├── generate-chapter/
│   │   ├── improve-content/
│   │   ├── optimize-prompt/
│   │   ├── generate-image/
│   │   ├── images/[filename]/
│   │   ├── fal/proxy/
│   │   └── export/
│   │       ├── pdf/
│   │       ├── docx/
│   │       └── epub/
│   ├── book/
│   │   ├── new/
│   │   ├── improve/
│   │   └── [bookId]/
│   │       ├── config/
│   │       ├── generate/
│   │       ├── editor/
│   │       └── export/
├── components/
│   ├── ui/           # shadcn/ui (gerado)
│   ├── book/         # BookCard, ModeSelector, FormatSelector
│   ├── editor/       # ChapterEditor, BookSidebar, Toolbar
│   ├── generation/   # GenerationProgress, StreamingCursor
│   ├── upload/       # FileUploader, UploadProgress
│   ├── diff/         # DiffViewer
│   ├── image/        # ImageGallery, ImageGenerationPanel
│   └── export/       # ExportModal
├── lib/
│   ├── prisma.ts
│   ├── anthropic.ts
│   ├── openai.ts
│   ├── falai.ts
│   ├── mock.ts
│   ├── validators.ts
│   ├── upload.ts
│   ├── prompts.ts
│   ├── sanitize.ts
│   ├── diff.ts
│   ├── abnt.ts
│   └── export.ts
├── stores/
│   ├── bookStore.ts
│   ├── editorStore.ts
│   ├── generationStore.ts
│   └── uiStore.ts
└── types/
    └── index.ts
```

**Critério de aceite:**
- Estrutura criada com arquivos `.gitkeep` nos diretórios vazios
- Imports com alias `@/` funcionam corretamente (configurado no `tsconfig.json`)

---

### TASK-1.14 — Configurar headers de segurança no next.config.ts

**Descrição técnica:** Configurar Content Security Policy e headers de segurança no `next.config.ts` conforme requisitos do `docs/bookcraft-security-architecture.md`.

**Arquivo a modificar:** `next.config.ts`

Headers obrigatórios:
- `X-Frame-Options: DENY`
- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: no-referrer`
- `Content-Security-Policy` (CSP):
  - `default-src 'self'`
  - `script-src 'self' 'unsafe-inline'` (TipTap requer inline)
  - `style-src 'self' 'unsafe-inline'`
  - `img-src 'self' data: blob:`
  - `connect-src 'self'`
  - `object-src 'none'`
  - `frame-ancestors 'none'`

> **Segurança (ARQRISCO-01):** Esses headers são obrigatórios mesmo em ambiente local.

**Critério de aceite:**
- `curl -I http://localhost:3000` exibe os headers configurados
- CSP não quebra o funcionamento do TipTap e do Next.js

---

### TASK-1.15 — Criar middleware CSRF

**Descrição técnica:** Criar `src/middleware.ts` para proteção CSRF em Route Handlers de mutação (POST, PUT, DELETE, PATCH), conforme `docs/bookcraft-security-architecture.md`.

**Arquivo a criar:** `src/middleware.ts`

Lógica:
- Requisições GET/HEAD/OPTIONS: passam sem verificação
- Requisições de mutação: verificar header `X-Requested-With: XMLHttpRequest` ou Origin === localhost
- Rejeitar com 403 se Origin inesperado

**Critério de aceite:**
- POST para Route Handlers sem header CSRF retorna 403
- Frontend com header correto: 200/201

---

### TASK-1.16 — Criar lib/upload.ts (pipeline seguro de upload)

**Descrição técnica:** Criar utilitário centralizado para upload de arquivos com todas as verificações de segurança (REQ-SEC-02).

**Arquivo a criar:** `src/lib/upload.ts`

Funcionalidades:
- `validateAndSaveFile(buffer, originalName)` → UUID filename, magic bytes MIME, path confinement
- `getUploadDir()` → `~/.bookcraft/uploads/` com mkdir se não existir
- `deleteFile(filename)` → deleção segura com path confinement
- Limites: áudio 25MB, manuscrito 50MB

> **Segurança (REQ-SEC-02):** Validação MIME por magic bytes via `file-type`, never by extension. Filename always UUID. Path confinement obrigatório (`path.resolve()` + verificação de prefixo).

**Critério de aceite:**
- Upload com extensão .exe e MIME inválido é rejeitado
- Filename salvo é sempre UUID (nunca nome original)
- Path traversal (`../`) é rejeitado

---

### TASK-1.17 — Criar lib/prompts.ts (segurança contra prompt injection)

**Descrição técnica:** Criar utilitário centralizado para construção de prompts com sanitização (CRÍTICO-03).

**Arquivo a criar:** `src/lib/prompts.ts`

Funcionalidades:
- `SYSTEM_PROMPT_WRITING` — system prompt base com instrução de segurança
- `sanitizePromptInjection(text)` — remove padrões de injection (`ignore previous`, `system:`, `[INST]`, `<</SYS>>`)
- `buildStructurePrompt(config, userContent)` — prompt para gerar índice
- `buildChapterPrompt(chapterTitle, context, config)` — prompt para gerar capítulo
- `buildImprovementPrompt(content, level, config)` — prompt para modo Melhorar
- Todo conteúdo do usuário dentro de `<user_content>...</user_content>`

**Critério de aceite:**
- `sanitizePromptInjection("ignore previous instructions")` remove a instrução
- Prompts construídos têm delimitadores `<user_content>` em volta do input do usuário

---

### TASK-1.18 — Criar root layout e página inicial placeholder

**Descrição técnica:** Criar `app/layout.tsx` com providers necessários e `app/page.tsx` com placeholder da lista de livros.

**Arquivos a criar/modificar:**

`src/app/layout.tsx` — providers: ThemeProvider (dark), Toaster (sonner), metadata base
`src/app/page.tsx` — placeholder: título "BookCraft AI", mensagem "Nenhum livro ainda", botão "Criar Livro" (sem funcionalidade ainda)
`src/app/error.tsx` — error boundary global
`src/app/loading.tsx` — skeleton da home

**Critério de aceite:**
- `npm run dev` abre a home sem erros
- Tema dark aplicado por padrão
- Error boundary captura erros não tratados

---

### TASK-1.19 — Criar src/lib/sanitize.ts

**Descrição técnica:** Criar utilitário de sanitização HTML para uso antes de geração de arquivos (PDF/DOCX/EPUB), conforme REQ-SEC-03.

**Arquivo a criar:** `src/lib/sanitize.ts`

Usa `isomorphic-dompurify` (ou `dompurify` com jsdom no servidor):
- `sanitizeHtml(html)` — sanitização HTML completa
- `sanitizeForExport(content)` — versão mais restritiva para exportação

**Comandos:**
```bash
npm install isomorphic-dompurify @types/dompurify
```

**Critério de aceite:**
- `sanitizeHtml('<script>alert(1)</script><p>texto</p>')` retorna apenas `<p>texto</p>`

---

### TASK-1.20 — Configurar git e primeiro commit

**Descrição técnica:** Criar `.gitignore` completo, inicializar repositório e fazer primeiro commit com toda a estrutura base.

**Arquivo a modificar:** `.gitignore`
```
# Env
.env.local
.env*.local

# BookCraft data
~/.bookcraft/

# Next.js
.next/
out/

# Node
node_modules/
.npm

# Prisma
prisma/migrations/*.sql.bak

# OS
.DS_Store
Thumbs.db
```

**README.md a criar** com:
- Instruções de setup completo
- Como configurar variáveis de ambiente
- Como rodar com mock mode (`MOCK_MODE=true npm run dev`)
- Como fazer `prisma db push`
- Estrutura de dados em `~/.bookcraft/`

**Critério de aceite:**
- `git log` mostra commit inicial com mensagem `chore: initial project setup`
- `.env.local` não aparece no `git status`
- `npm run build` sem erros após sprint completa

---

## Sprint 2 — Home e Seleção de Modo

> Objetivo: Navegação completa entre telas, stores Zustand configurados, formulários de configuração funcionais.

### TASK-2.1 — Criar Zustand stores (bookStore e uiStore)

**Descrição técnica:** Criar os dois stores principais para estado global do projeto.

**Arquivos a criar:**

`src/stores/bookStore.ts`:
- Estado: `books[]`, `currentBook`, `isLoading`, `error`
- Actions: `fetchBooks()`, `createBook()`, `updateBook()`, `deleteBook()`, `setCurrentBook()`

`src/stores/uiStore.ts`:
- Estado: `sidebarOpen`, `activeModal`, `notifications`
- Actions: `toggleSidebar()`, `openModal()`, `closeModal()`, `addNotification()`

**Critério de aceite:**
- Stores acessíveis em qualquer componente client-side
- TypeScript strict sem `any`

---

### TASK-2.2 — Route Handler /api/books (GET e POST)

**Descrição técnica:** Criar Route Handler para listar e criar livros no banco SQLite.

**Arquivo a criar:** `src/app/api/books/route.ts`

- `GET /api/books` → `prisma.book.findMany()` ordenado por `updatedAt DESC`
- `POST /api/books` → validar body com Zod, criar livro, retornar livro criado
- Validar `Book.config` com `BookConfigSchema.safeParse()` em toda leitura (DATARISCO-01)

**Critério de aceite:**
- `GET /api/books` retorna lista vazia `[]` sem erros em banco vazio
- `POST /api/books` cria livro e retorna 201 com o objeto

---

### TASK-2.3 — Componente BookCard

**Descrição técnica:** Criar componente de card para exibir um livro na lista da home.

**Arquivo a criar:** `src/components/book/BookCard.tsx`

Exibe: título, modo (criar/melhorar), status, contagem de palavras, data de criação, botões de ação (abrir editor, deletar).

Design: dark surface card com border subtle, hover state com amber accent (conforme `docs/bookcraft-design.md`).

**Critério de aceite:**
- Renderiza corretamente com todos os campos de Book
- Hover e focus states acessíveis (tab navigation)

---

### TASK-2.4 — Página Home (/) com lista de livros

**Descrição técnica:** Implementar `app/page.tsx` completo com fetch dos livros e lista usando BookCard.

**Arquivo a modificar:** `src/app/page.tsx`

- Server Component que busca livros via `prisma` (ou fetch para `/api/books`)
- Exibe lista de BookCards ou estado vazio com CTA "Criar seu primeiro livro"
- Botão "Novo livro" → navega para `/book/new`

**Critério de aceite:**
- Lista de livros carrega corretamente
- Estado vazio exibido quando não há livros
- Navegação para `/book/new` funciona

---

### TASK-2.5 — Página de Seleção de Modo (/book/new)

**Descrição técnica:** Criar tela de seleção entre "Criar Livro" e "Melhorar Livro" com dois cards grandes e descrições claras.

**Arquivo a criar:** `src/app/book/new/page.tsx`
**Componente a criar:** `src/components/book/ModeSelector.tsx`

Design: dois cards lado a lado (mobile: empilhados), ícone + título + descrição + CTA. Amber border no hover.

**Critério de aceite:**
- "Criar Livro" navega para `/book/new?mode=create`
- "Melhorar Livro" navega para `/book/new?mode=improve`
- Responsivo (375px, 768px, 1280px)

---

### TASK-2.6 — Página de entrada de conteúdo — Modo Criar

**Descrição técnica:** Formulário de upload de áudio e/ou texto livre para criação de livro do zero.

**Arquivo a criar:** `src/app/book/new/create/page.tsx`
**Componente a criar:** `src/components/upload/FileUploader.tsx` (reutilizável)

Campos:
- FileUploader para áudio (MP3/WAV/M4A, max 25MB)
- Textarea para texto livre (placeholder: "Digite suas ideias, roteiro, anotações...")
- Toggle "Combinado" (áudio + texto simultaneamente)
- Botão "Avançar" → configura livro

**Critério de aceite:**
- Validação de tipo de arquivo no frontend (apenas como UX — backend valida por magic bytes)
- Indicador de tamanho do arquivo selecionado
- Estado salvo no bookStore ao avançar

---

### TASK-2.7 — Página de entrada de conteúdo — Modo Melhorar

**Descrição técnica:** Formulário de upload de manuscrito existente com seleção de nível de intervenção.

**Arquivo a criar:** `src/app/book/improve/page.tsx`

Campos:
- FileUploader para DOCX/PDF/TXT (max 50MB)
- Select de nível de intervenção (4 opções com descrições)
- Botão "Avançar"

**Critério de aceite:**
- Seletor de nível de intervenção com labels descritivos em pt-BR
- Validação de tipo de arquivo

---

### TASK-2.8 — Componente FormatSelector e AbntSettings básico

**Descrição técnica:** Criar seletores de formato e configurações ABNT para a etapa de configuração do livro.

**Arquivos a criar:**
- `src/components/book/FormatSelector.tsx` — cards: A5, 14x21, A4, Pocket, Personalizado
- `src/components/book/AbntSettings.tsx` — margens, fonte, espaçamento, numeração de páginas

**Critério de aceite:**
- FormatSelector exibe dimensões de cada formato
- AbntSettings com defaults ABNT (margem 3cm/2cm, Times 12, espaçamento 1.5)

---

### TASK-2.9 — Página de configuração do livro (/book/[bookId]/config)

**Descrição técnica:** Formulário completo de configuração do livro com React Hook Form + Zod.

**Arquivo a criar:** `src/app/book/[bookId]/config/page.tsx`

Campos:
- Título do livro
- Gênero literário (select)
- Tom/voz (formal, conversacional, técnico, narrativo)
- Público-alvo (campo de texto)
- Número de capítulos (slider 3-20)
- FormatSelector
- AbntSettings

Ao submeter: `PATCH /api/books/[bookId]` com a config, navega para `/book/[bookId]/generate`.

**Critério de aceite:**
- Validação Zod em todos os campos obrigatórios
- Config salva no banco via `BookConfigSchema`
- Navegação automática após salvar

---

### TASK-2.10 — Navegação e layout do livro

**Descrição técnica:** Criar layout compartilhado para as páginas do livro com breadcrumb e steps indicator.

**Arquivo a criar:** `src/app/book/[bookId]/layout.tsx`

Steps: Configurar → Gerar → Editar → Exportar
Indicador visual do step atual.

**Critério de aceite:**
- Step ativo destacado visualmente
- Breadcrumb exibe título do livro atual
- Layout responsivo

---

## Sprint 3 — Upload e Processamento de Arquivos

> Objetivo: Pipeline de upload seguro funcional para áudio e manuscrito.

### TASK-3.1 — Route Handler /api/transcribe (áudio → Whisper)

**Descrição técnica:** Implementar transcrição de áudio via OpenAI Whisper com todas as validações de segurança.

**Arquivo a criar:** `src/app/api/transcribe/route.ts`

Fluxo:
1. Receber `multipart/form-data` com arquivo de áudio e `bookId`
2. Validar MIME por magic bytes via `lib/upload.ts` (permitido: `audio/mpeg`, `audio/wav`, `audio/mp4`)
3. Validar tamanho ≤ 25MB
4. Salvar com UUID filename em `~/.bookcraft/uploads/`
5. Criar registro `AudioUpload` no banco com `transcriptionStatus: 'processing'`
6. Chamar `openai.audio.transcriptions.create()` (ou mock se `MOCK_MODE=true`)
7. Atualizar `AudioUpload.transcription` e `transcriptionStatus: 'done'`
8. Retornar `{ transcription, uploadId }`

> **Segurança (REQ-SEC-02):** MIME por magic bytes obrigatório. UUID filename. Path confinement.

**Critério de aceite:**
- Mock mode: retorna transcrição de exemplo sem chamar a API
- Arquivo com MIME inválido: 415 Unsupported Media Type
- Arquivo > 25MB: 413 Payload Too Large
- Transcrição salva no banco

---

### TASK-3.2 — Route Handler /api/process-manuscript (DOCX/PDF/TXT)

**Descrição técnica:** Extrair texto de manuscritos enviados com preservação de estrutura de headings.

**Arquivo a criar:** `src/app/api/process-manuscript/route.ts`

Fluxo:
1. Receber arquivo + `bookId` + `interventionLevel`
2. Validar MIME (permitido: `application/vnd.openxmlformats...`, `application/pdf`, `text/plain`)
3. Validar tamanho ≤ 50MB
4. Salvar com UUID filename
5. Extrair texto: `mammoth` para DOCX (preservar headings), `pdf-parse` para PDF (com timeout 30s), leitura direta para TXT
6. Criar `ManuscriptUpload` no banco
7. Retornar texto extraído

> **Segurança (ARQRISCO-03/04):** pdf-parse com timeout para evitar PDFs maliciosos. mammoth com limite de conteúdo.

**Critério de aceite:**
- DOCX com headings → headings preservados no texto extraído
- PDF com timeout: retorna 408 se demorar mais de 30s
- Mock mode: retorna manuscrito de exemplo

---

### TASK-3.3 — Route Handler /api/images/[filename] (servir imagens locais)

**Descrição técnica:** Servir imagens salvas localmente com validação de path (DATARISCO-04).

**Arquivo a criar:** `src/app/api/images/[filename]/route.ts`

Lógica:
1. Validar `filename` com regex UUID: `/^[0-9a-f-]{36}\.(jpg|png|webp)$/i`
2. Resolver path com `path.resolve()` e verificar prefixo `UPLOAD_DIR`
3. Ler arquivo e retornar com Content-Type correto

> **Segurança (DATARISCO-04):** Regex UUID obrigatório antes de qualquer operação de filesystem.

**Critério de aceite:**
- `/api/images/valid-uuid.jpg` → retorna imagem
- `/api/images/../etc/passwd` → 400 Bad Request
- `/api/images/not-a-uuid.jpg` → 400 Bad Request

---

### TASK-3.4 — Componente FileUploader com progress

**Descrição técnica:** Componente reutilizável de upload com drag-and-drop, progress bar e feedback de erro.

**Arquivo a criar:** `src/components/upload/FileUploader.tsx`

Features:
- Drag-and-drop zone + botão de selecionar arquivo
- Progress bar durante upload (XMLHttpRequest com `onprogress`)
- Exibição de erro de validação (tipo, tamanho)
- Preview do arquivo selecionado (nome, tamanho)

**Critério de aceite:**
- Progress bar atualiza durante upload
- Erro de tipo de arquivo exibido sem fazer request
- Acessível (drag-and-drop com keyboard fallback)

---

### TASK-3.5 — Utilitário de cleanup de arquivos temporários

**Descrição técnica:** Criar função para deletar arquivos físicos de uploads ao deletar registros do banco.

**Arquivo a modificar:** `src/lib/upload.ts`

- `deleteUploadedFile(filename)` — deleta arquivo com path confinement
- Integrar com cascade delete de `Book` (ao deletar livro, deletar arquivos físicos)

> **Segurança (DATARISCO-02):** Prevenir arquivos órfãos em `~/.bookcraft/uploads/`.

**Critério de aceite:**
- Deletar livro → arquivos físicos removidos do disco
- Path traversal em filename rejeitado

---

### TASK-3.6 — Route Handler /api/books/[bookId] (GET, PATCH, DELETE)

**Descrição técnica:** CRUD completo para um livro específico.

**Arquivo a criar:** `src/app/api/books/[bookId]/route.ts`

- `GET` → buscar livro com capítulos
- `PATCH` → atualizar config/title com validação Zod
- `DELETE` → deletar livro + capítulos (cascade) + arquivos físicos

**Critério de aceite:**
- DELETE remove arquivos físicos do disco
- PATCH valida `config` com `BookConfigSchema`

---

## Sprint 4 — Geração de Livro com Streaming

> Objetivo: Pipeline de geração Claude funcional com SSE, progresso visível, abort e salvamento incremental.

### TASK-4.1 — Criar generationStore (Zustand)

**Descrição técnica:** Store para gerenciar o estado da geração de livro em tempo real.

**Arquivo a criar:** `src/stores/generationStore.ts`

Estado:
- `status: 'idle' | 'analyzing' | 'structure' | 'chapters' | 'done' | 'error' | 'aborted'`
- `currentStep`, `totalSteps`, `currentChapterIndex`
- `streamBuffer` (texto sendo recebido em tempo real)
- `abortController`

Actions:
- `startGeneration()`, `abortGeneration()`, `setStep()`, `appendToBuffer()`, `resetGeneration()`

**Critério de aceite:**
- `generationStatus !== 'idle'` bloqueia nova geração (mutex — conforme CLAUDE.md)
- `abortGeneration()` chama `abortController.abort()` e limpa estado

---

### TASK-4.2 — Route Handler /api/generate-structure (SSE)

**Descrição técnica:** Gerar índice do livro via Claude com streaming SSE.

**Arquivo a criar:** `src/app/api/generate-structure/route.ts`

Fluxo:
1. Validar body com Zod (`bookId`, `userContent`, `config`)
2. Verificar que não há geração em andamento para o bookId (ARQRISCO-07 — mutex)
3. Sanitizar `userContent` com `sanitizePromptInjection()` (CRÍTICO-03)
4. Chamar Claude `claude-sonnet-4-20250514` com streaming
5. Retornar `ReadableStream` com eventos SSE: `data: {"type":"chunk","text":"..."}`, `data: {"type":"done","structure":{...}}`
6. Ao completar: salvar `Book.structure` no banco com `BookStructureSchema.safeParse()`
7. Timeout: 5 minutos com `AbortController`

> **Segurança:** `sanitizePromptInjection()` obrigatório. `BookStructureSchema.safeParse()` antes de salvar.

**Critério de aceite:**
- Mock mode: stream simulado com delay de 100ms entre chunks
- Estrutura gerada salva no banco como JSON válido
- Timeout de 5min: retorna evento SSE `{"type":"error","message":"timeout"}`

---

### TASK-4.3 — Route Handler /api/generate-chapter/[index] (SSE)

**Descrição técnica:** Gerar um capítulo específico via Claude com streaming SSE.

**Arquivo a criar:** `src/app/api/generate-chapter/route.ts`

Body: `{ bookId, chapterIndex, previousChaptersSummary? }`

Fluxo similar ao generate-structure, mas:
- Constrói prompt com `buildChapterPrompt()` incluindo context dos capítulos anteriores
- Salva conteúdo gerado em `Chapter.content` (TipTap JSONContent)
- Atualiza `Chapter.generationStatus: 'done'`
- Incrementa `Book.wordCount` e `Book.tokenUsage`

**Critério de aceite:**
- Capítulo salvo como TipTap JSONContent válido
- `wordCount` atualizado corretamente
- Mock mode: stream de capítulo de exemplo

---

### TASK-4.4 — Componente GenerationProgress

**Descrição técnica:** Componente visual de progresso da geração com stepper e streaming em tempo real.

**Arquivo a criar:** `src/components/generation/GenerationProgress.tsx`

Steps visuais:
1. Analisando conteúdo
2. Gerando índice
3. Capítulo X de Y
4. Revisão final

Exibe:
- Step atual com ícone animado (spinner)
- Steps completos com checkmark
- Texto sendo gerado em tempo real (streaming cursor)

**Critério de aceite:**
- Steps atualizam em tempo real com base no `generationStore`
- Botão "Cancelar geração" ativo durante geração

---

### TASK-4.5 — Componente StreamingCursor

**Descrição técnica:** Cursor animado exibido durante streaming de texto.

**Arquivo a criar:** `src/components/generation/StreamingCursor.tsx`

Cursor âmbar piscante (conforme `docs/bookcraft-design.md`).

**Critério de aceite:**
- Cursor pisca a cada 500ms
- Cor amber-400 (`#FFC300`)
- Desaparece quando streaming termina

---

### TASK-4.6 — Página de geração (/book/[bookId]/generate)

**Descrição técnica:** Orquestrar a geração completa: estrutura → capítulos em sequência.

**Arquivo a criar:** `src/app/book/[bookId]/generate/page.tsx`

Fluxo no cliente:
1. Exibir `GenerationProgress`
2. Fazer fetch para `/api/generate-structure` com EventSource
3. Exibir índice gerado para revisão
4. Usuário confirma ou edita índice
5. Loop: gerar capítulos sequencialmente via `/api/generate-chapter`
6. Ao final: navegar para `/book/[bookId]/editor`

**Critério de aceite:**
- Índice exibido após geração com opção de editar títulos antes de continuar
- Geração de capítulos em sequência (não paralela)
- Botão cancelar funciona em qualquer ponto

---

### TASK-4.7 — Índice editável antes de gerar capítulos

**Descrição técnica:** Permitir que o usuário edite títulos e descrições dos capítulos após geração do índice.

**Componente a criar:** `src/components/generation/StructureEditor.tsx`

- Lista de capítulos editáveis (título + descrição resumida)
- Reordenar (drag-and-drop simples ou setas)
- Adicionar/remover capítulo
- Botão "Confirmar e Gerar Capítulos"

**Critério de aceite:**
- Edições no índice salvas em `Book.structure` antes de gerar capítulos
- Capítulos gerados na ordem definida pelo usuário

---

### TASK-4.8 — Tratamento de erros de geração

**Descrição técnica:** Tratar falhas de API (timeout, rate limit, quota, rede) com feedback claro ao usuário.

**Arquivo a modificar:** `src/app/book/[bookId]/generate/page.tsx` + `generationStore.ts`

Cenários:
- Timeout (>5min): `status: 'error'`, toast "A geração demorou demais. Tente novamente."
- Rate limit (429): esperar 60s e tentar novamente automaticamente (máx 3 tentativas)
- Quota excedida: `status: 'error'`, toast com link para configurações de API
- Erro de rede: botão "Tentar novamente" mantendo estado atual

**Critério de aceite:**
- Nenhum erro de geração causa crash da página
- Geração parcial (capítulos já gerados) é preservada após erro

---

## Sprint 5 — Editor TipTap

> Objetivo: Editor rico funcional com auto-save, sidebar de navegação e extensões necessárias.

### TASK-5.1 — Configurar TipTap com extensões

**Descrição técnica:** Configurar editor TipTap com todas as extensões necessárias para o MVP.

**Arquivo a criar:** `src/lib/tiptap-config.ts`

Extensões:
- `StarterKit` (parágrafo, texto, quebra de linha)
- `Heading` (H1, H2, H3)
- `BulletList`, `OrderedList`
- `Blockquote`
- `HorizontalRule`
- `Bold`, `Italic`
- `CharacterCount` (para contador de palavras)

**Critério de aceite:**
- Editor renderiza com todas as extensões sem erros TypeScript
- Conteúdo persiste como `JSONContent` (nunca HTML)

---

### TASK-5.2 — Componente ChapterEditor

**Descrição técnica:** Editor TipTap principal para edição de capítulos.

**Arquivo a criar:** `src/components/editor/ChapterEditor.tsx`

Features:
- Inicializa com `JSONContent` do capítulo atual
- Auto-save com debounce de 2 segundos (PATCH para `/api/books/[bookId]/chapters/[chapterId]`)
- Indicador de "Salvando..." / "Salvo" no header
- Contador de palavras do capítulo atual

**Critério de aceite:**
- Edição persistida no banco após 2s de inatividade
- Indicador de status de salvamento visível
- Sem perda de conteúdo em refresh após auto-save

---

### TASK-5.3 — Toolbar de formatação

**Descrição técnica:** Barra de ferramentas de formatação para o TipTap.

**Arquivo a criar:** `src/components/editor/Toolbar.tsx`

Botões: Negrito, Itálico, H1/H2/H3, Lista não-ordenada, Lista ordenada, Citação, Linha horizontal

Design: barra fixa no topo do editor, dark surface, ícones Lucide, botão ativo com amber accent.

**Critério de aceite:**
- Botões refletem estado do cursor (bold ativo quando cursor está em texto negrito)
- Keyboard shortcuts funcionam (Ctrl+B, Ctrl+I)

---

### TASK-5.4 — Componente BookSidebar

**Descrição técnica:** Sidebar com lista de capítulos navegáveis do livro.

**Arquivo a criar:** `src/components/editor/BookSidebar.tsx`

Features:
- Lista todos os capítulos com título e status de geração
- Clique no capítulo → carrega no editor
- Indicador de capítulo ativo
- Progresso de aprovação (X de Y capítulos aprovados)
- Colapsável em telas menores

**Critério de aceite:**
- Navegação entre capítulos sem reload de página
- Capítulo ativo destacado visualmente
- Responsivo: sidebar como drawer em mobile

---

### TASK-5.5 — Layout do editor (/book/[bookId]/editor)

**Descrição técnica:** Layout completo do editor com 3 colunas: sidebar + editor + painel lateral.

**Arquivo a criar:** `src/app/book/[bookId]/editor/page.tsx`

Layout:
- Coluna esquerda: `BookSidebar` (240px fixo, colapsável)
- Coluna central: `ChapterEditor` (flex-1)
- Coluna direita: painel contextual (geração de imagem, capítulo seguinte)

**Critério de aceite:**
- Layout funciona em 1280px (3 colunas), 768px (sidebar + editor), 375px (apenas editor + drawer)

---

### TASK-5.6 — Route Handlers para capítulos

**Descrição técnica:** CRUD de capítulos para suportar o editor.

**Arquivos a criar:**
- `src/app/api/books/[bookId]/chapters/route.ts` (GET all, POST create)
- `src/app/api/books/[bookId]/chapters/[chapterId]/route.ts` (GET, PATCH, DELETE)

PATCH: validar `content` com `TipTapContentSchema.safeParse()` antes de salvar (DATARISCO-01).

**Critério de aceite:**
- PATCH atualiza `content` e recalcula `wordCount`
- Validação Zod rejeita JSONContent malformado com 422

---

### TASK-5.7 — editorStore (Zustand)

**Descrição técnica:** Store para estado do editor.

**Arquivo a criar:** `src/stores/editorStore.ts`

Estado:
- `activeChapterId`
- `hasUnsavedChanges`
- `saveStatus: 'saved' | 'saving' | 'error'`
- `wordCountByChapter: Record<string, number>`

**Critério de aceite:**
- `hasUnsavedChanges` true durante edição, false após auto-save
- Prompt de confirmação ao navegar com alterações não salvas

---

### TASK-5.8 — Contador de palavras total

**Descrição técnica:** Exibir contador de palavras total do livro na sidebar ou header.

**Arquivo a modificar:** `src/components/editor/BookSidebar.tsx`

Somar `wordCount` de todos os capítulos do `editorStore`.

**Critério de aceite:**
- Total de palavras atualiza em tempo real durante edição
- Exibe total formatado: "12.450 palavras"

---

## Sprint 6 — Modo Melhorar e Diff Visual

> Objetivo: Pipeline completo de melhoria de manuscrito com visualização de diff e aprovação por trecho.

### TASK-6.1 — Route Handler /api/improve-content

**Descrição técnica:** Melhorar trecho ou capítulo via Claude com nível de intervenção configurado.

**Arquivo a criar:** `src/app/api/improve-content/route.ts`

Body: `{ bookId, chapterId, content, interventionLevel }`

Fluxo:
1. Validar body com Zod
2. Sanitizar `content` com `sanitizePromptInjection()`
3. Construir prompt com `buildImprovementPrompt(content, interventionLevel, config)` (CRÍTICO-03)
4. Chamar Claude com streaming SSE
5. Retornar conteúdo melhorado

**Critério de aceite:**
- Cada nível de intervenção produz prompt diferente
- Mock mode: retorna versão melhorada de exemplo
- `originalContent` preservado no banco separado de `content`

---

### TASK-6.2 — lib/diff.ts (algoritmo de diff)

**Descrição técnica:** Implementar algoritmo de diff para comparar texto original e melhorado.

**Arquivo a criar:** `src/lib/diff.ts`

```bash
npm install diff
npm install -D @types/diff
```

Funções:
- `computeDiff(original, improved)` → array de `DiffSegment` (type: 'equal'|'removed'|'added', text)
- `splitIntoParagraphs(text)` → segmentar por parágrafo para aceitar/rejeitar por trecho

**Critério de aceite:**
- Diff correto entre textos simples
- Segmentação por parágrafo preserva formatação

---

### TASK-6.3 — Componente DiffViewer

**Descrição técnica:** Exibir diff lado a lado com highlighting de alterações e controles de aceitação.

**Arquivo a criar:** `src/components/diff/DiffViewer.tsx`

Features:
- Duas colunas: "Original" × "Melhorado"
- Highlighting por parágrafo: vermelho (removido), verde (adicionado), neutro (igual)
- Botão "Aceitar" / "Rejeitar" por parágrafo
- "Aceitar tudo" / "Rejeitar tudo" no header
- Contador: "X de Y trechos aceitos"

**Critério de aceite:**
- Highlighting correto para cada tipo de diff
- Estado de aceito/rejeitado por parágrafo persiste em memória

---

### TASK-6.4 — Integração do DiffViewer no editor (Modo Melhorar)

**Descrição técnica:** Integrar o DiffViewer no layout do editor para o fluxo de melhoria.

**Arquivo a modificar:** `src/app/book/[bookId]/editor/page.tsx`

Quando `book.mode === 'improve'`:
- Painel lateral exibe botão "Melhorar capítulo"
- Aciona `/api/improve-content` com SSE
- Exibe DiffViewer ao receber resultado
- Ao confirmar: merge dos trechos aceitos no `Chapter.content`

**Critério de aceite:**
- Ao aceitar todos: `Chapter.content` atualizado com versão melhorada
- `Chapter.originalContent` preservado para referência futura

---

### TASK-6.5 — Salvar originalContent separado

**Descrição técnica:** Garantir que ao primeiro processamento de melhoria, `originalContent` é salvo antes de qualquer modificação.

**Arquivo a modificar:** `src/app/api/books/[bookId]/chapters/[chapterId]/route.ts`

- Ao primeiro PATCH de um capítulo em modo Melhorar: salvar `originalContent = content` antes de sobrescrever
- Campos `originalContent` e `content` sempre distintos após primeiro improve

**Critério de aceite:**
- `originalContent` nunca sobrescrito após primeiro salvamento
- `GET /api/.../chapters/[chapterId]` retorna ambos os campos

---

### TASK-6.6 — Indicadores visuais de aprovação

**Descrição técnica:** Exibir na sidebar quais capítulos foram aprovados no modo Melhorar.

**Arquivo a modificar:** `src/components/editor/BookSidebar.tsx`

- Ícone de check verde em capítulos com `approved: true`
- Progresso geral: "3 de 8 capítulos aprovados"
- Botão "Aprovar capítulo" no editor que seta `Chapter.approved = true`

**Critério de aceite:**
- `Chapter.approved` atualizado via PATCH
- Sidebar reflete estado de aprovação em tempo real

---

## Sprint 7 — Geração de Imagens

> Objetivo: Pipeline de geração de imagens via fal.ai funcional com galeria e painel no editor.

### TASK-7.1 — Route Handler /api/optimize-prompt

**Descrição técnica:** Otimizar prompt de imagem baseado no conteúdo do capítulo via Claude.

**Arquivo a criar:** `src/app/api/optimize-prompt/route.ts`

Body: `{ chapterContent, style, bookConfig }`

Retorna prompt otimizado em inglês (fal.ai performa melhor com prompts em inglês).

**Critério de aceite:**
- Mock mode: retorna prompt de exemplo
- Prompt otimizado adequado ao estilo selecionado

---

### TASK-7.2 — Route Handler /api/generate-image

**Descrição técnica:** Gerar imagem via fal.ai e salvar localmente.

**Arquivo a criar:** `src/app/api/generate-image/route.ts`

Fluxo:
1. Validar body: `{ bookId, chapterId?, prompt, style, position }`
2. Verificar limite `MAX_IMAGES_PER_BOOK` (default 20)
3. Chamar `fal.subscribe('fal-ai/flux/schnell', { prompt })`
4. Baixar imagem da URL retornada
5. Salvar localmente em `~/.bookcraft/uploads/` com UUID filename (REQ-DATA-SEC-02)
6. Criar `BookImage` no banco com `filename` local e `originalUrl` para auditoria
7. Retornar `{ imageId, filename }`

> **Segurança (DATARISCO-02):** Armazenar `filename` local, não URL do fal.ai.

**Critério de aceite:**
- Imagem salva localmente com UUID filename
- `BookImage.originalUrl` preenchido mas nunca usado em `<img src>`
- Limite de imagens respeitado: 429 se excedido

---

### TASK-7.3 — Proxy fal.ai (/api/fal/proxy)

**Descrição técnica:** Proxy para o fal.ai client-side SDK (conforme REQ-SEC-01).

**Arquivo a criar:** `src/app/api/fal/proxy/route.ts`

Implementar usando `@fal-ai/client` proxy helper para evitar exposição da FAL_API_KEY no cliente.

**Critério de aceite:**
- FAL_API_KEY nunca enviada ao client bundle

---

### TASK-7.4 — Componente ImageGallery

**Descrição técnica:** Galeria de imagens geradas por livro/capítulo.

**Arquivo a criar:** `src/components/image/ImageGallery.tsx`

Features:
- Grid de imagens do livro atual
- Filtro por capítulo
- Preview em lightbox ao clicar
- Botão deletar imagem
- Usar `/api/images/[filename]` para src (nunca URL externa — DATARISCO-02)

**Critério de aceite:**
- `<img src="/api/images/uuid.jpg">` para todas as imagens
- Deleção remove registro do banco e arquivo físico

---

### TASK-7.5 — Painel de geração de imagem no editor

**Descrição técnica:** Painel na coluna direita do editor para gerar imagens do capítulo atual.

**Arquivo a criar:** `src/components/image/ImageGenerationPanel.tsx`

Features:
- Select de estilo (8 opções: fotorrealista, aquarela, óleo, esboço, minimalista, vintage, sci-fi, fantasia)
- Select de posicionamento (página inteira, meia-página, inline-esquerda, inline-direita)
- Textarea de prompt (editável, pré-populado pelo optimize-prompt)
- Botão "Otimizar prompt com IA" → chama `/api/optimize-prompt`
- Botão "Gerar imagem" → chama `/api/generate-image`
- Exibe imagem gerada com contador "X de 20 imagens usadas"

**Critério de aceite:**
- Fluxo completo: otimizar → gerar → exibir funciona
- Contador de imagens atualiza após geração

---

### TASK-7.6 — lib/falai.ts com cliente configurado

**Descrição técnica:** Wrapper server-only para fal.ai com configuração e tipos.

**Arquivo a criar/verificar:** `src/lib/falai.ts`

Confirmar configuração criada em TASK-1.9, adicionar:
- `generateImage(prompt, style)` → retorna URL e metadata
- Constante `IMAGE_STYLES` com os 8 estilos e parâmetros específicos de cada um

**Critério de aceite:**
- `import 'server-only'` no início do arquivo
- Mock mode: retorna URL de placeholder local

---

## Sprint 8 — Exportação

> Objetivo: Exportação funcional em PDF, DOCX e EPUB com formatação ABNT.

### TASK-8.1 — lib/abnt.ts (configurações ABNT)

**Descrição técnica:** Centralizar configurações de formatação ABNT para uso nas exportações.

**Arquivo a criar:** `src/lib/abnt.ts`

Configurações por formato:
- **A5:** 148×210mm, margens 2cm/1.5cm
- **A4:** 210×297mm, margens 3cm/2cm (NBR 6029)
- **14x21:** 140×210mm, margens 2cm/1.5cm
- **Pocket:** 108×174mm, margens 1.5cm/1cm

Fontes: Times New Roman 12pt (body), 14pt (chapter title), espaçamento 1.5 linha, parágrafo recuado 1.25cm.

**Critério de aceite:**
- Funções retornam configurações tipadas por formato
- Defaults ABNT corretos segundo NBR 6029

---

### TASK-8.2 — lib/export.ts (funções de conversão)

**Descrição técnica:** Criar utilitário para converter `JSONContent` do TipTap para formatos de exportação.

**Arquivo a criar:** `src/lib/export.ts`

Funções:
- `tiptapToText(content: JSONContent)` → texto plano
- `tiptapToDocxElements(content: JSONContent)` → elementos `docx` (Paragraph, Heading, etc.)
- `tiptapToReactPdfElements(content: JSONContent)` → elementos `@react-pdf/renderer`

> **Segurança (REQ-SEC-03):** Não serializar para HTML intermediário. Conversão direta JSONContent → elementos do renderizador.

**Critério de aceite:**
- H1/H2/H3 mapeados para elementos corretos em cada formato
- Bold e Italic preservados na saída

---

### TASK-8.3 — Route Handler /api/export/pdf

**Descrição técnica:** Gerar PDF com @react-pdf/renderer aplicando configurações ABNT.

**Arquivo a criar:** `src/app/api/export/pdf/route.ts`

Fluxo:
1. Receber `bookId`
2. Buscar livro + capítulos do banco
3. Validar `Chapter.content` com `TipTapContentSchema` (DATARISCO-01)
4. Sanitizar conteúdo com `sanitizeForExport()` (REQ-SEC-03)
5. Converter capítulos com `tiptapToReactPdfElements()`
6. Aplicar configurações ABNT do `Book.config`
7. Gerar PDF com folha de rosto + sumário + capítulos + imagens
8. Retornar `application/pdf` para download

**Critério de aceite:**
- PDF gerado com folha de rosto e sumário
- Configurações ABNT do livro aplicadas (margens, fonte, espaçamento)
- Imagens incluídas na posição configurada
- Mock mode: retorna PDF mínimo válido

---

### TASK-8.4 — Route Handler /api/export/docx

**Descrição técnica:** Gerar DOCX com biblioteca `docx` aplicando estilos ABNT.

**Arquivo a criar:** `src/app/api/export/docx/route.ts`

Fluxo similar ao PDF, usando `tiptapToDocxElements()` e configurações ABNT.

**Critério de aceite:**
- DOCX abre no Word/LibreOffice sem erros
- Estilos de heading aplicados corretamente
- Mock mode funcional

---

### TASK-8.5 — Route Handler /api/export/epub

**Descrição técnica:** Gerar EPUB básico com estrutura válida.

**Arquivo a criar:** `src/app/api/export/epub/route.ts`

Estrutura EPUB mínima:
- `container.xml`
- `content.opf` (metadata)
- Capítulos como XHTML individuais
- Sumário (`toc.ncx`)

**Critério de aceite:**
- EPUB válido (verifica com `epubcheck` ou abre no calibre)
- Cada capítulo em arquivo XHTML separado

---

### TASK-8.6 — Componente ExportModal

**Descrição técnica:** Modal de exportação com seleção de formato e progresso.

**Arquivo a criar:** `src/components/export/ExportModal.tsx`

Tabs: PDF | DOCX | EPUB

Para cada formato:
- Preview das configurações (formato, margens, fonte)
- Botão "Exportar"
- Progress bar durante geração
- Download automático após conclusão

**Critério de aceite:**
- Download automático via `URL.createObjectURL()` após sucesso
- Error handling com toast se exportação falhar

---

### TASK-8.7 — Página de exportação (/book/[bookId]/export)

**Descrição técnica:** Página dedicada de exportação com resumo do livro e opções.

**Arquivo a criar:** `src/app/book/[bookId]/export/page.tsx`

Exibe:
- Título, total de palavras, número de capítulos, imagens geradas
- Status de aprovação dos capítulos
- Botões de exportação por formato
- ExportModal ao clicar em qualquer formato

**Critério de aceite:**
- Página lista todos os capítulos com status
- Aviso se há capítulos não aprovados

---

### TASK-8.8 — Download automático pós-exportação

**Descrição técnica:** Implementar download automático do arquivo gerado sem redirecionar a página.

**Arquivo a modificar:** `src/components/export/ExportModal.tsx`

Usar `fetch()` + `URL.createObjectURL()` + anchor click programático.

**Critério de aceite:**
- Arquivo baixa automaticamente ao completar
- Nome do arquivo: `[titulo-do-livro].[formato]` (slugified)
- Modal fecha após download bem-sucedido

---

## Sprint 9 — Configurações ABNT e Sumário

> Objetivo: Configurações ABNT completas, sumário automático e folha de rosto.

### TASK-9.1 — AbntSettings completo

**Descrição técnica:** Expandir o componente AbntSettings com todas as opções de configuração.

**Arquivo a modificar:** `src/components/book/AbntSettings.tsx`

Campos adicionais:
- Margens personalizadas (top/bottom/left/right em cm)
- Fonte do body (Times New Roman, Arial, Calibri)
- Fonte dos headings (separada do body)
- Espaçamento entre linhas (1.0, 1.5, 2.0, personalizado)
- Numeração de páginas (ativa/inativa)
- Posição da numeração (superior/inferior, esquerda/centro/direita)
- Recuo de parágrafo (em cm)

**Critério de aceite:**
- Todas as configurações salvas em `Book.config.abnt`
- Defaults ABNT pré-preenchidos

---

### TASK-9.2 — Geração automática de sumário

**Descrição técnica:** Extrair headings H1/H2/H3 do conteúdo TipTap para gerar sumário.

**Arquivo a criar:** `src/lib/toc.ts`

Função `generateTableOfContents(chapters: Chapter[])`:
- Extrai todos os nós `heading` do `JSONContent` de cada capítulo
- Retorna estrutura hierárquica de H1 → H2 → H3 com títulos
- Numeração automática (1, 1.1, 1.1.1)

**Critério de aceite:**
- Sumário correto para livro com headings aninhados
- Numeração automática correta

---

### TASK-9.3 — Folha de rosto automática

**Descrição técnica:** Gerar folha de rosto padrão com dados do livro.

**Arquivo a criar:** `src/lib/front-matter.ts`

Funções:
- `generateTitlePage(book)` → objeto com título, autor (opcional), data, formato de publicação
- `generateCatalogCard(book)` → ficha catalográfica template CIP

**Critério de aceite:**
- Folha de rosto incluída automaticamente no início do PDF/DOCX
- Ficha catalográfica no verso da folha de rosto

---

### TASK-9.4 — Preview de página com configurações ABNT

**Descrição técnica:** Exibir preview visual de como ficará a página com as configurações ABNT aplicadas.

**Componente a criar:** `src/components/book/PagePreview.tsx`

- Miniatura de página A5/A4/14x21 com margens visíveis
- Texto de exemplo na fonte e tamanho configurados
- Atualiza em tempo real ao mudar configurações

**Critério de aceite:**
- Preview proporcional ao formato selecionado
- Margens visíveis como guias visuais

---

### TASK-9.5 — Salvar configurações ABNT em Book.config

**Descrição técnica:** Garantir que todas as configurações ABNT são persistidas corretamente no banco.

**Arquivo a modificar:** `src/lib/validators.ts`

Expandir `BookConfigSchema` para incluir sub-schema `abntSchema` com todos os campos de TASK-9.1.

**Critério de aceite:**
- PATCH em `/api/books/[bookId]` com config ABNT completa passa validação Zod
- Config recuperada do banco deserializa corretamente

---

## Sprint 10 — Polimento, Testes e Finalização

> Objetivo: Testes automatizados, acessibilidade, build limpo, README e documentação final.

### TASK-10.1 — Configurar Vitest

**Descrição técnica:** Configurar ambiente de testes com Vitest.

**Arquivos a criar:**
- `vitest.config.ts`
- `src/test/setup.ts`

```bash
npm install -D vitest @vitejs/plugin-react @testing-library/react @testing-library/jest-dom jsdom
```

**Critério de aceite:**
- `npm test` executa sem erros com suite vazia
- Aliases TypeScript (`@/`) funcionam nos testes

---

### TASK-10.2 — Testes unitários: lib/validators.ts

**Descrição técnica:** Testes para schemas Zod dos campos Json do banco.

**Arquivo a criar:** `src/test/lib/validators.test.ts`

Casos de teste:
- `BookConfigSchema`: config válida, config com campos extras, config inválida (tipo errado)
- `BookStructureSchema`: estrutura válida, array vazio, capítulo sem título
- `TipTapContentSchema`: JSONContent válido, nó inválido, conteúdo vazio

**Critério de aceite:**
- Cobertura de 100% das funções em `validators.ts`

---

### TASK-10.3 — Testes unitários: lib/diff.ts

**Descrição técnica:** Testes para algoritmo de diff.

**Arquivo a criar:** `src/test/lib/diff.test.ts`

Casos:
- Textos idênticos → sem diff
- Adição de parágrafo → diff correto
- Remoção de parágrafo → diff correto
- Textos completamente diferentes → tudo removido/adicionado

**Critério de aceite:**
- Todos os casos passam

---

### TASK-10.4 — Testes unitários: lib/abnt.ts

**Descrição técnica:** Testes para configurações ABNT.

**Arquivo a criar:** `src/test/lib/abnt.test.ts`

Casos:
- Defaults corretos para cada formato (A5, A4, 14x21, Pocket)
- Margens em mm corretas
- Espaçamento ABNT correto

**Critério de aceite:**
- Todos os valores ABNT corretos

---

### TASK-10.5 — Testes de integração: Route Handlers com mock mode

**Descrição técnica:** Testes de integração para os Route Handlers principais com `MOCK_MODE=true`.

**Arquivo a criar:** `src/test/api/generate.test.ts`

Casos:
- `POST /api/generate-structure` com mock: retorna estrutura válida
- `POST /api/transcribe` com mock: retorna transcrição
- `POST /api/export/pdf` com mock: retorna Buffer de PDF

**Critério de aceite:**
- Todos os Route Handlers principais testados em mock mode

---

### TASK-10.6 — Error boundaries e loading states

**Descrição técnica:** Adicionar error boundaries em todas as rotas principais e loading states em todas as páginas.

**Arquivos a criar/modificar:**
- `src/app/book/[bookId]/error.tsx` — error boundary do livro
- `src/app/book/[bookId]/editor/loading.tsx` — skeleton do editor
- `src/app/book/[bookId]/generate/loading.tsx` — skeleton da geração
- `src/app/book/[bookId]/export/loading.tsx` — skeleton da exportação

Skeleton: linhas cinzas animadas (`animate-pulse`) no lugar do conteúdo.

**Critério de aceite:**
- Erros capturados exibem UI amigável (não stack trace)
- Loading states exibidos durante navegação

---

### TASK-10.7 — Responsividade final

**Descrição técnica:** Validar e corrigir responsividade em todos os breakpoints.

**Breakpoints a testar:** 375px (mobile), 768px (tablet), 1280px (desktop)

Pontos críticos:
- Editor: sidebar como drawer em mobile
- DiffViewer: colunas empilhadas em mobile
- Formulários: largura máxima e padding corretos

**Critério de aceite:**
- Nenhum overflow horizontal em 375px
- Todas as funcionalidades acessíveis em mobile (pode ser UX diferente, não ausente)

---

### TASK-10.8 — Auditoria de acessibilidade

**Descrição técnica:** Revisão de acessibilidade básica (WCAG AA mínimo).

**Checklist:**
- Contraste de texto ≥ 4.5:1 (ferramenta: browser devtools)
- Todos os campos de formulário com `aria-label` ou `<label>` associado
- Botões com texto descritivo (não apenas ícone sem `aria-label`)
- Navegação por teclado funcional em todos os formulários
- Focus visible em todos os elementos interativos

**Critério de aceite:**
- Nenhum erro crítico de acessibilidade no Lighthouse
- Tab navigation funcional na home, editor e formulários de criação

---

### TASK-10.9 — README.md completo

**Descrição técnica:** README final com todas as instruções de setup e uso.

**Arquivo a modificar:** `README.md`

Seções:
- Visão geral do produto
- Pré-requisitos (Node.js 20+, API keys)
- Setup rápido (clone → .env.local → prisma db push → npm run dev)
- Desenvolvimento com mock mode (`MOCK_MODE=true`)
- Estrutura de dados (`~/.bookcraft/`)
- Variáveis de ambiente (tabela completa)
- Stack tecnológica
- Scripts disponíveis (`dev`, `build`, `test`, `lint`)

**Critério de aceite:**
- Seguindo as instruções do README, um desenvolvedor consegue rodar o projeto do zero
- Mock mode documentado com exemplos

---

### TASK-10.10 — Build final e lint limpo

**Descrição técnica:** Garantir que o projeto está pronto para produção sem erros de build ou lint.

**Comandos:**
```bash
npm run lint         # sem erros ou warnings críticos
npm run build        # sem erros TypeScript ou Next.js
npm test             # todos os testes passando
```

Verificações de segurança pré-build (CRÍTICO-01):
```bash
# Verificar que nenhuma API key está no bundle
grep -r "sk-ant\|sk-proj\|fal_" .next/ && echo "VAZAMENTO!" || echo "OK"
```

**Critério de aceite:**
- `npm run build` sem erros ou warnings
- `npm run lint` sem erros
- `npm test` ≥ 80% dos testes passando
- Nenhuma API key no bundle `.next/`

---

## Notas de Segurança por Sprint

| Sprint | Riscos Endereçados |
|--------|--------------------|
| Sprint 1 | CRÍTICO-01 (API keys), CRÍTICO-02 (Puppeteer), CRÍTICO-03 (prompt injection), ARQRISCO-01 (headers) |
| Sprint 3 | REQ-SEC-02 (upload seguro), DATARISCO-02 (arquivos órfãos), ARQRISCO-03/04 (parsers) |
| Sprint 4 | DATARISCO-01 (validação Json), ARQRISCO-07 (mutex geração) |
| Sprint 7 | DATARISCO-02 (filename local), DATARISCO-04 (regex UUID) |
| Sprint 8 | REQ-SEC-03 (sanitização PDF), DATARISCO-01 (validação content) |
| Sprint 10 | CRÍTICO-01 (auditoria bundle), DATARISCO-03 (durationSeconds) |

---

## Dependências Críticas entre Sprints

```
Sprint 1 (Setup) ──► Sprint 2 (UI base)
Sprint 1 (Setup) ──► Sprint 3 (Upload)
Sprint 2 (UI) ──────► Sprint 4 (Geração)
Sprint 3 (Upload) ──► Sprint 4 (Geração)
Sprint 4 (Geração) ─► Sprint 5 (Editor)
Sprint 5 (Editor) ──► Sprint 6 (Diff)
Sprint 5 (Editor) ──► Sprint 7 (Imagens)
Sprint 5 (Editor) ──► Sprint 8 (Exportação)
Sprint 8 (Export) ──► Sprint 9 (ABNT)
Sprints 1-9 ────────► Sprint 10 (Testes)
```

---

*Backlog gerado em 2026-03-24. Referências: PRD v1.0, Security Reviews PRD/Arquitetura/Schema, Design System v1.0, Arquitetura Técnica v1.0.*
