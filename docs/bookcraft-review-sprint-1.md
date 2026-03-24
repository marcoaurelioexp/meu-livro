# Code Review: Sprint 1 — Setup e Infraestrutura

**Data:** 2026-03-24
**Revisor:** Code Reviewer Agent
**Status: REPROVADO (1 blocker)**

---

## Objetivo do Sprint

Projeto inicializado, dependências instaladas, segurança base configurada, mock mode funcional.

---

## Nota sobre adaptacoes da implementacao

O stack agent documentou em `docs/bookcraft-status.md` decisoes tecnicas relevantes que explicam divergencias entre o schema implementado e o documento de data architecture:

- **Prisma v7 + SQLite:** campos `Json` com `@default("{}")` nao sao suportados nessa combinacao — campos usando `String` serializado sao a solucao correta para esta versao
- **`DATABASE_URL` no schema.prisma:** no Prisma v7 a URL e gerenciada pelo `prisma.config.ts`, nao pelo `datasource db` do `schema.prisma`
- **Next.js 16:** `middleware.ts` foi substituido por `proxy.ts` na raiz — o arquivo existe e implementa CSRF corretamente

Essas decisoes foram verificadas contra os arquivos da implementacao (`prisma.config.ts` e `proxy.ts`) e confirmadas como tecnicamente corretas para a stack utilizada. O review foi ajustado em conformidade.

---

## Criterio de Saida

- [x] `npm run dev` funciona sem erros
- [x] TypeScript strict ativo no `tsconfig.json`
- [x] Dependencias instaladas e resolvendo
- [x] Wrappers server-only criados com `import 'server-only'`
- [x] Headers de segurança configurados no `next.config.ts`
- [x] CSRF implementado via `proxy.ts` (adaptacao Next.js 16)
- [x] `lib/upload.ts` com pipeline seguro de upload
- [x] `lib/prompts.ts` com sanitizacao de prompt injection
- [ ] `lib/sanitize.ts` — **`server-only` ausente** (BLOCKER)
- [x] `lib/validators.ts` com schemas Zod
- [x] Schema Prisma criado e funcional
- [x] `.env.example` criado
- [x] `.gitignore` protegendo secrets

---

## Tasks Validadas

| Task | Status | Observacao |
|------|--------|-----------|
| 1.1 — Inicializar Next.js | OK | TypeScript strict, App Router, src/ dir |
| 1.2 — Dependencias UI e estado | OK | shadcn, zustand, react-hook-form, zod, lucide instalados |
| 1.3 — Prisma + SQLite | OK com ressalva | Schema funcional; divergencia menor em tipos e `onDelete` (ver W2, W3) |
| 1.4 — Dependencias de arquivos | OK | mammoth, pdf-parse, file-type instalados |
| 1.5 — Dependencias exportacao/editor | OK | @react-pdf/renderer, docx, tiptap instalados |
| 1.6 — Dependencias de IA | OK | SDKs instalados |
| 1.7 — Singleton Prisma + PRAGMAs | Ressalva | PRAGMAs silenciosos (W1) |
| 1.8 — Variaveis de ambiente | OK | .env.example correto, .gitignore protegendo |
| 1.9 — Wrappers server-only | OK | `import 'server-only'` em anthropic, openai, falai, prisma, upload, prompts |
| 1.10 — Mock mode | OK | `lib/mock.ts` funcional com delays simulados |
| 1.11 — Validators Zod | Ressalva | Schemas existem, leitura do banco sem validacao Zod (W4) |
| 1.12 — Tailwind + tokens | OK | Design system tokens em `globals.css` via `@theme inline` |
| 1.13 — Estrutura de pastas | Parcial | Pastas `store/` e `types/` ausentes, mas sao Sprint 2+ |
| 1.14 — Headers de seguranca | OK | Headers completos e corretos no `next.config.ts` |
| 1.15 — CSRF | OK (proxy.ts) | Implementado como `proxy.ts` na raiz — valido para Next.js 16 |
| 1.16 — lib/upload.ts | Ressalva | Diretorio de upload incorreto (W2), mimeType salvo errado (W3) |
| 1.17 — lib/prompts.ts | Ressalva | Sem delimitadores `<user_content>` (S2), `try/catch` vazio (W5) |
| 1.18 — Layout e pagina inicial | OK | layout, page, error, loading criados e funcionais |
| 1.19 — lib/sanitize.ts | BLOCKER | `import 'server-only'` ausente (B1) |
| 1.20 — Git e primeiro commit | N/A | Nao verificavel pelo reviewer |

---

## Pontos Positivos

