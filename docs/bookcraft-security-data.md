# Security Review — BookCraft AI (Schema de Dados)

**Versão:** 1.0
**Data:** 2026-03-24
**Status:** Aprovado com ressalvas (REQ-DATA-SEC-01 parcial)
**Autor:** Security Reviewer Agent
**Referências:**
- `docs/bookcraft-data-architecture.md` v1.0
- `docs/bookcraft-security-architecture.md` v1.0 (REQ-DATA-SEC-01 a REQ-DATA-SEC-06)

---

## Resumo Executivo

O schema Prisma do BookCraft AI atende **5 de 6 requisitos** de segurança definidos pelo Security Review da Arquitetura (REQ-DATA-SEC-01 a REQ-DATA-SEC-06), com REQ-DATA-SEC-01 **parcialmente atendido**: a validação Zod está documentada para `Book.config`, mas não para `Book.structure` e `Chapter.content`, que também são campos `Json` usados em operações críticas.

Foram identificados **7 novos riscos** específicos do schema: **2 médios** e **5 baixos**. Nenhum é crítico. O risco mais relevante é a **ausência de validação de `durationSeconds`** no incremento de `audioMinutesUsed`, que pode permitir bypass do limite de transcrição com valor negativo. O segundo risco relevante é a **deleção silenciosa de arquivos físicos** no `deleteBook`, que deixa arquivos órfãos no disco sem rastreamento.

---

## 1. Verificação de Compliance — REQ-DATA-SEC-01 a REQ-DATA-SEC-06

### REQ-DATA-SEC-01 — Validação do campo `Book.config` na leitura ⚠️ PARCIAL

| Checklist | Status | Evidência |
|-----------|--------|-----------|
| `Book.config` declarado como `Json` (não `String`) | ✅ | Schema Prisma seção 2.3 — elimina `JSON.parse()` manual |
| `BookConfigSchema.safeParse(book.config)` documentado | ✅ | REQ-DATA-SEC-01 seção 8 com código de exemplo |
| Fallback para config padrão em caso de falha | ✅ | Retorna `HTTP 422` com mensagem clara ao usuário |
| `Book.structure` validado com Zod na leitura | ⚠️ | **Não documentado.** `structure` é `Json` usado em prompts de IA e criação de capítulos — mesma necessidade de validação do `config` |
| `Chapter.content` (TipTap JSON) validado com Zod na leitura | ⚠️ | **Não documentado.** Usado na exportação PDF/DOCX/EPUB — conteúdo corrompido pode crashar o renderizador |

**Conclusão:** Parcialmente atendido. O requisito original focava em `Book.config`, que está coberto. Porém `Book.structure` e `Chapter.content` são igualmente críticos e carecem de validação Zod documentada na leitura. Ver DATARISCO-01.

---

### REQ-DATA-SEC-02 — `BookImage.filename` (local) em vez de `imageUrl` ✅ OK

| Checklist | Status | Evidência |
|-----------|--------|-----------|
| Campo `filename` com UUID local | ✅ | Schema seção 2.5 — `filename String` (UUID.ext) |
| `originalUrl` apenas para auditoria, nunca em `fetch()` | ✅ | Comentário explícito no schema e na seção 8 |
| Route Handler `GET /api/images/[filename]` mencionado | ✅ | Seção 8 documenta validação do parâmetro antes de resolver path |
| Validação regex de `filename` no Route Handler | ⚠️ | Mencionado mas sem regex explícito documentado — ver DATARISCO-04 |

**Conclusão:** Atendido. A decisão de armazenar `filename` local em vez de URL pública do fal.ai elimina o vetor SSRF principal identificado em ARQRISCO-05. Ressalva sobre validação no Route Handler documentada em DATARISCO-04.

---

### REQ-DATA-SEC-03 — Rastreamento de consumo Whisper (áudio) ✅ OK

