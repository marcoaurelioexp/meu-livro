# BookCraft AI

Plataforma para criacao de livros assistida por inteligencia artificial. Escreva do zero, transforme gravacoes de voz em manuscrito ou melhore textos existentes — tudo em um editor rico e integrado.

## Funcionalidades

- **Criar do zero** — Descreva sua ideia; a IA gera a estrutura completa e escreve todos os capitulos
- **A partir de audio** — Envie gravacoes (MP3, WAV, M4A, WEBM); Whisper transcreve e Claude estrutura o livro
- **Melhorar manuscrito** — Envie seu texto (PDF, DOCX, TXT); a IA aprimora preservando sua voz
- **Editor TipTap rico** — Negrito, italico, headings H1-H3, listas, citacoes, auto-save com debounce
- **Geracao de imagens** — Capas e ilustracoes via Fal.ai (watercolor, realistic, minimalist, fantasy, noir)
- **Diff visual** — Comparacao paragrafo a paragrafo entre versao original e melhorada; aceitar/rejeitar por trecho
- **Exportacao completa** — PDF (react-pdf), DOCX (docx), EPUB com estrutura de capitulos
- **Configuracoes ABNT** — Margens, fonte (Times/Arial/Calibri), espacamento, recuo, numeracao, folha de rosto
- **Sumario automatico** — Gerado a partir de headings H1/H2/H3 dos capitulos com numeracao hierarquica
- **Mock mode** — Desenvolvimento sem chaves de API reais

## Stack

| Camada | Tecnologia |
|--------|-----------|
| **Framework** | Next.js 16 (App Router) |
| **Linguagem** | TypeScript 5 strict |
| **Estilos** | Tailwind CSS v4 |
| **Componentes** | shadcn/ui + Lucide React + Framer Motion |
| **Editor** | TipTap (rich text, formato JSON) |
| **Estado** | Zustand |
| **Validacao** | Zod v4 |
| **ORM** | Prisma v7 |
| **Banco** | SQLite (local, via better-sqlite3) |
| **IA texto** | Anthropic Claude (streaming SSE) |
| **IA audio** | OpenAI Whisper |
| **IA imagens** | Fal.ai |
| **PDF** | @react-pdf/renderer |
| **DOCX** | docx |
| **EPUB** | epub-gen |

## Instalacao

### Pre-requisitos

- Node.js 20.9+
- npm 10+

### 1. Clonar e instalar dependencias

```bash
git clone <repo-url>
cd meu-livro
npm install
```

### 2. Configurar variaveis de ambiente

```bash
cp .env.example .env.local
```

Edite `.env.local` com suas chaves (ver tabela abaixo).

### 3. Criar banco de dados

```bash
mkdir -p ~/.bookcraft
npx prisma db push
```

### 4. Iniciar em desenvolvimento

```bash
npm run dev
```

Acesse `http://localhost:3000`.

## Variaveis de ambiente

| Variavel | Obrigatoria | Descricao |
|----------|-------------|-----------|
| `ANTHROPIC_API_KEY` | Sim* | Chave da API Anthropic (Claude) — geracao de texto |
| `OPENAI_API_KEY` | Sim* | Chave da API OpenAI (Whisper) — transcricao de audio |
| `FAL_API_KEY` | Sim* | Chave da API Fal.ai — geracao de imagens |
| `DATABASE_URL` | Sim | Caminho do banco SQLite — ex: `file:/Users/nome/.bookcraft/bookcraft.db` |
| `MOCK_MODE` | Nao | `true` para ativar mock mode (sem chamadas reais a APIs) |
| `MAX_TOKENS_PER_BOOK` | Nao | Limite de tokens por livro (padrao: `200000`) |
| `MAX_IMAGES_PER_BOOK` | Nao | Limite de imagens geradas por livro (padrao: `20`) |
| `MAX_AUDIO_MINUTES_PER_BOOK` | Nao | Limite de minutos de audio por livro (padrao: `120`) |