- A decisao de implementar magic bytes manualmente (sem depender apenas da extensao do arquivo) e uma escolha de segurança proativa e bem executada em `lib/upload.ts`.
- Os wrappers de IA (`anthropic.ts`, `openai.ts`, `falai.ts`) sao exemplarmente minimos e corretos — `import 'server-only'` na primeira linha de cada um.
- A configuracao de headers de segurança no `next.config.ts` e completa e vai alem do minimo exigido — inclui `X-DNS-Prefetch-Control`, `media-src`, `base-uri` e `object-src` que fortalecem o perimetro de segurança.
- O `error.tsx` tem comportamento correto: exibe mensagem tecnica apenas em desenvolvimento, protegendo informacoes sensiveis em producao.
- A implementacao CSRF em `proxy.ts` usa uma abordagem robusta — deriva o `expectedOrigin` dinamicamente do header `host` em vez de hardcodar `localhost:3000`, o que e mais correto e portavel.
- O `sanitize.ts` tem tres funcoes com responsabilidades distintas: `sanitizeHtml`, `sanitizeForExport` e `stripHtml` — boa separacao de intencao.

---

## Compliance

### Design e UI

- [x] Tailwind v4 com `@import "tailwindcss"` — abordagem CSS-first correta
- [x] Design system tokens em `globals.css` via `@theme inline`
- [x] Dark mode como padrao (`style={{ colorScheme: 'dark' }}`)
- [x] `lang="pt-BR"` no `<html>`
- [x] Textos da UI em portugues (pt-BR)
- [x] Toaster (sonner) no layout raiz
- [x] `metadata` com `robots: { index: false }` — correto para app privado

### Arquitetura

- [x] `import 'server-only'` nos wrappers de API e acesso ao banco
- [x] Singleton Prisma correto com `globalForPrisma` para hot reload
- [x] TypeScript strict ativo
- [x] Alias `@/*` configurado
- [x] Estrutura `lib/` completa com todos os modulos definidos no doc
- [ ] `lib/sanitize.ts` sem `import 'server-only'` — ver B1
- [ ] `eslint-plugin-boundaries` instalado mas nao configurado no `eslint.config.mjs`

### Banco de Dados

- [x] `onDelete: Cascade` nos relacionamentos principais (Book -> Chapter, Book -> AudioUpload, etc.)
- [x] Indices de performance: `[bookId, order]`, `[bookId, generationStatus]`, `[bookId, transcriptionStatus]`
- [x] Campos de auditoria de storage (`mimeType`, `fileSize`) em AudioUpload e ManuscriptUpload
- [x] `audioMinutesUsed` em Book (REQ-DATA-SEC-03)
- [x] `filename` (UUID local) em BookImage — sem URL publica do fal.ai (REQ-DATA-SEC-02)
- [x] `prisma.config.ts` gerencia `DATABASE_URL` no Prisma v7 — correto para esta versao
- [x] Tipos `String` para campos JSON serializados — necessario no Prisma v7 + SQLite (nao suporta `Json` com default nesta combinacao)
- [ ] `onDelete` ausente em `BookImage -> Chapter` — doc especifica `onDelete: SetNull` (ver W3)
- [ ] Indice `@@index([generationStatus])` simples ausente — implementado como `@@index([bookId, generationStatus])` (ver W6)

---

## Qualidade de Codigo

### Code Smells

- [x] Sem duplicacao significativa
- [x] Sem God Classes — cada lib tem responsabilidade unica
- [x] Sem dead code
- [ ] `catch {}` vazio em `buildChapterPrompt` — erro silencioso (ver W5)

### Nomes e Legibilidade

- [x] Nomes auto-explicativos em toda a base
- [x] Funcoes descrevem o que fazem: `sanitizePromptInjection`, `checkMagicBytes`, `getSafeUploadPath`
- [x] Constantes em maiusculas: `MAX_AUDIO_SIZE`, `ALLOWED_AUDIO_SIGNATURES`
- [x] TSDoc presente nas funcoes publicas de `sanitize.ts` e `prompts.ts`
- [ ] Constante `UPLOAD_BASE_DIR` aponta para localizacao incorreta (ver W2)

### Complexidade

- [x] Funcoes dentro do limite de linhas (~20 linhas de logica)
- [x] Profundidade de indentacao adequada
- [x] Arquivos dentro do limite de 200 linhas
- [ ] `buildChapterPrompt` com 4 parametros — acima do ideal de 3 (ver S1)

### Performance

- [x] Sem queries N+1 (nenhum Route Handler implementado nesta sprint)
- [x] Magic bytes check eficiente: early return na primeira correspondencia

### React Patterns

- [x] `error.tsx` com `'use client'` correto — error boundaries exigem client component
- [x] `loading.tsx` sem `'use client'` — Server Component correto
- [x] `layout.tsx` como Server Component

