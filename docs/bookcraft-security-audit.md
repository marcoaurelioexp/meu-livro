# Security Audit: BookCraft AI — MVP

**Versão:** 1.0
**Data:** 2026-03-24
**Auditor:** Security Agent
**Status:** APROVADO COM RESSALVAS
**Referências:** `docs/bookcraft-security-prd.md`, `docs/bookcraft-security-architecture.md`, `docs/bookcraft-security-data.md`

---

## Status Geral: APROVADO COM RESSALVAS

Nenhum problema **Critical** encontrado. Foram identificados **3 problemas High**, **5 Medium** e **4 Low**. Os problemas High devem ser corrigidos antes do deploy em produção. Os Medium e Low são recomendações para as próximas sprints.

---

## Resumo Executivo

O BookCraft AI apresenta uma postura de segurança sólida para o escopo de aplicação local single-user. Os fundamentos estão corretos: API keys isoladas no servidor com `import 'server-only'`, upload com validação por magic bytes e path confinement, sanitização de prompt injection, schemas Zod em todas as boundaries de entrada, e uso de `@react-pdf/renderer` (eliminando o vetor LFI/SSRF do Puppeteer). Os problemas mais relevantes são a ausência de CSRF em 3 endpoints de mutação (`POST /api/books`, `POST /api/books/[bookId]/chapters`, `POST /api/optimize-prompt`), vulnerabilidades High no `npm audit` em dependências transitivas do Prisma, e a ausência de `middleware.ts` para CSRF centralizado conforme planejado na arquitetura.

---

## 1. Requisitos do Planejamento vs Implementacao

### Security Review do PRD (bookcraft-security-prd.md)

| Requisito | Status | Observacao |
|-----------|--------|------------|
| API keys nunca com prefixo NEXT_PUBLIC_ | OK | Verificado — nenhuma variavel NEXT_PUBLIC_ nas fontes |
| .env.local no .gitignore | OK | `.env*` presente no .gitignore |
| Toda chamada a APIs externas via Server Actions ou Route Handlers | OK | `import 'server-only'` em anthropic.ts, openai.ts, falai.ts |
| Upload: validacao por magic bytes | OK | `src/lib/upload.ts` — validacao implementada sem file-type (magic bytes custom) |
| Upload: nome UUID gerado, nunca do usuario | OK | `randomUUID()` antes de salvar |
| Upload: path confinement com path.resolve | OK | `getSafeUploadPath()` verifica prefixo |
| Separacao de conteudo em prompts (delimitadores) | PARCIAL | `buildChapterPrompt()` e `buildStructurePrompt()` usam sanitizacao, mas sem delimitadores `<user_content>` explícitos |
| `sanitizePromptInjection()` em todos os inputs enviados a IA | OK | Aplicado em todos os buildPrompt* e na entrada dos route handlers |
| Limit de tokens por livro (MAX_TOKENS_PER_BOOK) | PARCIAL | Env var definida, mas verificacao pre-geracao nao foi localizada no route handler `generate-chapter` |
| Limite de imagens por livro | OK | `generate-image/route.ts:73` — verificacao implementada |
| AbortController em streaming | PARCIAL | Implementado no cliente (generationStore), mas sem AbortController server-side visivel no `generate-chapter/route.ts` |
| Timeout de 5 minutos por capitulo | NAO IMPLEMENTADO | Nao localizado no `generate-chapter/route.ts` |
| Cleanup de streams zumbis no startup | NAO VERIFICADO | Nao foi localizado `db-init.ts` ou equivalente no codigo auditado |
| DOMPurify antes de exportacao DOCX/EPUB | PARCIAL | `sanitizeForExport()` existe em `sanitize.ts`, mas nao foi localizado sendo chamado em `export/docx/route.ts` e `export/epub/route.ts` |
| SQLite WAL ativado | OK | `prisma.ts:28` — `PRAGMA journal_mode=WAL` |
| Backup automatico | NAO VERIFICADO | Nao localizado no codigo auditado |
| `BookConfigSchema.safeParse()` na leitura | OK | Implementado em `books/route.ts`, `books/[bookId]/route.ts`, `export/pdf/route.ts`, `export/docx/route.ts` |
| `TipTapContentSchema.safeParse()` em PATCH de Chapter.content | OK | `chapters/[chapterId]/route.ts:84` |
| `TipTapContentSchema.safeParse()` antes de exportar | OK | Implementado em `export/pdf/route.ts` e `export/docx/route.ts` e `export/epub/route.ts` |
| `BookStructureSchema.safeParse()` na leitura | OK | `generate-structure/route.ts:136` — validacao apos geracao |