| Checklist | Status | Evidência |
|-----------|--------|-----------|
| `AudioUpload.durationSeconds Float?` | ✅ | Schema seção 2.6 |
| `Book.audioMinutesUsed Float @default(0)` | ✅ | Schema seção 2.3 |
| `incrementAudioMinutes()` implementado | ✅ | Query helper seção 5.8 |
| Verificação pré-transcrição com `MAX_AUDIO_MINUTES_PER_BOOK` | ✅ | Código em seção 8 REQ-DATA-SEC-03 |
| Validação de `durationSeconds >= 0` | ⚠️ | **Ausente.** Valor negativo decrementa o contador — ver DATARISCO-03 |

**Conclusão:** Atendido com ressalva. O rastreamento está implementado corretamente, mas a ausência de validação do valor de `durationSeconds` cria uma brecha de bypass. Ver DATARISCO-03.

---

### REQ-DATA-SEC-04 — Campos de auditoria de storage nos uploads ✅ OK

| Checklist | Status | Evidência |
|-----------|--------|-----------|
| `AudioUpload.mimeType String` | ✅ | Schema seção 2.6 — magic bytes confirmed |
| `AudioUpload.fileSize Int` | ✅ | Schema seção 2.6 — máximo 25MB validado |
| `ManuscriptUpload.mimeType String` | ✅ | Schema seção 2.7 |
| `ManuscriptUpload.fileSize Int` | ✅ | Schema seção 2.7 — máximo 50MB validado |
| Preenchidos em `lib/upload.ts` antes de persistir | ✅ | Documentado na seção 8 REQ-DATA-SEC-04 |

**Conclusão:** Totalmente atendido. Ambos os modelos têm `mimeType` e `fileSize` com semântica clara (magic bytes, não nome do arquivo).

---

### REQ-DATA-SEC-05 — Índice para cleanup de streams zumbis ✅ OK

| Checklist | Status | Evidência |
|-----------|--------|-----------|
| `@@index([generationStatus])` no model `Chapter` | ✅ | Schema seção 2.4 |
| `cleanupStaleGenerations()` usa o índice | ✅ | Query seção 5.5 — `WHERE generationStatus = 'GENERATING' AND updatedAt < $threshold` |
| Threshold de 10 minutos documentado | ✅ | `const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000)` |
| Chamado no startup da aplicação | ✅ | Documentado em `db-init.ts` seção 4.2 |

**Conclusão:** Totalmente atendido. O índice composto com `generationStatus` garante performance na query de startup mesmo com muitos capítulos.

---

### REQ-DATA-SEC-06 — Contador de imagens por livro ✅ OK

| Checklist | Status | Evidência |
|-----------|--------|-----------|
| `checkImageLimit(bookId)` implementado | ✅ | Query helper seção 5.9 |
| Usa `prisma.bookImage.count()` com índice | ✅ | `@@index([bookId])` no model `BookImage` |
| Chamado em `/api/generate-image` antes do fal.ai | ✅ | Documentado na seção 8 REQ-DATA-SEC-06 |
| `MAX_IMAGES_PER_BOOK` via env var | ✅ | `parseInt(process.env.MAX_IMAGES_PER_BOOK ?? '20', 10)` |

**Conclusão:** Totalmente atendido. A verificação pré-geração com contagem real no banco fecha o gap identificado em REQ-SEC-05 do Security Review da Arquitetura.

---

## 2. Novos Riscos Identificados no Schema

### DATARISCO-01 — `Book.structure` e `Chapter.content` sem validação Zod na leitura | MÉDIA

**Descrição:** O REQ-DATA-SEC-01 cobre apenas `Book.config` para validação Zod na leitura. No entanto, outros dois campos `Json` têm uso igualmente crítico sem validação documentada:

- **`Book.structure`** — Array `[{ order, title, description? }]` usado em:
  - Criação dos registros `Chapter` (falha aqui quebra o livro inteiro)
  - Prompts de IA (estrutura corrompida → prompt malformado → geração incorreta)
  - Exibição na UI como "índice do livro"