### Acoplamento

- [x] `lib/prompts.ts` importa apenas de `@/lib/validators` — sem dependencia de framework
- [x] `lib/upload.ts` server-only — isolamento correto
- [x] `lib/mock.ts` sem dependencia de Prisma ou APIs externas

---

## Segurança

- [ ] `lib/sanitize.ts` sem `import 'server-only'` — **BLOCKER** (B1)
- [x] `proxy.ts` implementando CSRF com verificacao de Origin
- [x] Headers de segurança completos no `next.config.ts`
- [x] Sem `NEXT_PUBLIC_` em API keys no `.env.example`
- [x] `.env*`, `.db`, `.db-shm`, `.db-wal` no `.gitignore`
- [x] Path traversal bloqueado em `getSafeUploadPath`
- [x] UUID para todos os nomes de arquivo salvos
- [ ] `mimeType` salvo no banco e o declarado pelo cliente, nao o detectado pelos magic bytes (ver W3)
- [ ] `eslint-plugin-boundaries` nao configurado no `eslint.config.mjs` (ver W4)

---

## Regressao

Regressao nao aplicavel — Sprint 1 e o ponto de partida.

---

## Resumo de Problemas

### 🔴 Blockers (deve corrigir)

**B1 — `src/lib/sanitize.ts` sem `import 'server-only'`**

`lib/sanitize.ts` nao tem `import 'server-only'`. Qualquer componente client-side pode importar `sanitizeHtml` ou `sanitizeForExport`, o que adicionaria `isomorphic-dompurify` + `jsdom` ao bundle do browser. Alem do impacto de tamanho do bundle, `jsdom` e uma dependencia server-side que nao deve ser exposta ao cliente.

Todos os demais arquivos de `lib/` com logica server-side tem `import 'server-only'` na primeira linha. A ausencia em `sanitize.ts` e uma inconsistencia e um risco.

**Correcao:** adicionar `import 'server-only'` como primeira linha de `src/lib/sanitize.ts`.

---

### 🟡 Warnings (deveria corrigir)

**W1 — PRAGMAs WAL com `.catch(() => {})` silencioso**

Em `src/lib/prisma.ts`:
```typescript
void prisma.$executeRawUnsafe('PRAGMA journal_mode=WAL').catch(() => {})
void prisma.$executeRawUnsafe('PRAGMA synchronous=NORMAL').catch(() => {})
void prisma.$executeRawUnsafe('PRAGMA foreign_keys=ON').catch(() => {})
```

O catch vazio engole qualquer falha. Se os PRAGMAs falharem (banco em filesystem read-only, versao incompativel do SQLite), a aplicacao continua sem WAL e sem foreign keys ativas, sem nenhum aviso.

O ARQRISCO-10 do security review identifica esse risco explicitamente e recomenda alertar o usuario via toast se o WAL falhar, ou logar o erro para diagnostico.

**Correcao:** substituir `.catch(() => {})` por `.catch((err) => console.error('[Prisma] PRAGMA falhou:', err))`. Para o PRAGMA WAL especificamente, considerar logar um toast de aviso ao usuario.

---

**W2 — `UPLOAD_BASE_DIR` aponta para `process.cwd()/uploads` em vez de `~/.bookcraft/uploads`**

Em `src/lib/upload.ts`:
```typescript
const UPLOAD_BASE_DIR = path.join(process.cwd(), 'uploads')
```

O documento de arquitetura e o security review especificam que uploads devem ficar em `~/.bookcraft/uploads/` — fora do diretorio do projeto. Armazenar em `process.cwd()/uploads` significa:
- Arquivos do usuario ficam dentro da pasta do projeto
- Uma reinstalacao ou mudanca de diretorio do projeto causa perda dos uploads
- O `.gitignore` ja tem `/uploads/` para mitigar commit acidental, mas a localizacao esta errada

**Correcao:** alterar para `path.join(require('os').homedir(), '.bookcraft', 'uploads')` ou equivalente usando `os.homedir()`.

---

**W3 — `mimeType` salvo no banco e o declarado pelo cliente, nao o detectado pelos magic bytes**

Em `saveAudioUpload` e `saveManuscriptUpload`, a funcao retorna `mimeType: declaredMimeType` — o MIME que o cliente declarou, nao o que foi detectado pelos magic bytes.

O arquivo e rejeitado se os magic bytes nao batem. Mas quando aceito, o `mimeType` salvo no banco pode ser incorreto (cliente declara `audio/mpeg`, envia `audio/wav` — ambos aceitos pelo validador, mas o MIME registrado fica errado). O REQ-DATA-SEC-04 especifica que o MIME salvo deve ser o "confirmado pelos magic bytes".