### Security Review da Arquitetura (bookcraft-security-architecture.md)

| Requisito | Status | Observacao |
|-----------|--------|------------|
| ARQRISCO-01: Headers HTTP no next.config.ts | OK | Todos os headers do planejamento implementados |
| ARQRISCO-02: CSRF via middleware.ts | NAO IMPLEMENTADO | `src/middleware.ts` nao existe. CSRF inline nos route handlers, mas 3 endpoints sem protecao |
| ARQRISCO-03: Timeout para pdfParse() | OK | `process-manuscript/route.ts:40-44` — `Promise.race` com 30s |
| ARQRISCO-04: Timeout para mammoth (DOCX) | NAO IMPLEMENTADO | `extractFromDocx()` sem timeout |
| ARQRISCO-05: BookImage.filename local (nao imageUrl) | OK | Campo `filename` UUID salvo localmente |
| ARQRISCO-07: Versoes pinadas em dependencias criticas | PARCIAL | Versoes com `^` (semver range) — nao sao versoes exatas pinadas |
| ARQRISCO-10: PRAGMA WAL com catch silencioso | MELHORADO | Catch agora usa `console.error('[Prisma PRAGMA]', e)` — nao e mais silencioso |
| ARQRISCO-11: `Book.config` validado com Zod na leitura | OK | Implementado em todos os route handlers relevantes |
| Source maps em producao desabilitados | NAO CONFIGURADO | `productionBrowserSourceMaps: false` ausente no `next.config.ts` |

### Security Review do Schema (bookcraft-security-data.md)

| Requisito | Status | Observacao |
|-----------|--------|------------|
| DATARISCO-01: BookStructureSchema e TipTapContentSchema definidos | OK | Ambos definidos em `validators.ts` |
| DATARISCO-02: deleteBook com log de falhas | OK | `books/[bookId]/route.ts:122-128` — Promise.allSettled com console.warn |
| DATARISCO-03: durationSeconds validado em incrementAudioMinutes | NAO VERIFICADO | Nao localizado campo nem funcao no codigo auditado |
| DATARISCO-04: Regex UUID no GET /api/images/[filename] | OK | `FILENAME_REGEX` em `images/[filename]/route.ts:7-8` — implementado |
| DATARISCO-05: originalUrl nao usada em fetch() | OK | `originalUrl` salvo no banco mas nunca usado em fetch — imagem baixada imediatamente em `generate-image/route.ts:109` |
| DATARISCO-06: Excecao documentada no seed.ts | NAO VERIFICADO | Nao foi auditado o seed.ts nesta sessao |

---

## 2. OWASP Top 10

### A01: Broken Access Control — APROVADO COM RESSALVAS

- [x] Verificacao de existencia antes de operar: todos os endpoints verificam se o recurso existe antes de operar (`findFirst({ where: { id, bookId } })`)
- [x] IDOR prevenido: chapters e images sao buscados com `{ id: chapterId, bookId }` — usuario nao consegue acessar capitulo de outro livro alterando apenas o chapterId
- [x] DELETE verifica existencia antes de deletar: `chapters/[chapterId]/route.ts:136`, `books/[bookId]/route.ts:104`
- [x] Path traversal bloqueado: `getSafeUploadPath()` e verificacao de prefixo no GET de imagens
- [x] `images/[filename]/route.ts` valida UUID regex antes de qualquer operacao de filesystem
- [x] Prisma ORM com queries parametrizadas — SQL injection impossivel
- [~] CSRF implementado em maioria dos endpoints POST/PATCH/DELETE com verificacao de Origin vs Host

**Problemas encontrados:**

**High-01 — CSRF ausente em 3 endpoints de mutacao**

Os endpoints abaixo nao possuem verificacao de Origin/Host:
- `POST /api/books` (`src/app/api/books/route.ts`)
- `POST /api/books/[bookId]/chapters` (`src/app/api/books/[bookId]/chapters/route.ts`)
- `POST /api/optimize-prompt` (`src/app/api/optimize-prompt/route.ts`)

Todos os outros endpoints de mutacao (generate-chapter, generate-structure, generate-image, transcribe, process-manuscript, improve-content) possuem a verificacao correta. O middleware.ts planejado na arquitetura nao foi implementado, o que torna a protecao inconsistente e propensa a lacunas futuras.

