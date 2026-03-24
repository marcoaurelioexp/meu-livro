# BookCraft AI

Plataforma de criação de livros com inteligência artificial. Do rascunho ao manuscrito publicável, utilizando Claude AI para geração de texto, Whisper para transcrição de áudio e Fal.ai para geração de imagens.

## Modos de criação

- **Do zero** — Descreva sua ideia, a IA estrutura e escreve o livro completo
- **A partir de áudio** — Envie gravações, a IA transcreve e transforma em livro
- **Melhorar manuscrito** — Envie seu texto, a IA aprimora mantendo sua voz

## Stack

- **Frontend:** Next.js 16 (App Router) + TypeScript strict + Tailwind CSS v4
- **Componentes:** shadcn/ui (base-ui) + Lucide React + Framer Motion
- **Editor:** TipTap (rich text, formato JSON)
- **Banco de dados:** Prisma v7 + SQLite (local)
- **IA:** Claude AI (Anthropic) + Whisper (OpenAI) + Fal.ai (imagens)
- **Exportação:** PDF (react-pdf), DOCX (docx), EPUB

## Setup

### Pré-requisitos

- Node.js 20.9+
- npm 10+

### 1. Instalar dependências

```bash
npm install
```

### 2. Configurar variáveis de ambiente

```bash
cp .env.example .env.local
```

Edite `.env.local` com suas chaves de API:

```env
ANTHROPIC_API_KEY=sk-ant-...    # Claude AI — geração de texto
OPENAI_API_KEY=sk-...           # Whisper — transcrição de áudio
FAL_API_KEY=...                 # Fal.ai — geração de imagens
DATABASE_URL=file:/Users/SEU_USUARIO/.bookcraft/bookcraft.db
```

### 3. Criar banco de dados

```bash
# Criar diretório para o banco
mkdir -p ~/.bookcraft

# Aplicar schema
npx prisma db push
```

### 4. Rodar em desenvolvimento

```bash
npm run dev
```

Acesse `http://localhost:3000`.

## Mock Mode

Para desenvolver sem chaves de API reais, ative o modo mock:

```env
MOCK_MODE=true
```

No mock mode, todos os endpoints de IA retornam dados de exemplo com delay simulado. Ideal para desenvolvimento de UI.

## Limites configuráveis

| Variável | Padrão | Descrição |
|----------|--------|-----------|
| `MAX_TOKENS_PER_BOOK` | 200000 | Limite de tokens por livro |
| `MAX_IMAGES_PER_BOOK` | 20 | Limite de imagens geradas |
| `MAX_AUDIO_MINUTES_PER_BOOK` | 120 | Limite de minutos de áudio |

## Estrutura de dados

O banco SQLite fica em `~/.bookcraft/bookcraft.db`. Os modelos principais:

| Tabela | Descrição |
|--------|-----------|
| `Book` | Livro principal com configurações e status |
| `Chapter` | Capítulos com conteúdo TipTap em JSON |
| `BookImage` | Imagens geradas por IA |
| `AudioUpload` | Áudios enviados e suas transcrições |
| `ManuscriptUpload` | Manuscritos enviados para melhoria |

## Comandos Prisma

```bash
# Visualizar banco no Prisma Studio
npx prisma studio

# Aplicar mudanças no schema
npx prisma db push

# Regenerar client após mudança no schema
npx prisma generate
```

## Estrutura do projeto

```
src/
├── app/                    # App Router (Next.js)
│   ├── book/new/           # Criação de novo livro
│   ├── book/improve/       # Melhoria de manuscrito
│   ├── book/[bookId]/      # Editor e visualização
│   └── api/                # Route Handlers (API externa)
├── components/
│   ├── ui/                 # shadcn/ui components
│   ├── book/               # Componentes de livro
│   ├── editor/             # Editor TipTap
│   ├── generation/         # Componentes de geração IA
│   ├── upload/             # Upload de arquivos
│   ├── diff/               # Comparação de versões
│   ├── image/              # Geração de imagens
│   └── export/             # Exportação PDF/DOCX/EPUB
├── lib/
│   ├── prisma.ts           # Prisma client singleton
│   ├── anthropic.ts        # Claude AI wrapper
│   ├── openai.ts           # Whisper wrapper
│   ├── falai.ts            # Fal.ai wrapper
│   ├── mock.ts             # Dados mock para desenvolvimento
│   ├── upload.ts           # Pipeline seguro de upload
│   ├── prompts.ts          # Templates de prompts com sanitização
│   ├── sanitize.ts         # Sanitização HTML
│   └── validators.ts       # Schemas Zod
├── stores/                 # Zustand stores
└── types/                  # TypeScript types
proxy.ts                    # CSRF protection (Next.js 16)
prisma/schema.prisma        # Schema do banco de dados
```

## Build

```bash
npm run build
npm run start
```