- **`Chapter.content`** — TipTap `JSONContent` usado em:
  - Exportação PDF via `@react-pdf/renderer` (crash se JSON inválido)
  - Exportação DOCX via `docx` lib (crash ou output corrompido)
  - Exportação EPUB (idem)
  - Renderização no editor TipTap (hydration error em client)

Se o banco SQLite for editado diretamente (ex: DB Browser for SQLite) com dados malformados, esses campos chegam ao código sem nenhuma barreira.

**Impacto:**
- Crash do exportador com conteúdo `Chapter.content` malformado — erro não tratado pode expor stack trace ao usuário
- Prompt de IA corrompido via `Book.structure` inválido — pode contornar a estrutura de capítulos esperada
- `Chapter.content` com strings muito longas pode causar OOM no renderizador PDF

**Recomendações:**
- Definir `BookStructureSchema` em `src/lib/validators.ts`:
  ```typescript
  export const BookStructureItemSchema = z.object({
    order: z.number().int().min(1).max(100),
    title: z.string().min(1).max(200).trim(),
    description: z.string().max(500).trim().optional(),
  })
  export const BookStructureSchema = z.array(BookStructureItemSchema).max(50)
  ```
- Definir `TipTapContentSchema` em `src/lib/validators.ts` — validação mínima (não exaustiva):
  ```typescript
  export const TipTapContentSchema = z.object({
    type: z.literal('doc'),
    content: z.array(z.record(z.unknown())).max(10_000),
  })
  ```
- Aplicar validação ao ler `book.structure` antes de criar capítulos e montar prompts
- Aplicar validação ao ler `chapter.content` antes de exportar — retornar erro controlado se inválido

---

### DATARISCO-02 — `deleteBook` — deleção silenciosa de arquivos físicos | MÉDIA

**Descrição:** A função `deleteBookCascade` (seção 5.6) deleta arquivos físicos com:

```typescript
fs.unlink(path.join(UPLOAD_DIR, u.filePath)).catch(() => {})
```

O `.catch(() => {})` silencia todos os erros de `fs.unlink`. Isso significa que:

1. Se um arquivo não existir no disco (já deletado manualmente), a operação continua sem erro — **comportamento correto**
2. Se `fs.unlink` falhar por permissão, filesystem corrompido ou outro motivo, o arquivo fica permanentemente orphaned no disco **sem nenhum registro no banco para rastreamento posterior**
3. Não há log do caminho do arquivo que falhou ao ser deletado
4. Se o processo Node.js morrer entre o step 2 (banco deletado via CASCADE) e step 3 (arquivos físicos deletados), os arquivos ficam permanentemente no disco sem registro no banco — a única forma de detectar é uma auditoria manual do `~/.bookcraft/uploads/`

**Impacto:**
- Acúmulo silencioso de arquivos órfãos em `~/.bookcraft/uploads/` ao longo do tempo
- Nenhum mecanismo de detecção ou limpeza automática de órfãos
- Para apps de longa duração, o diretório de uploads pode crescer indefinidamente sem que o usuário perceba

**Recomendações:**
- Substituir `.catch(() => {})` por log explícito:
  ```typescript
  fs.unlink(path.join(UPLOAD_DIR, u.filePath)).catch((err) => {
    console.warn(`[deleteBook] Falha ao deletar arquivo ${u.filePath}:`, err.code)
  })
  ```
- Adicionar uma função de auditoria de storage `auditOrphanedFiles()` que compara arquivos em `~/.bookcraft/uploads/` com registros no banco — executar periodicamente ou via endpoint de admin
- Documentar a ordem de operações do `deleteBook` como potencialmente não-atômica e o risco de órfãos em caso de falha entre steps

---

### DATARISCO-03 — `audioMinutesUsed` sem validação de `durationSeconds` | MÉDIA