**Correcao:** a funcao `checkMagicBytes` deve retornar o `mimeType` detectado (nao apenas um boolean), e esse valor deve ser usado no retorno.

---

**W4 — `eslint-plugin-boundaries` instalado mas nao configurado**

O package `eslint-plugin-boundaries` nao aparece em `package.json` nem no `eslint.config.mjs`. O TASK-1.6 exige essa configuracao como garantia de que os SDKs server-only nao sejam importados em componentes client.

Atualmente a protecao e fornecida apenas pelo `import 'server-only'` (que lanca erro em runtime/build se importado no cliente) e pela ausencia de import explicito nos componentes. O ESLint rule adicionaria uma camada de protecao em tempo de desenvolvimento.

**Correcao:** instalar `eslint-plugin-boundaries` e configurar regra no `eslint.config.mjs` proibindo importacao de `lib/anthropic`, `lib/openai`, `lib/falai`, `lib/prisma`, `lib/upload`, `lib/sanitize` em arquivos com `'use client'`.

---

**W5 — `catch {}` vazio em `buildChapterPrompt` — erro silencioso**

Em `src/lib/prompts.ts`:
```typescript
let configObj: Partial<BookConfig> = { title: book.title }
try {
  configObj = JSON.parse(book.config) as BookConfig
} catch {}
```

O `catch {}` vazio engole erros de parse silenciosamente. Se `book.config` vier corrompido do banco, a funcao continua com objeto incompleto sem nenhum feedback. Alem disso, `as BookConfig` e um type assertion sem validacao Zod — viola ARQRISCO-11.

**Correcao:** substituir por `catch (err) { console.error('[prompts] config parse falhou:', err) }` e usar `BookConfigSchema.safeParse` em vez de cast direto.

---

**W6 — Indice `@@index([generationStatus])` simples ausente no model Chapter**

O REQ-DATA-SEC-05 especifica:
```
Adicionar índice em Chapter:
@@index([generationStatus])
```

O schema implementado tem `@@index([bookId, generationStatus])` — um indice composto. Para a query de startup que busca zumbis (`WHERE generationStatus = 'GENERATING'` sem filtrar por bookId), um indice simples em `generationStatus` seria mais eficiente. O indice composto cobre o caso mas nao e otimo para essa query especifica.

**Correcao:** adicionar `@@index([generationStatus])` ao model `Chapter` (manter o composto tambem, pois serve outras queries).

---

### 🟢 Suggestions (poderia melhorar)

**S1 — `buildChapterPrompt` com 4 parametros**

`buildChapterPrompt(chapter, book, previousChapterSummary?, transcription?)` tem 4 parametros onde 2 sao opcionais. Considerar agrupar os opcionais em um objeto `context?` para melhor legibilidade.

---

**S2 — Prompts sem delimitadores `<user_content>`**

O TASK-1.17 exige que "todo conteudo do usuario fique dentro de `<user_content>...</user_content>`". Nos prompts de `buildStructurePrompt` e `buildChapterPrompt`, o conteudo sanitizado e inserido diretamente. Os delimitadores adicionam separacao semantica que modelos de linguagem entendem como boundary de contexto.

---

**S3 — `next.config.ts`: `connect-src` inclui dominios externos das APIs**

A CSP permite `connect-src` para `api.anthropic.com`, `api.openai.com`, `fal.run`. Para app local, as chamadas a essas APIs sao feitas pelos Route Handlers (servidor), nao pelo browser. O `connect-src` no browser nao e necessario para o funcionamento — sua presenca amplia a superfice de ataque em caso de XSS.

---

**S4 — `sanitize.ts`: links com `target` sem `noopener noreferrer` forcado**

`ADD_ATTR: ['target']` adiciona o atributo sem forcadamente definir `rel="noopener noreferrer"`. Links com `target="_blank"` sem `noopener` permitem que a pagina aberta acesse `window.opener`.

---

**S5 — `package.json` sem script `audit`**

Adicionar `"audit": "npm audit --audit-level=high"` ao `scripts` — o security review recomenda isso como step obrigatorio pre-sprint.

---

## Veredicto

**REPROVADO — 1 blocker encontrado.**

O stack agent deve corrigir o blocker abaixo antes de avancar para a Sprint 2:

**B1** — Adicionar `import 'server-only'` como primeira linha de `src/lib/sanitize.ts`

Os 6 warnings (W1 a W6) tambem devem ser corrigidos antes de avancar. As 5 suggestions (S1 a S5) sao pendencia tecnica nao bloqueante — anotar no status file.

Apos as correcoes, o Code Review roda novamente para confirmar resolucao.