**Impacto:** Um site malicioso aberto no mesmo browser pode criar livros, criar capitulos e consumir tokens da API em nome do usuario.

**Como corrigir:**
1. Criar `src/middleware.ts` conforme especificado no `bookcraft-security-architecture.md` secao 4 — verificacao centralizada de Origin para todas as rotas `/api/*`
2. Alternativamente, adicionar a verificacao `origin/host` nos 3 endpoints listados, seguindo o padrao ja existente nos outros endpoints.

**High-02 — Fal.ai proxy sem restricao de origem**

O endpoint `src/app/api/fal/proxy/route.ts` proxeia requisicoes para a API do fal.ai sem qualquer verificacao de Origin. Este endpoint e especialmente sensivel porque:
- Qualquer site malicioso pode fazer requisicoes a ele cross-origin
- O proxy adiciona automaticamente a `FAL_API_KEY` no header `Authorization`
- Um atacante pode usar o proxy para consumir cota do fal.ai sem limite

**Impacto:** Consumo nao autorizado da cota e custo do fal.ai se o endpoint for descoberto.

**Como corrigir:** Adicionar verificacao de Origin no proxy, igual ao padrao dos outros endpoints.

### A02: Cryptographic Failures — APROVADO

- [x] `import 'server-only'` em `anthropic.ts`, `openai.ts`, `falai.ts`, `prisma.ts`, `upload.ts`, `sanitize.ts`, `prompts.ts`
- [x] API keys lidas exclusivamente de `process.env` — nenhum hardcode encontrado no codigo-fonte
- [x] Nenhuma variavel `NEXT_PUBLIC_` expoe secrets
- [x] `.env.local` e `.env*` no `.gitignore`
- [x] `.env.example` existe com valores placeholder (nao valores reais)
- [x] Arquivo `.env` no raiz contem apenas `DATABASE_URL` (sem API keys reais)
- [x] Nenhum `console.log` de dados sensiveis encontrado nos arquivos de lib
- [x] Imagem gerada pelo fal.ai e baixada e salva localmente antes de qualquer uso — `originalUrl` nunca retornada diretamente ao client em contexto inseguro

### A03: Injection — APROVADO

- [x] Prisma ORM com queries parametrizadas — SQL injection estruturalmente impossivel
- [x] `sanitizePromptInjection()` aplicado em todos os inputs enviados ao Claude: `buildChapterPrompt()`, `buildStructurePrompt()`, `buildImprovementPrompt()`, `buildImagePrompt()`, e diretamente nos route handlers `generate-chapter`, `generate-structure`, `improve-content`, `generate-image`, `optimize-prompt`
- [x] `BookConfigSchema.safeParse()` em toda leitura de `Book.config`
- [x] `TipTapContentSchema.safeParse()` em PATCH de `Chapter.content` e antes de exportar
- [x] Input validado com Zod em todos os route handlers antes de processar
- [x] React JSX com encoding automatico — XSS via renderizacao prevenido por padrao
- [x] Nenhum `dangerouslySetInnerHTML` encontrado no codigo-fonte
- [x] EPUB gerado com `escapeXml()` em todos os valores de metadados e conteudo de texto

**Medium-01 — Delimitadores `<user_content>` ausentes nos prompts**

O planejamento (REQ-SEC-04) especificou uso de delimitadores `<user_content>...</user_content>` para separar conteudo do usuario no prompt. A implementacao usa `sanitizePromptInjection()` mas nao usa delimitadores. A defesa em profundidade e reduzida: se a sanitizacao falhar em cobrir um padrao novo, o conteudo do usuario mistura-se com as instrucoes do sistema sem separacao clara.

**Impacto:** Reducao da defesa em camadas contra prompt injection. Baixo impacto pratico dado que a sanitizacao cobre os padroes mais comuns.

**Como corrigir:** Encapsular conteudo do usuario com delimitadores no `buildChapterPrompt()` e `buildStructurePrompt()`.

### A04: Insecure Design — APROVADO COM RESSALVAS

- [x] `MAX_IMAGES_PER_BOOK` verificado antes de gerar imagem (`generate-image/route.ts:73`)
- [x] Limite de tamanho em uploads: 25MB para audio, 50MB para manuscritos
- [x] `MAX_TXT_CHARS = 500_000` aplicado em `extractFromTxt()` (`process-manuscript/route.ts:15-49`)
- [x] PDF com timeout de 30 segundos implementado (`Promise.race` em `process-manuscript/route.ts:39-44`)
- [~] `MAX_TOKENS_PER_BOOK` — env var definida mas verificacao pre-geracao nao localizada em `generate-chapter/route.ts`

