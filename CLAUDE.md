# CLAUDE.md — BookCraft AI

> Plataforma web local para criação e aprimoramento de livros com inteligência artificial.
> Single-user, sem autenticação, execução 100% local.

---

## Stack

| Camada | Tecnologia |
|--------|-----------|
| Framework | Next.js 14 (App Router) + TypeScript strict |
| Estilização | Tailwind CSS (dark-first, tokens em `tailwind.config.ts`) |
| Componentes | shadcn/ui + Framer Motion |
| Estado | Zustand (4 stores: book, editor, generation, ui) |
| Banco | **SQLite + Prisma ORM** (≠ Supabase do padrão global) |
| Editor | TipTap (ProseMirror) — conteúdo como JSON, não HTML |
| IA — Texto | Anthropic Claude Sonnet (`claude-sonnet-4-20250514`) |
| IA — Áudio | OpenAI Whisper |
| IA — Imagens | fal.ai (`fal-ai/flux/schnell`) |
| Exportação PDF | `@react-pdf/renderer` (sem Puppeteer — ver ADR-003) |
| Exportação DOCX | `docx` (npm) |
| Exportação EPUB | `epub-gen` |
| Testes | Vitest |

---

## Regras de Negócio Permanentes

### Modo Mock (desenvolvimento)
```env
MOCK_MODE=true
```
Com `MOCK_MODE=true`, nenhuma chamada real é feita às APIs externas. Toda lógica de geração retorna dados mock de `src/lib/mock.ts`. Obrigatório para desenvolvimento sem API keys.

### Limites de Upload
- Áudio (MP3/WAV/M4A): **máximo 25MB** por arquivo (limite da API Whisper)
- Documentos (DOCX/PDF/TXT): **máximo 50MB** por arquivo
- Validação por **magic bytes** (não por extensão) via `file-type` — ver `src/lib/upload.ts`

### Limites de API (configuráveis via env)
```env
MAX_TOKENS_PER_BOOK=200000   # ~150 páginas de livro
MAX_IMAGES_PER_BOOK=20       # imagens por livro via fal.ai
```

### APIs Externas — Apenas Server-Side
**NUNCA** importar `@anthropic-ai/sdk`, `openai` ou `@fal-ai/client` em componentes React ou hooks client-side. Toda chamada ocorre exclusivamente em `/app/api/*` Route Handlers.

### Armazenamento de Dados
- Banco SQLite: `~/.bookcraft/bookcraft.db`
- Uploads: `~/.bookcraft/uploads/` (chmod 700)
- Backups automáticos: `~/.bookcraft/backups/`
- Nomes de arquivo de upload: sempre UUID gerado — **nunca** nome original do usuário

---

## Regras Técnicas Específicas

### Singleton Prisma (obrigatório)
```typescript
// src/lib/prisma.ts — padrão singleton para evitar "too many connections" no dev
const globalForPrisma = globalThis as unknown as { prisma: PrismaClient | undefined }
export const prisma = globalForPrisma.prisma ?? new PrismaClient()
if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma
```
**Nunca** instanciar `new PrismaClient()` fora de `src/lib/prisma.ts`.

### SQLite WAL (obrigatório)
O singleton Prisma ativa `PRAGMA journal_mode=WAL` e `PRAGMA synchronous=NORMAL` no startup. Não remover.

### Streaming Pattern
Streaming do Claude via **SSE + ReadableStream nativo** (ver ADR-002). Sem AI SDK da Vercel. Sem WebSockets.
- Sempre usar `AbortController` — servidor E cliente
- Timeout: 5 minutos por capítulo
- Mutex: verificar `generationStatus !== 'generating'` antes de iniciar novo stream

### Editor TipTap — Conteúdo como JSON
O TipTap armazena e persiste conteúdo como **`JSONContent`** (não HTML). Ao exportar para PDF/DOCX/EPUB, converter o JSON via renderizador dedicado — nunca serializar para HTML e passar para libs de exportação.

### Sanitização de Conteúdo
- Todo conteúdo de usuário que vai para prompts da IA passa por `sanitizePromptInjection()` em `src/lib/prompts.ts`
- Conteúdo do usuário sempre dentro de delimitadores `<user_content>...</user_content>` nos prompts
- `DOMPurify` obrigatório antes de qualquer geração de arquivo (PDF/DOCX/EPUB) via `src/lib/sanitize.ts`

---

## Docs Gerados

| Documento | Conteúdo |
|-----------|----------|
| `docs/bookcraft-prd.md` | PRD completo — módulos, user stories, modelo de dados |
| `docs/bookcraft-security-prd.md` | Security Review do PRD — REQ-SEC-01 a REQ-SEC-08 |
| `docs/bookcraft-design.md` | Design system — tokens de cor, tipografia, componentes, fluxos de tela |
| `docs/bookcraft-architecture.md` | Arquitetura técnica — estrutura de pastas, decisões, padrões, schema Prisma |
| `docs/adr/001-sqlite-vs-supabase.md` | Por que SQLite ao invés de Supabase |
| `docs/adr/002-streaming-strategy.md` | Por que SSE nativo ao invés de WebSockets ou AI SDK |
| `docs/adr/003-pdf-export-approach.md` | Por que @react-pdf/renderer ao invés de Puppeteer |
| `docs/adr/004-tiptap-editor.md` | Por que TipTap como editor rico |

---

## Variáveis de Ambiente

```env
# APIs (server-only — sem prefixo NEXT_PUBLIC_)
ANTHROPIC_API_KEY=
OPENAI_API_KEY=
FAL_API_KEY=

# Banco de dados
DATABASE_URL=file:/Users/SEU_USUARIO/.bookcraft/bookcraft.db

# Modo de desenvolvimento
MOCK_MODE=false

# Limites de segurança
MAX_TOKENS_PER_BOOK=200000
MAX_IMAGES_PER_BOOK=20
```