**Descrição:** A função `incrementAudioMinutes(bookId, durationSeconds)` calcula `minutes = durationSeconds / 60` e faz `{ audioMinutesUsed: { increment: minutes } }` sem nenhuma validação do valor de `durationSeconds`.

**Vetores de abuso:**
- **Valor negativo:** Se `durationSeconds` vier da resposta da API Whisper e esta for falsificada (ex: MITM em rede local, ou erro de parsing da resposta), um valor negativo decrementaria `audioMinutesUsed`, permitindo uso ilimitado da API Whisper mesmo após atingir o limite
- **Valor zero:** `durationSeconds: 0` não incrementa — arquivo poderia ser transcrito infinitamente sem consumir cota
- **Valor absurdo:** `durationSeconds: 86400` (24h) ultrapassaria qualquer `MAX_AUDIO_MINUTES_PER_BOOK` razoável em uma única transcrição

**Impacto:**
- Bypass do limite `MAX_AUDIO_MINUTES_PER_BOOK` com custo não controlado na API Whisper
- No contexto local single-user, o impacto financeiro recai sobre o próprio usuário

**Recomendações:**
- Validar `durationSeconds` antes de chamar `incrementAudioMinutes()`:
  ```typescript
  const MAX_AUDIO_FILE_SECONDS = 4 * 60 * 60 // 4 horas — limite realista de um arquivo de áudio
  if (durationSeconds <= 0 || durationSeconds > MAX_AUDIO_FILE_SECONDS) {
    throw new Error(`durationSeconds inválido: ${durationSeconds}`)
  }
  ```
- Definir `MAX_AUDIO_FILE_SECONDS` como env var ou constante em `lib/constants.ts`
- A verificação de limite deve acontecer ANTES do incremento, não apenas ANTES da transcrição (para cobrir re-transcrições do mesmo arquivo)

---

### DATARISCO-04 — Route Handler `GET /api/images/[filename]` sem regex de validação documentado | BAIXA

**Descrição:** O REQ-DATA-SEC-02 menciona que o Route Handler que serve imagens locais "valida que `filename` é apenas `{uuid}.ext` (sem slashes, sem path traversal) antes de resolver o caminho físico", mas não documenta o regex ou o padrão de validação. O parâmetro `[filename]` vem da URL e pode conter:
- Path traversal: `../../../etc/passwd`
- Null bytes: `uuid.png%00.html`
- Nomes longos que causam erro de buffer no filesystem

**Impacto:** Baixo — o risco só se concretiza se o Route Handler for implementado sem validação, mas a ausência de especificação aumenta a probabilidade de implementação insegura.

**Recomendações:**
- Documentar o regex obrigatório para validação de `filename` no Route Handler:
  ```typescript
  // Aceita apenas: UUID v4 . extensão válida (2-4 chars)
  const SAFE_FILENAME_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.[a-z]{2,4}$/
  if (!SAFE_FILENAME_REGEX.test(filename)) {
    return Response.json({ error: 'Arquivo não encontrado' }, { status: 404 })
  }
  ```
- Usar `404` em vez de `400` ou `403` — não revelar ao atacante se o filename foi rejeitado por formato inválido ou por não existir
- Adicionar verificação de confinamento após `path.resolve()` (mesmo padrão do `lib/upload.ts`)

---

### DATARISCO-05 — `BookImage.originalUrl` sem proteção contra uso acidental em `fetch()` | BAIXA

**Descrição:** O campo `originalUrl String?` no model `BookImage` armazena a URL pública do fal.ai como auditoria histórica. O schema documenta "NUNCA fazer `fetch()` server-side" via comentário de código. No entanto, não há nenhum mecanismo técnico que impeça um desenvolvedor de usar esse campo em uma chamada `fetch()` futuramente — especialmente em funcionalidades de "re-download" ou "refresh de imagem".