**Medium-02 — Timeout ausente para processamento de DOCX com mammoth**

`extractFromDocx()` em `process-manuscript/route.ts:24-36` nao possui timeout. Um DOCX malicioso (billion laughs ou texto enorme) pode travar o processo Node.js indefinidamente. O PDF tem protecao (`Promise.race` com 30s), o DOCX nao.

**Como corrigir:** Envolver `Promise.all([mammoth.extractRawText(), mammothAny.convertToMarkdown()])` em `Promise.race` com timeout de 30 segundos, identico ao padrao do PDF.

**Medium-03 — MAX_TOKENS_PER_BOOK sem verificacao pre-geracao visivel**

O env var `MAX_TOKENS_PER_BOOK` esta definido (`.env.example`) e o campo `tokenUsage` existe no schema Prisma, mas o `generate-chapter/route.ts` nao realiza a verificacao `if (book.tokenUsage + estimatedTokens > MAX)` antes de iniciar o stream. O campo e incrementado apos a geracao com valor aproximado (`{ increment: 1000 }`), sem verificacao do limite antes.

**Impacto:** Livros com muitos capitulos podem ultrapassar o limite de tokens sem bloqueio, gerando custo nao controlado.

**Como corrigir:** Adicionar verificacao do `MAX_TOKENS_PER_BOOK` no inicio do handler `POST /api/generate-chapter`, antes de iniciar o stream Claude.

**Medium-04 — Timeout e AbortController ausentes no server-side do generate-chapter**

O `generate-chapter/route.ts` nao implementa:
- Timeout maximo de 5 minutos por capitulo
- `AbortController` server-side para cancelamento do stream Claude

O planejamento (REQ-SEC-06) especificava ambos. Sem eles, um stream que trava permanece consumindo conexao e tokens indefinidamente.

**Como corrigir:** Adicionar `AbortController` antes de `anthropic.messages.stream()` e `setTimeout(() => abort(), 5 * 60 * 1000)`.

### A05: Security Misconfiguration — APROVADO COM RESSALVAS

- [x] Headers de segurança implementados no `next.config.ts`: `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`, `Content-Security-Policy` (ver abaixo)
- [x] `X-DNS-Prefetch-Control: on` — presente (non-critical header, aceito)
- [x] CSP configurada com `default-src 'self'`, `object-src 'none'`, `frame-src 'none'`, `frame-ancestors` ausente mas `X-Frame-Options: DENY` cobre o caso
- [x] `.env.local` no `.gitignore`
- [x] `*.db`, `*.db-shm`, `*.db-wal` no `.gitignore`
- [x] CSP `connect-src` restringe a `'self'` e dominios autorizados do Anthropic, OpenAI e fal.ai
- [x] Supabase nao e usado (SQLite local) — sem risco de service role key

**Medium-05 — Source maps de producao nao desabilitados**

`next.config.ts` nao contem `productionBrowserSourceMaps: false`. Source maps em producao expõem o codigo-fonte da aplicacao ao browser, incluindo logica de negocio, caminhos de arquivo internos e estrutura da aplicacao.

**Como corrigir:** Adicionar `productionBrowserSourceMaps: false` ao objeto `nextConfig` em `next.config.ts`.

**Low-01 — CSP com 'unsafe-eval' e 'unsafe-inline' em script-src**

A CSP atual inclui `'unsafe-eval'` e `'unsafe-inline'` em `script-src`, o que e justificado para o ambiente de desenvolvimento (Next.js HMR). O comentario no codigo menciona que em producao `'unsafe-eval'` pode ser removido. Para o deploy final, recomenda-se testar a remocao.

**Como verificar:** Executar `next build` com `'unsafe-eval'` removido e verificar se ha erros de CSP no browser.

### A06: Vulnerable and Outdated Components — REPROVADO (High)

**High-03 — npm audit: 6 vulnerabilidades High em dependencias transitivas do Prisma**

Resultado do `npm audit`:

```
6 vulnerabilities HIGH
5 vulnerabilities moderate
Total: 11
```

**Vulnerabilidades High:**