*Nao obrigatorio em mock mode.

## Mock mode

Para desenvolver sem chaves de API reais, ative o modo mock:

```env
MOCK_MODE=true
```

No mock mode, todos os endpoints de IA retornam dados de exemplo com delay simulado. Ideal para desenvolvimento de UI e testes de fluxo.

## Banco de dados

O banco SQLite fica em `~/.bookcraft/bookcraft.db` (configuravel via `DATABASE_URL`).

```bash
# Aplicar schema (cria ou atualiza o banco)
npx prisma db push

# Visualizar dados no Prisma Studio
npx prisma studio

# Regenerar client apos alterar schema.prisma
npx prisma generate
```

| Tabela | Descricao |
|--------|-----------|
| `Book` | Livro com titulo, modo, config JSON e status |
| `Chapter` | Capitulos com conteudo TipTap (JSON), status e originalContent |
| `BookImage` | Imagens geradas com prompt, estilo e URL |
| `AudioUpload` | Audios enviados com transcricao e status |
| `ManuscriptUpload` | Manuscritos enviados para melhoria |

## Desenvolvimento

```bash
# Servidor de desenvolvimento (Turbopack)
npm run dev

# Rodar testes
npm test
# ou
npx vitest run

# Build de producao
npm run build

# Iniciar servidor de producao
npm run start

# Lint
npm run lint
```

## Estrutura de pastas

```
src/
├── app/                    # App Router (Next.js)
│   ├── layout.tsx          # Root layout com fontes e Toaster
│   ├── page.tsx            # Home — lista de livros
│   ├── error.tsx           # Error boundary global
│   ├── loading.tsx         # Loading global
│   ├── book/
│   │   ├── new/            # Criacao de novo livro (modo + config)
│   │   ├── improve/        # Melhoria de manuscrito
│   │   └── [bookId]/       # Editor, geracao, exportacao
│   └── api/                # Route Handlers (API REST)
├── components/
│   ├── ui/                 # shadcn/ui + Skeleton
│   ├── book/               # BookCard, AbntSettings, PagePreview, FormatSelector
│   ├── editor/             # ChapterEditor, Toolbar, BookSidebar
│   ├── generation/         # GenerationProgress, StreamingText
│   ├── upload/             # AudioUpload, ManuscriptUpload
│   ├── diff/               # DiffViewer (comparacao visual)
│   ├── image/              # ImageGenerator, ImageGallery
│   └── export/             # ExportPanel, ExportButton
├── lib/
│   ├── prisma.ts           # Singleton Prisma com WAL pragmas
│   ├── anthropic.ts        # Claude wrapper (server-only)
│   ├── openai.ts           # Whisper wrapper (server-only)
│   ├── falai.ts            # Fal.ai wrapper (server-only)
│   ├── mock.ts             # Dados mock para MOCK_MODE
│   ├── upload.ts           # Pipeline seguro de upload com magic bytes
│   ├── prompts.ts          # Templates de prompts com sanitizacao (server-only)
│   ├── sanitize.ts         # Sanitizacao HTML (server-only)
│   ├── diff.ts             # Algoritmo de diff por paragrafos
│   ├── toc.ts              # Geracao de sumario hierarquico
│   ├── abnt.ts             # Configuracoes ABNT e formatos de pagina
│   ├── front-matter.ts     # Folha de rosto e ficha catalografica (server-only)
│   ├── export.ts           # Geracao PDF/DOCX/EPUB (server-only)
│   ├── tiptap-config.ts    # Extensoes TipTap configuradas
│   └── validators.ts       # Schemas Zod (BookConfig, BookStructure, etc.)
├── stores/                 # Zustand stores (bookStore, uiStore, editorStore)
└── types/                  # TypeScript types globais
proxy.ts                    # CSRF protection (Next.js 16)
prisma/schema.prisma        # Schema do banco de dados
prisma.config.ts            # Configuracao Prisma v7 + better-sqlite3
```