Se `originalUrl` for usado em um `fetch()` server-side:
- URL maliciosa no banco → SSRF via `originalUrl`
- URL `file://` → leitura de arquivos locais
- URL de rede interna → acesso a serviços não expostos externamente

**Impacto:** Baixo no estado atual — o campo está claramente documentado como somente-leitura. Relevante para manutenção futura do código.

**Recomendações:**
- Considerar renomear `originalUrl` para `_falAuditUrl` ou `falAuditUrl` — o prefixo ou nome indica que é para auditoria, não para operação
- Adicionar comentário no schema explicitando que o campo deve ser ignorado em qualquer `fetch()`:
  ```prisma
  // AUDITORIA APENAS — nunca usar em fetch() server-side (SSRF via ARQRISCO-05)
  // Usar apenas para exibição informativa na UI
  falAuditUrl String?
  ```
- Incluir na code review checklist: qualquer uso de `originalUrl`/`falAuditUrl` em `fetch()` é blocker automático

---

### DATARISCO-06 — Seed instancia `new PrismaClient()` diretamente (viola regra do CLAUDE.md) | BAIXA

**Descrição:** O arquivo `prisma/seed.ts` (seção 6.1) instancia `new PrismaClient()` diretamente:

```typescript
const prisma = new PrismaClient()
```

O CLAUDE.md do projeto documenta explicitamente: "Nunca instanciar `new PrismaClient()` fora de `src/lib/prisma.ts`". Embora o seed seja um script isolado (processo Node.js único que inicia, executa e encerra), essa inconsistência:

1. Quebra a regra documentada e estabelece um precedente perigoso
2. Se o seed for adaptado para uso em Route Handler (ex: reset de dados em dev), o uso direto de `new PrismaClient()` causaria pool exhaustion

**Impacto:** Baixo — o seed roda em contexto isolado e fecha a conexão no `finally`. Mas é uma violação de padrão documentado.

**Recomendações:**
- Exceção documentada no próprio arquivo seed:
  ```typescript
  // EXCEÇÃO JUSTIFICADA: seed é script isolado (não Next.js)
  // O padrão singleton de src/lib/prisma.ts não se aplica aqui
  // pois este script roda fora do contexto do servidor Next.js
  const prisma = new PrismaClient()
  ```
- Adicionar ao CLAUDE.md a exceção: "O singleton Prisma em `src/lib/prisma.ts` é obrigatório em todo código Next.js (Server Components, Route Handlers, Server Actions). Scripts `prisma/seed.ts` são exceção documentada."

---

### DATARISCO-07 — `cleanupStaleGenerations` sem cleanup de arquivos de upload associados | BAIXA

**Descrição:** A função `cleanupStaleGenerations()` (seção 5.5) reseta `generationStatus = 'ERROR'` para chapters com geração travada há mais de 10 minutos. No entanto, a função não verifica nem limpa arquivos de `AudioUpload` ou `ManuscriptUpload` que podem ter sido criados durante uma geração que nunca completou (ex: upload feito mas transcrição travou com `transcriptionStatus = 'PROCESSING'`).

Cenário de acúmulo:
1. Usuário faz upload de áudio → registro `AudioUpload` criado com `transcriptionStatus = 'PROCESSING'`
2. Processo de transcrição trava → status fica `PROCESSING` indefinidamente
3. `cleanupStaleGenerations()` reseta `Chapter.generationStatus` mas não toca `AudioUpload.transcriptionStatus`
4. Os arquivos físicos de upload permanecem no disco
5. Se o usuário deletar o livro, o `deleteBook()` remove os registros do banco e tenta deletar os arquivos — mas sem log de falhas (DATARISCO-02), nem isso é garantido

**Impacto:** Baixo — acúmulo gradual de arquivos de upload com transcrições travadas.