| Pacote | CVE / Advisory | Severidade | Via |
|--------|---------------|-----------|-----|
| `@hono/node-server < 1.19.10` | GHSA-wc8c-qw6v-h7f6: Authorization bypass via encoded slashes | High | `@prisma/dev` |
| `hono <= 4.12.6` | GHSA-9r54-q6cx-xmh5: XSS via ErrorBoundary | High | `@prisma/dev` |
| `hono <= 4.12.6` | GHSA-6wqw-2p9w-4vw4: Web Cache Deception via Cache-Control | High | `@prisma/dev` |
| `hono <= 4.12.6` | GHSA-r354-f388-2fhh: IP spoofing via IP Restriction Middleware | High | `@prisma/dev` |
| `hono <= 4.12.6` | GHSA-q5qw-h33p-qvwr: Arbitrary file access via serveStatic | High | `@prisma/dev` |
| `effect < 3.20.0` | GHSA-38f7-945m-qr2g: AsyncLocalStorage context contamination | High | `@prisma/config` |

**Contexto importante:** Todas as vulnerabilidades High sao em dependencias transitivas de `prisma` (ferramenta de CLI e dev), especificamente no pacote `@prisma/dev`. O pacote `@prisma/dev` e uma dependencia de desenvolvimento do Prisma CLI usado para Studio e migrate — **nao e codigo que roda na aplicacao em producao**. O Hono nao e um servidor HTTP da aplicacao BookCraft.

**Impacto real:** Baixo para o runtime da aplicacao. O risco de `hono` e `@hono/node-server` afeta o Prisma Studio e ferramentas de desenvolvimento, nao o Next.js em producao.

**Como corrigir:** Executar `npm audit fix` (para hono — fix sem breaking change disponivel). Para `@prisma/dev`, aguardar atualizacao do Prisma que resolva a cadeia de dependencias, ou usar `overrides` no `package.json` para fixar versoes seguras das dependencias transitivas.

**Low-02 — Dependencias com semver range (`^`) em vez de versao exata**

`package.json` usa `^` em todas as dependencias, incluindo as de segurança critica (`pdf-parse`, `mammoth`, `isomorphic-dompurify`, `file-type`). O planejamento recomendava pinnagem de versoes exatas.

**Como corrigir:** Fixar versoes exatas para `pdf-parse`, `mammoth`, `isomorphic-dompurify` e `file-type` no `package.json`. O `package-lock.json` commitado mitiga parcialmente o risco em ambientes CI/CD.

### A07: Identification and Authentication Failures — NAO APLICAVEL (risco aceito)

Aplicacao single-user local sem autenticacao. Risco documentado nos security reviews do planejamento como design decision do MVP.

**Risco aceito:** Qualquer pessoa com acesso ao computador tem acesso total a aplicacao e dados. Para versao futura com usuarios multiplos ou acesso remoto, autenticacao completa deve ser implementada antes de qualquer deploy nao-local.

### A08: Software and Data Integrity Failures — APROVADO

- [x] Sem webhooks externos neste MVP — nao aplicavel
- [x] `npm ci` recomendado em CI/CD — `package-lock.json` existe e deve ser usado
- [x] Nenhum CDN externo para scripts criticos sem SRI
- [x] Dados do client sempre revalidados no server (Zod em todas as boundaries)
- [x] Arquivo `.env.example` sem valores reais — apenas placeholders

**Low-03 — package-lock.json commitado mas scripts CI/CD nao verificados**

O `package-lock.json` esta presente. Recomenda-se documentar o uso de `npm ci` (nao `npm install`) em qualquer pipeline CI/CD ou Dockerfile futuro.

### A09: Security Logging and Monitoring Failures — APROVADO

- [x] Erros de API logados no server com `console.error` identificando o endpoint: `[GET /api/books/[bookId]]`, `[POST /api/transcribe]`, etc.
- [x] Erros retornam mensagem generica ao client (`'Erro interno do servidor'`) sem expor stack trace
- [x] Erros de PRAGMA SQLite logados: `console.error('[Prisma PRAGMA]', e)`
- [x] Falha ao deletar arquivo de upload logada como warning: `console.warn('[DELETE book] Falha ao deletar arquivo')`
- [x] Erros de config invalida logados: `console.warn('[GET /api/books] config invalida')`

**Low-04 — Ausencia de logging estruturado para auditoria de acoes criticas**

Nao ha registro estruturado de acoes como criacao/delecao de livros, inicio/fim de geracao de conteudo, upload de arquivos. Para uma aplicacao com custo de API, recomenda-se logar essas acoes para diagnostico de custo e auditoria.

### A10: Server-Side Request Forgery (SSRF) — APROVADO

- [x] `generate-image/route.ts:109` — fetch da imagem do fal.ai via URL retornada pela API (nao URL do usuario), imediatamente salva localmente
- [x] `originalUrl` armazenado no banco mas nunca usado em fetch posterior
- [x] `process-manuscript/route.ts` — sem fetch externo; processa apenas buffer do arquivo
- [x] `transcribe/route.ts` — sem fetch externo; usa SDK OpenAI
- [x] `generate-chapter/route.ts`, `generate-structure/route.ts` — sem fetch de URL controlada pelo usuario

**Observacao sobre `fal/proxy/route.ts`:**

O proxy encaminha requisicoes para `https://rest.alpha.fal.ai`. O `targetPath` e extraido da URL da requisicao do cliente sem validacao de conteudo. Um cliente malicioso poderia teoricamente usar o proxy para fazer fetch para subdominios arbitrarios do fal.ai. O risco e limitado pelo dominio base (`FAL_API_BASE = 'https://rest.alpha.fal.ai'`) que nao pode ser alterado pelo cliente, apenas o path. Para mitigar completamente, adicionar CSRF ao proxy (ver High-02).

---

## 3. Verificacoes Especificas do Projeto

### Upload de Arquivos

| Item | Status | Arquivo | Observacao |
|------|--------|---------|------------|
| Path confinement em `upload.ts` | OK | `lib/upload.ts:61-70` | `getSafeUploadPath()` com verificacao de prefixo |
| UUID como nome de arquivo | OK | `lib/upload.ts:102-103` | `randomUUID()` antes de salvar |
| Magic bytes em audio | OK | `lib/upload.ts:45-57` | Validacao por assinatura de bytes |
| Magic bytes em manuscritos | OK | `lib/upload.ts:135-138` | PDF, DOCX, DOC detectados por magic bytes |
| text/plain aceito sem magic bytes | ACEITO | `lib/upload.ts:42` | TXT nao tem magic bytes confiaveis — comportamento correto |
| Regex UUID no GET /api/images | OK | `images/[filename]/route.ts:7-8` | UUID v4 + extensao valida |
| Path confinement no GET de imagens | OK | `images/[filename]/route.ts:29-34` | Verificacao de prefixo com path.sep |
| Path confinement no DELETE de imagens | OK | `books/[bookId]/images/[imageId]/route.ts:25-28` | Verificacao de prefixo |

### Dados Sensiveis

| Item | Status | Observacao |
|------|--------|------------|
| `BookImage.originalUrl` em img src | OK | Nenhum componente usa `originalUrl` — confirmado com grep |
| Console.log de chaves de API | OK | Nenhum encontrado — grep retornou vazio |
| `process.env.FAL_API_KEY` nunca retornado | OK | Apenas mensagem de erro genérica retornada |

### Exportacao EPUB/PDF/DOCX

| Item | Status | Arquivo | Observacao |
|------|--------|---------|------------|
| `TipTapContentSchema.safeParse()` antes de exportar PDF | OK | `export/pdf/route.ts:151-157` | Capitulos invalidos retornam `null` (excluidos) |
| `TipTapContentSchema.safeParse()` antes de exportar DOCX | OK | `export/docx/route.ts:128-130` | Capitulos invalidos mostram `[Conteudo nao disponivel]` |
| `TipTapContentSchema.safeParse()` antes de exportar EPUB | OK | `export/epub/route.ts:222-224` | Capitulos invalidos mostram texto placeholder |
| EPUB sem JavaScript | OK | `export/epub/route.ts` — gerado manualmente com XHTML — sem script tags |
| EPUB com escapeXml() em metadados | OK | `export/epub/route.ts:11-18` — `escapeXml()` aplicado |
| `sanitizeForExport()` chamado antes de serializar | PARCIAL | Funcao existe em `sanitize.ts` mas nao esta sendo chamada nos exportadores. O fluxo TipTap JSON -> renderizador dedicado elimina o vetor principal, mas se conteudo HTML bruto for adicionado no futuro, a ausencia de `sanitizeForExport()` nos exportadores sera um vetor. |

---

## 4. Scan de Secrets

| Tipo | Encontrado | Arquivo | Severidade |
|------|-----------|---------|-----------|
| API key hardcoded | Nao | — | OK |
| Prefixo NEXT_PUBLIC_ em secrets | Nao | — | OK |
| .env.local commitado | Nao | `.gitignore` inclui `.env*` | OK |
| .env commitado | .env existente mas apenas com DATABASE_URL | Arquivo nao contem API keys reais | OK |
| Secrets em comentarios | Nao | — | OK |
| URLs com credenciais embutidas | Nao | — | OK |
| Console.log de chaves | Nao | — | OK |