**Recomendações:**
- Extender `cleanupStaleGenerations()` para incluir uploads travados:
  ```typescript
  // Resetar transcrições travadas há mais de 30 minutos
  await prisma.audioUpload.updateMany({
    where: {
      transcriptionStatus: 'PROCESSING',
      createdAt: { lt: new Date(Date.now() - 30 * 60 * 1000) },
    },
    data: { transcriptionStatus: 'ERROR' },
  })
  ```
- Threshold diferente para uploads (30 min) vs gerações (10 min) — uploads dependem de API externa

---

## 3. Recomendações para o Backlog Agent

As seguintes tasks de segurança devem ser incluídas nas sprints de implementação:

### Sprint 1 — Fundação (tasks a adicionar)

| Prioridade | Task | Risco Mitigado |
|-----------|------|---------------|
| P1 | Definir `BookStructureSchema` e `TipTapContentSchema` em `src/lib/validators.ts` | DATARISCO-01 |
| P1 | Documentar regex de validação do `[filename]` em `GET /api/images/[filename]` | DATARISCO-04 |
| P2 | Adicionar validação de `durationSeconds >= 0` e `<= MAX_AUDIO_FILE_SECONDS` em `incrementAudioMinutes()` | DATARISCO-03 |
| P2 | Substituir `.catch(() => {})` por log de warning em `deleteBook()` para arquivos não deletados | DATARISCO-02 |
| P3 | Adicionar comentário de exceção justificada no `prisma/seed.ts` | DATARISCO-06 |
| P3 | Renomear `originalUrl` para `falAuditUrl` com comentário explícito no schema | DATARISCO-05 |

### Sprint 2 — Geração e Streaming (tasks a adicionar)

| Prioridade | Task | Risco Mitigado |
|-----------|------|---------------|
| P2 | Validar `book.structure` com `BookStructureSchema` antes de criar capítulos no Route Handler | DATARISCO-01 |
| P2 | Validar `durationSeconds` retornado pela API Whisper antes de chamar `incrementAudioMinutes()` | DATARISCO-03 |
| P3 | Extender `cleanupStaleGenerations()` para resetar `AudioUpload.transcriptionStatus = 'PROCESSING'` com threshold de 30min | DATARISCO-07 |

### Sprint 4 — Exportação (tasks a adicionar)

| Prioridade | Task | Risco Mitigado |
|-----------|------|---------------|
| P1 | Validar `chapter.content` com `TipTapContentSchema` antes de exportar (PDF/DOCX/EPUB) | DATARISCO-01 |
| P2 | Implementar `auditOrphanedFiles()` — compara `~/.bookcraft/uploads/` com registros no banco | DATARISCO-02 |

---

## 4. Checklist de Segurança Pré-Deploy — Banco de Dados

### Integridade do Schema

- [ ] `npx prisma validate` sem erros
- [ ] `npx prisma migrate status` — todas as migrations aplicadas
- [ ] `sqlite3 ~/.bookcraft/bookcraft.db "PRAGMA journal_mode;"` retorna `wal`
- [ ] `sqlite3 ~/.bookcraft/bookcraft.db "PRAGMA foreign_keys;"` retorna `1` (obrigatório chamar `initDatabase()` primeiro)
- [ ] Backup do banco antes do deploy: `cp ~/.bookcraft/bookcraft.db ~/.bookcraft/backups/bookcraft-predeploy-$(date +%Y%m%d).db`

### Validações de Dados

- [ ] `BookConfigSchema.safeParse()` testado com config inválido — deve retornar HTTP 422
- [ ] `BookStructureSchema.safeParse()` definido e testado em `src/lib/validators.ts`
- [ ] `TipTapContentSchema.safeParse()` definido e testado em `src/lib/validators.ts`
- [ ] `incrementAudioMinutes()` com `durationSeconds = -1` deve lançar erro (não decrementar)
- [ ] `incrementAudioMinutes()` com `durationSeconds = 0` deve lançar erro (não aceitar)

### Filesystem e Uploads