**Nota:** O arquivo `.env` na raiz contem apenas `DATABASE_URL` e e referenciado pelo Prisma para configuracao do banco de dados local. Nao contem API keys. O arquivo `.env.local` (com as API keys reais) esta corretamente no `.gitignore`.

---

## 5. Dependency Audit

```
npm audit resultado:
6 vulnerabilidades High (todas em dependencias transitivas de @prisma/dev)
5 vulnerabilidades moderate
Total: 11
```

| Vulnerabilidade | Pacote | Via | Severidade | Impacto no Runtime |
|----------------|--------|-----|-----------|-------------------|
| Authorization bypass (path traversal) | `@hono/node-server < 1.19.10` | `@prisma/dev` | High | Nulo — nao roda em producao |
| XSS via ErrorBoundary | `hono <= 4.12.6` | `@prisma/dev` | High | Nulo — nao roda em producao |
| Web Cache Deception | `hono <= 4.12.6` | `@prisma/dev` | High | Nulo — nao roda em producao |
| IP spoofing | `hono <= 4.12.6` | `@prisma/dev` | High | Nulo — nao roda em producao |
| Arbitrary file access | `hono <= 4.12.6` | `@prisma/dev` | High | Nulo — nao roda em producao |
| AsyncLocalStorage context contamination | `effect < 3.20.0` | `@prisma/config` | High | Nulo — nao roda em producao |
| Prototype Pollution | `lodash 4.0.0-4.17.21` | `@prisma/dev` | Moderate | Nulo — ferramenta de dev |

**Conclusao do Dependency Audit:** As 6 vulnerabilidades High sao em dependencias de ferramentas de desenvolvimento do Prisma (`@prisma/dev`, `@prisma/config`), nao em codigo que roda na aplicacao Next.js em producao. O `hono` e o `@hono/node-server` sao usados internamente pelo Prisma Studio e CLI, nao pelo servidor Next.js. O impacto em producao e nulo. O `npm audit fix` resolve as vulnerabilidades do `hono`, mas a correcao de `@prisma/dev` requer downgrade do Prisma ou aguardar release corrigida.

---

## 6. Problemas Encontrados

### High

**High-01 — CSRF ausente em 3 endpoints de mutacao**

- **Arquivos:** `src/app/api/books/route.ts` (POST), `src/app/api/books/[bookId]/chapters/route.ts` (POST), `src/app/api/optimize-prompt/route.ts` (POST)
- **Impacto:** Criacao nao autorizada de livros e capitulos, consumo de tokens da API Claude a partir de site malicioso
- **Como corrigir:** Implementar `src/middleware.ts` com verificacao de Origin centralizada (padrao documentado em `bookcraft-security-architecture.md` secao 4), ou adicionar verificacao inline nos 3 endpoints seguindo o padrao dos demais route handlers

**High-02 — Fal.ai proxy sem verificacao de Origin**

- **Arquivo:** `src/app/api/fal/proxy/route.ts`
- **Impacto:** Um site malicioso pode usar o proxy para consumir cota do fal.ai em nome do usuario, gerando custo financeiro
- **Como corrigir:** Adicionar verificacao de Origin no inicio de `proxyRequest()`, identica ao padrao dos outros endpoints:
  ```
  const origin = request.headers.get('origin')
  const host = request.headers.get('host')
  if (origin && host && !origin.includes(host)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }
  ```

**High-03 — 6 vulnerabilidades High no npm audit (dependencias transitivas do Prisma)**

- **Impacto no runtime:** Nulo — todas sao em ferramentas de desenvolvimento do Prisma, nao no servidor Next.js
- **Como corrigir:** `npm audit fix` (resolve hono). Para @prisma/dev, aguardar release atualizada ou usar `overrides` no package.json

### Medium

**Medium-01 — Delimitadores `<user_content>` ausentes nos prompts**
- **Arquivos:** `src/lib/prompts.ts`
- **Como corrigir:** Encapsular conteudo do usuario com `<user_content>` e `</user_content>` em `buildChapterPrompt()` e `buildStructurePrompt()`

**Medium-02 — Timeout ausente para processamento de DOCX**
- **Arquivo:** `src/app/api/process-manuscript/route.ts:24-36`
- **Como corrigir:** Envolver `extractFromDocx()` em `Promise.race` com timeout de 30 segundos, identico ao `extractFromPdf()`

**Medium-03 — MAX_TOKENS_PER_BOOK sem verificacao pre-geracao**
- **Arquivo:** `src/app/api/generate-chapter/route.ts`
- **Como corrigir:** Adicionar verificacao `if (book.tokenUsage >= MAX_TOKENS_PER_BOOK)` antes de iniciar o stream Claude

**Medium-04 — Timeout e AbortController server-side ausentes em generate-chapter**
- **Arquivo:** `src/app/api/generate-chapter/route.ts`
- **Como corrigir:** Adicionar `AbortController` com `setTimeout(() => abort(), 5 * 60 * 1000)` antes de `anthropic.messages.stream()`

**Medium-05 — Source maps de producao nao desabilitados**
- **Arquivo:** `next.config.ts`
- **Como corrigir:** Adicionar `productionBrowserSourceMaps: false` ao objeto `nextConfig`

### Low

**Low-01 — CSP com 'unsafe-eval' e 'unsafe-inline' nao removidos para producao**
- **Arquivo:** `next.config.ts:28`
- **Recomendacao:** Testar build de producao com `'unsafe-eval'` removido do `script-src`

**Low-02 — Dependencias criticas sem versao exata pinada**
- **Arquivo:** `package.json`
- **Recomendacao:** Pinnar versoes exatas de `pdf-parse`, `mammoth`, `isomorphic-dompurify`, `file-type`

**Low-03 — npm ci nao documentado para CI/CD**
- **Recomendacao:** Documentar uso de `npm ci` em qualquer pipeline ou Dockerfile futuro

**Low-04 — Ausencia de logging estruturado para auditoria de acoes criticas**
- **Recomendacao:** Adicionar log de eventos criticos (criacao/delecao de livro, inicio/fim de geracao, upload de arquivo) com timestamp para diagnostico de custo e auditoria

---

## 7. HTTP Security Headers

| Header | Configurado | Valor | Status |
|--------|-----------|-------|--------|
| `X-Frame-Options` | Sim | `DENY` | OK |
| `X-Content-Type-Options` | Sim | `nosniff` | OK |
| `Referrer-Policy` | Sim | `strict-origin-when-cross-origin` | OK |
| `Permissions-Policy` | Sim | `camera=(), microphone=(), geolocation=()` | OK |
| `Content-Security-Policy` | Sim | Ver abaixo | OK (com ressalva) |
| `Strict-Transport-Security` | Nao | — | Nao critico para app local |
| `X-DNS-Prefetch-Control` | Sim | `on` | OK (nao-critico) |

**CSP implementada:**
```
default-src 'self';
script-src 'self' 'unsafe-eval' 'unsafe-inline';  [ressalva para producao]
style-src 'self' 'unsafe-inline';
img-src 'self' data: blob: https://placehold.co https://fal.media https://*.fal.run;
font-src 'self';
connect-src 'self' https://api.anthropic.com https://api.openai.com https://fal.run https://*.fal.run;
media-src 'self' blob:;
object-src 'none';
frame-src 'none';
base-uri 'self';
form-action 'self'
```

**Nota:** `frame-ancestors` ausente, mas coberto por `X-Frame-Options: DENY`. Para producao, adicionar `frame-ancestors 'none'` a CSP e considerar remover `'unsafe-eval'`.

---

## 8. Veredicto

**APROVADO COM RESSALVAS**

O BookCraft AI esta seguro para deploy em ambiente local (uso pessoal, sem exposicao externa). Para deploy em rede local compartilhada ou acesso remoto, os 3 problemas High devem ser corrigidos primeiro.

**Antes do deploy em qualquer ambiente:**
- Corrigir High-01: CSRF em `POST /api/books`, `POST /api/books/[bookId]/chapters` e `POST /api/optimize-prompt` (via middleware.ts centralizado ou verificacao inline)
- Corrigir High-02: CSRF no proxy `fal/proxy/route.ts`
- Executar `npm audit fix` para resolver vulnerabilidades do hono

**Para as proximas sprints (Medium — nao bloqueiam deploy local):**
- Medium-02: Timeout para DOCX (mammoth)
- Medium-03: Verificacao de MAX_TOKENS_PER_BOOK pre-geracao
- Medium-04: AbortController e timeout server-side em generate-chapter
- Medium-05: `productionBrowserSourceMaps: false` no next.config.ts
- Medium-01: Delimitadores `<user_content>` nos prompts

---

*Audit gerado como parte do fluxo BookCraft AI — Security Audit pre-deploy v1.0.*
*Proximo passo: corrigir High-01 e High-02 antes de qualquer deploy em rede compartilhada.*