- [ ] `~/.bookcraft/uploads/` com permissão `700` (`ls -la ~/.bookcraft/`)
- [ ] `~/.bookcraft/uploads/images/` existe e tem permissão correta
- [ ] `GET /api/images/[filename]` com `filename = "../../../etc/passwd"` retorna HTTP 404 (não 403, não 500)
- [ ] `GET /api/images/[filename]` com `filename = "valid-uuid.png"` retorna a imagem corretamente
- [ ] Seed não cria arquivos físicos reais em `~/.bookcraft/uploads/` (apenas registros mock no banco)

### Cascade e Deleção

- [ ] Deletar um Book remove todos os Chapter, BookImage, AudioUpload, ManuscriptUpload do banco (verificar via `prisma studio`)
- [ ] `PRAGMA foreign_keys=ON` é chamado antes de qualquer `deleteBook()` (verificar `db-init.ts`)
- [ ] Log de warning aparece no console se `fs.unlink` falhar durante `deleteBook()`
- [ ] Deletar um Chapter com `chapterId` em BookImage → imagem mantida no livro com `chapterId = null` (verificar `onDelete: SetNull`)

### Auditoria

- [ ] `audioMinutesUsed` no banco nunca é negativo: `SELECT * FROM Book WHERE audioMinutesUsed < 0` deve retornar vazio
- [ ] `tokenUsage` no banco nunca é negativo: `SELECT * FROM Book WHERE tokenUsage < 0` deve retornar vazio
- [ ] Nenhum `filePath` em AudioUpload ou ManuscriptUpload contém `/` ou `..`: `SELECT * FROM AudioUpload WHERE filePath LIKE '%/%'` deve retornar vazio
- [ ] `npm audit --audit-level=high` sem vulnerabilidades críticas ou altas

---

## 5. Resumo de Compliance e Severidades

### Compliance REQ-DATA-SEC

| Requisito | Status | Lacuna |
|-----------|--------|--------|
| REQ-DATA-SEC-01 — Validação `Book.config` na leitura | ⚠️ PARCIAL | `Book.structure` e `Chapter.content` sem Zod schema documentado |
| REQ-DATA-SEC-02 — `BookImage.filename` local | ✅ OK | Regex de validação no Route Handler não documentado (DATARISCO-04) |
| REQ-DATA-SEC-03 — Rastreamento de áudio Whisper | ✅ OK | Validação de `durationSeconds` ausente (DATARISCO-03) |
| REQ-DATA-SEC-04 — Campos de auditoria nos uploads | ✅ OK | — |
| REQ-DATA-SEC-05 — Índice para cleanup de zumbis | ✅ OK | — |
| REQ-DATA-SEC-06 — Contador de imagens por livro | ✅ OK | — |

### Novos Riscos do Schema

| Risco | ID | Severidade | Status |
|-------|----|-----------|--------|
| `Book.structure` e `Chapter.content` sem Zod na leitura | DATARISCO-01 | MÉDIA | Não atendido |
| `deleteBook` — deleção silenciosa de arquivos físicos | DATARISCO-02 | MÉDIA | Não atendido |
| `audioMinutesUsed` sem validação de `durationSeconds` | DATARISCO-03 | MÉDIA | Não atendido |
| `GET /api/images/[filename]` sem regex documentado | DATARISCO-04 | BAIXA | Não atendido |
| `BookImage.originalUrl` sem proteção contra uso em fetch | DATARISCO-05 | BAIXA | Parcial (comentário, sem proteção técnica) |
| Seed usa `new PrismaClient()` direto (viola CLAUDE.md) | DATARISCO-06 | BAIXA | Não atendido (exceção não documentada) |
| `cleanupStaleGenerations` sem cleanup de uploads travados | DATARISCO-07 | BAIXA | Não atendido |

---

*Documento gerado como parte do fluxo de planejamento BookCraft AI — Security Review do Schema de Dados v1.0.*
*Próximo passo: Backlog Agent deve incorporar as tasks de segurança deste documento nas sprints de implementação.*
