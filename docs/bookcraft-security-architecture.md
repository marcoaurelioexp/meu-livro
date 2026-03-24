# Security Review — BookCraft AI (Arquitetura Técnica)

**Versão:** 1.0
**Data:** 2026-03-24
**Status:** Aprovado para Implementação
**Autor:** Security Reviewer Agent
**Referências:**
- `docs/bookcraft-architecture.md` v1.0
- `docs/bookcraft-security-prd.md` v1.0
- `docs/adr/001` a `004`

---

## Resumo Executivo

A arquitetura técnica do BookCraft AI atende adequadamente **7 de 8 requisitos** do Security Review do PRD (REQ-SEC-01 a REQ-SEC-08), com 1 requisito parcialmente atendido (REQ-SEC-05). As decisões arquiteturais resolveram o CRÍTICO-02 (Puppeteer/LFI/SSRF) pela raiz ao adotar `@react-pdf/renderer` em vez de browser headless — uma decisão de segurança exemplar documentada em ADR-003.

Foram identificados **13 novos riscos** específicos da arquitetura escolhida: **1 médio-alto**, **6 médios** e **6 baixos**. Nenhum é crítico. O risco mais relevante não coberto é a **ausência de headers HTTP de segurança** no `next.config.ts` e a **ausência de proteção CSRF** para Route Handlers de mutação — ambos relevantes mesmo em aplicação local.

---

## 1. Verificação de Compliance — REQ-SEC-01 a REQ-SEC-08

### REQ-SEC-01 — Isolamento de API Keys ✅ OK

| Checklist | Status | Evidência na Arquitetura |
|-----------|--------|--------------------------|
| SDKs com `import 'server-only'` | ✅ | `lib/anthropic.ts`, `lib/openai.ts`, `lib/falai.ts` |
| Sem `NEXT_PUBLIC_` em API keys | ✅ | `.env.example` — sem prefixo público |
| `.env.local` no `.gitignore` | ✅ | Mencionado em seção 5 e comentário no `.env.local` |
| ESLint rule `eslint-plugin-boundaries` | ✅ | `devDependencies` no `package.json` |
| Proxy fal.ai implementado | ✅ | `app/api/fal/proxy/route.ts` |

**Conclusão:** Totalmente atendido. A arquitetura implementa isolamento em três camadas: `server-only`, ESLint boundaries e proxy fal.ai.

---

### REQ-SEC-02 — Pipeline de Upload Seguro ✅ OK

| Checklist | Status | Evidência na Arquitetura |
|-----------|--------|--------------------------|
| MIME type por magic bytes | ✅ | `lib/upload.ts` com `file-type` |
| Nome UUID — nunca nome original | ✅ | `randomUUID().${ext}` em `upload.ts` |
| Diretório `chmod 700` | ✅ | `fs.writeFile(resolved, buffer, { mode: 0o600 })` |
| Path confinement check | ✅ | `path.resolve()` + verificação de prefixo `UPLOAD_DIR` |
| Extensão validada (não do usuário) | ✅ | Extensão extraída do `detected.ext` (magic bytes) |

**Conclusão:** Totalmente atendido. O código de `lib/upload.ts` documenta explicitamente cada proteção.

---

### REQ-SEC-03 — Sanitização para PDF ✅ OK (excede o requisito)

| Checklist | Status | Evidência na Arquitetura |
|-----------|--------|--------------------------|
| DOMPurify antes do Puppeteer | ✅ | `lib/sanitize.ts` para fallback Puppeteer |
| CSP no template do Puppeteer | ✅ | ADR-003 documenta CSP `script-src 'none'` |
| Bloqueio de `file://` no Puppeteer | ✅ | `page.setRequestInterception` em ADR-003 |
| **Eliminação do Puppeteer (melhor mitigação)** | ✅ | ADR-003: `@react-pdf/renderer` como solução principal |

**Conclusão:** O requisito foi **superado** — em vez de mitigar o risco, a arquitetura o eliminou pela raiz adotando `@react-pdf/renderer`. Puppeteer fica como fallback opcional com sanitização obrigatória documentada. Decisão arquitetural exemplar.

---

### REQ-SEC-04 — Prompts com Separação de Conteúdo ✅ OK

| Checklist | Status | Evidência na Arquitetura |
|-----------|--------|--------------------------|
| System prompt de segurança | ✅ | `SYSTEM_PROMPT_WRITING` em `lib/prompts.ts` |
| Delimitadores `<user_content>` | ✅ | `buildChapterPrompt()` usa delimitadores |
| `sanitizePromptInjection()` | ✅ | Função em `prompts.ts` — remove padrões de injection |
| Escape de campos de config | ✅ | `escapeMetaChars(config.audience)` |

**Conclusão:** Totalmente atendido. A função `sanitizePromptInjection()` cobre os padrões mais comuns (`ignore previous instructions`, `system:`, `[INST]`).

---

### REQ-SEC-05 — Rate Limiting e Controle de Custo ⚠️ PARCIAL

| Checklist | Status | Evidência na Arquitetura |
|-----------|--------|--------------------------|
| `lib/cost.ts` com estimativa de tokens | ✅ | Mencionado na seção 5 |
| `MAX_TOKENS_PER_BOOK` env var | ✅ | `.env.example` + verificação pré-geração |
| `tokenUsage` + `estimatedCost` no Prisma | ✅ | Schema Prisma — campos no model `Book` |
| Verificação pré-geração de texto | ✅ | `if (book.tokenUsage + estimatedTokens > MAX)` |
| Limite `MAX_IMAGES_PER_BOOK` | ⚠️ | Definido como env var, mas **ausência de verificação pré-geração de imagem** documentada no Route Handler |
| Limite de áudio por dia | ⚠️ | Não há campo de rastreamento de minutos de áudio no schema Prisma |
| Estimativa de custo exibida ao usuário | ✅ | Componente `CostEstimator.tsx` na listagem de componentes |

**Conclusão:** Parcialmente atendido. O controle de custo de **texto** (Claude) está bem implementado. O controle de **imagens** (fal.ai) e **áudio** (Whisper) carece de verificação pré-geração e rastreamento no banco. O Data Architect deve adicionar campos para isso (ver REQ-DATA-SEC-06).

---

### REQ-SEC-06 — Gestão de Streams ✅ OK

| Checklist | Status | Evidência na Arquitetura |
|-----------|--------|--------------------------|
| `AbortController` no Route Handler | ✅ | Implementado no padrão do `generate-chapter/route.ts` |
| `AbortController` no cliente | ✅ | `abortRef.current` no hook `useGeneration` |
| Timeout de 5 minutos | ✅ | `setTimeout(() => abort(), 5 * 60 * 1000)` mencionado |
| Startup cleanup de zumbis | ✅ | Busca chapters com `generationStatus: 'generating'` e reseta |
| Mutex por livro | ✅ | Verificação de `generationStatus !== 'generating'` |

**Conclusão:** Totalmente atendido. O código padrão do Route Handler demonstra AbortController em servidor e `stream.cancel()` como hook de limpeza quando o cliente desconecta.

---

### REQ-SEC-07 — SQLite WAL e Backup ✅ OK

| Checklist | Status | Evidência na Arquitetura |
|-----------|--------|--------------------------|
| `PRAGMA journal_mode=WAL` | ✅ | Singleton Prisma em `lib/prisma.ts` |
| `PRAGMA synchronous=NORMAL` | ✅ | Singleton Prisma em `lib/prisma.ts` |
| Backup automático no startup | ✅ | Copia `bookcraft.db` para `~/.bookcraft/backups/` |
| Rotação de backups (máx. 5) | ✅ | Mencionado na seção 5 |

**Conclusão:** Totalmente atendido. Observação: os PRAGMAs usam `.catch(console.error)` — ver ARQRISCO-10 abaixo.

---

### REQ-SEC-08 — Sanitização de Output para Exportação ✅ OK

| Checklist | Status | Evidência na Arquitetura |
|-----------|--------|--------------------------|
| `lib/sanitize.ts` antes de DOCX e EPUB | ✅ | Mencionado na seção 5 |
| Schemas Zod para configurações | ✅ | `validators.ts` com schemas compartilhados |
| Validação de margens (range) | ✅ | `z.number().min(0.5).max(10)` documentado |
| Limitação de metadados | ✅ | `z.string().max(500).trim()` |

**Conclusão:** Totalmente atendido. O fluxo TipTap → JSON → renderizador dedicado (sem HTML) é uma decisão arquitetural que elimina os principais vetores de injeção na exportação.

---

## 2. Novos Riscos Identificados na Arquitetura

### ARQRISCO-01 — Ausência de Headers HTTP de Segurança no `next.config.ts` | MÉDIA-ALTA

**Descrição:** O `next.config.ts` atual define apenas `serverExternalPackages`. Não há configuração de headers HTTP de segurança (`Content-Security-Policy`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`). Em aplicação local, esses headers ainda são relevantes para proteger contra:
- **Clickjacking** via `<iframe>` — mitigado por `X-Frame-Options: DENY`
- **MIME sniffing** de arquivos exportados — mitigado por `X-Content-Type-Options: nosniff`
- **Extensões de browser maliciosas** que injetam scripts — parcialmente mitigado por CSP
- **Exfiltração de dados** via scripts injetados por extensão ou XSS residual

**Impacto:** Risco moderado para app local. Aumenta para crítico se a aplicação for acessada por outra máquina na rede local ou exposta externamente.

**Configuração obrigatória para `next.config.ts`** (ver seção 4 deste documento).

---

### ARQRISCO-02 — CSRF em Route Handlers de Mutação | MÉDIA

**Descrição:** Next.js App Router Route Handlers não têm proteção CSRF automática. Sem cookies de sessão (app sem auth), o vetor clássico de CSRF não se aplica diretamente, mas um site malicioso aberto no mesmo browser pode fazer `fetch('http://localhost:3000/api/books', { method: 'DELETE', ... })` — dado que `localhost` não está protegido pelo Same-Origin Policy de sites externos.

**Impacto:**
- Um site malicioso pode deletar todos os livros do usuário
- Pode iniciar gerações de conteúdo consumindo tokens da API
- Pode modificar configurações de livros em andamento

**Recomendações:**
- Verificar o header `Origin` em Route Handlers de mutação (`POST`, `PATCH`, `DELETE`): `if (req.headers.get('origin') !== 'http://localhost:3000') return Response.json({ error: 'Forbidden' }, { status: 403 })`
- Alternativamente, adicionar um header customizado obrigatório (`X-BookCraft-Request: 1`) que extensões/sites externos não conseguem enviar cross-origin
- Para deleção de livros, considerar um campo de confirmação no body além de verificação de Origin

---

### ARQRISCO-03 — pdf-parse — Risco de OOM com PDFs Maliciosos | MÉDIA

**Descrição:** `pdf-parse` usa `pdfjs-dist` internamente para parsing. A chamada `pdfParse(buffer)` em `lib/manuscript.ts` não limita:
- Número máximo de páginas processadas
- Tamanho máximo do texto extraído
- Tempo máximo de processamento

Um PDF crafted com estrutura XML extremamente complexa, muitas páginas ou objetos circulares pode causar consumo excessivo de memória ou CPU no processo Node.js.

**Impacto:**
- OOM que mata o processo Next.js local
- CPU spike que trava a UI durante o processamento
- Possível DoS auto-infligido com arquivo malicioso disfarçado de manuscrito

**Recomendações:**
- Adicionar timeout de processamento: envolver `pdfParse(buffer)` em `Promise.race` com timeout de 30 segundos
- Limitar tamanho do texto extraído: se `result.text.length > MAX_MANUSCRIPT_CHARS`, truncar e avisar o usuário
- Verificar `result.numpages` e rejeitar PDFs com mais de N páginas (ex: 500 páginas) antes do processamento completo

---

### ARQRISCO-04 — mammoth.js — DOCX com XML Complexo (Billion Laughs) | MÉDIA

**Descrição:** Arquivos DOCX são ZIPs com XML interno. `mammoth.extractRawText({ buffer })` não tem proteção contra:
- **XML Billion Laughs** (entity expansion attack) — XML com referências circulares que expandem exponencialmente
- **DOCX ZIP bomb** — arquivo comprimido com ratio extremo que explode ao descomprimir
- **Texto enorme** — DOCX com texto muito longo que consome memória ao serializar o resultado

O formato DOCX tem histórico de CVEs em parsers (Word, LibreOffice) via XML malicioso.

**Impacto:**
- OOM/CPU spike durante extração de texto
- DoS do processo Node.js com arquivo malicioso
- Comportamento indefinido se o parser não tratar XML circular

**Recomendações:**
- Verificar tamanho do Buffer ANTES de passar ao mammoth: rejeitar arquivos > 50MB antes do parsing
- Adicionar timeout de 30 segundos para `mammoth.extractRawText()`
- Limitar tamanho do texto extraído (`result.value.length > MAX_MANUSCRIPT_CHARS`)
- Considerar sandboxing do processamento de documentos em worker thread separado para isolar OOM

---

### ARQRISCO-05 — `GeneratedImage.imageUrl` — Política de Armazenamento Não Definida | MÉDIA

**Descrição:** O campo `imageUrl` em `GeneratedImage` armazena uma URL de imagem gerada pelo fal.ai. A arquitetura não define se essa URL é:
1. **URL pública temporária do fal.ai** — expira após X horas, causando imagens quebradas no livro
2. **Imagem baixada localmente** — risco de SSRF se o servidor fizer fetch de uma URL manipulada no banco

Se o servidor fizer `fetch(imageUrl)` para download posterior (ex: ao exportar o livro), um atacante com acesso ao SQLite pode alterar `imageUrl` para `http://169.254.169.254/latest/meta-data/` (AWS metadata) ou `file:///etc/passwd` e forçar um request malicioso.

**Impacto:**
- SSRF via campo `imageUrl` manipulado no banco SQLite
- Imagens expiradas no livro exportado se URL temporária
- Exfiltração de arquivos locais em cenário de SSRF via `file://`

**Recomendações:**
- **Baixar a imagem gerada imediatamente** após a geração do fal.ai e armazenar localmente em `~/.bookcraft/uploads/` com nome UUID
- Armazenar apenas o nome do arquivo local em `GeneratedImage.filename` (não `imageUrl`)
- Se manter URL do fal.ai, validar que é do domínio autorizado antes de qualquer fetch server-side
- Ver REQ-DATA-SEC-02 para o Data Architect

---

### ARQRISCO-06 — SSE — Race Condition no Browser Auto-Reconnect | MÉDIA

**Descrição:** O ADR-002 menciona explicitamente: *"Reconnection automática do browser pode reabrir stream cancelado"*. O mutex via `generationStatus !== 'generating'` no banco mitiga parcialmente, mas existe uma **race condition**:

1. Usuário cancela a geração → `abortController.abort()` é chamado
2. O handler de abort atualiza `generationStatus = 'error'` no banco
3. **Entre o abort e a atualização do banco**, o browser faz auto-reconnect e encontra `generationStatus = 'generating'` ainda
4. Um segundo stream é iniciado simultaneamente

O intervalo de reconnect padrão do browser para SSE é de 3 segundos — tempo suficiente para a race condition.

**Impacto:**
- Dois streams simultâneos para o mesmo capítulo
- Conteúdo duplicado ou intercalado escrito no banco
- Custo dobrado de tokens na API Anthropic

**Recomendações:**
- Responder ao reconnect com `HTTP 409 Conflict` se `generationStatus === 'generating'` para o capítulo
- Adicionar um `generationId` UUID por sessão de geração — validar que o reconnect usa o mesmo `generationId`
- Desabilitar auto-reconnect SSE no cliente: após `type: 'aborted'` ou `type: 'error'`, não reabrir o EventSource automaticamente

---

### ARQRISCO-07 — Dependências com Versão `"latest"` — Risco de Supply Chain | MÉDIA

**Descrição:** O `package.json` usa `"latest"` para todas as dependências. Isso significa que `npm install` pode instalar versões com vulnerabilidades introduzidas após o desenvolvimento ou versões com breaking changes de segurança.

Pacotes de alto risco com `"latest"`:
- `pdf-parse` — CVEs históricos em pdfjs
- `epub-gen` — manutenção reduzida, possíveis vulnerabilidades não corrigidas
- `@fal-ai/client` — SDK externo que pode mudar seu comportamento
- `mammoth` — parser de formato complexo

**Impacto:**
- Introdução silenciosa de vulnerabilidades em dependências críticas
- Breaking changes que alteram comportamento de segurança (ex: `file-type` mudou API entre versões)
- Impossibilidade de reproduzir o ambiente exatamente após meses

**Recomendações:**
- Pinnar versões exatas no `package.json` para dependências de segurança crítica: `pdf-parse`, `mammoth`, `epub-gen`, `file-type`, `isomorphic-dompurify`
- Usar `package-lock.json` commitado no repositório
- Executar `npm audit` como etapa obrigatória antes de cada sprint
- Adicionar `npm audit --audit-level=high` como script no `package.json`

---

### ARQRISCO-08 — `sanitizePromptInjection()` — Cobertura Incompleta de Padrões | BAIXA

**Descrição:** A função `sanitizePromptInjection()` em `lib/prompts.ts` usa regex para remover padrões conhecidos de injection. A lista atual (`ignore previous instructions`, `system:`, `INST`) cobre os ataques mais comuns, mas não cobre padrões de contorno como:
- Unicode homoglyphs: `іgnore` (cirílico 'і' em vez de latin 'i')
- Encoding: `&#105;gnore` ou `\u0069gnore`
- Fragmentação: `ign` + continuação no próximo parágrafo
- Instruções em outros idiomas: `Ignorez les instructions précédentes` (francês)

**Impacto:** Baixo, pois o system prompt de segurança é a primeira linha de defesa e os delimitadores `<user_content>` isolam o conteúdo. A sanitização é uma defesa secundária.

**Recomendações:**
- Não depender excessivamente da sanitização por regex — é a camada mais fraca
- Garantir que o system prompt seja **sempre** o primeiro elemento, independente do conteúdo
- Adicionar log de conteúdo suspeito para auditoria: se `sanitizePromptInjection()` substituir algo, logar para diagnóstico

---

### ARQRISCO-09 — `isomorphic-dompurify` — Lacunas em Ambiente Node.js | BAIXA

**Descrição:** `isomorphic-dompurify` usa `jsdom` para simular o DOM no servidor. O DOMPurify foi projetado para rodar em browser real — sua eficácia via jsdom depende de quão fielmente o jsdom implementa as APIs de DOM usadas pelo DOMPurify para detecção de XSS.

Vetores que podem escapar da sanitização via jsdom (vs browser real):
- Ataques que exploram diferenças de parsing entre jsdom e browser
- SVG com handlers de evento (`<svg onload=...>`)
- Atributos HTML5 não implementados no jsdom

**Impacto:** Baixo, pois `@react-pdf/renderer` não renderiza HTML — o DOMPurify é relevante principalmente para exportação DOCX/EPUB. Mas se Puppeteer for ativado como fallback, a eficácia do DOMPurify via jsdom é crítica.

**Recomendações:**
- Testar explicitamente `isomorphic-dompurify` com payloads XSS conhecidos antes da Sprint de exportação
- Manter `jsdom` na versão mais recente compatível
- Para o fallback Puppeteer (se implementado), adicionar uma segunda camada de sanitização no próprio Chromium antes de `setContent()`

---

### ARQRISCO-10 — PRAGMA WAL com `.catch(console.error)` Silencioso | BAIXA

**Descrição:** Em `lib/prisma.ts`:
```typescript
prisma.$executeRaw`PRAGMA journal_mode=WAL`.catch(console.error)
prisma.$executeRaw`PRAGMA synchronous=NORMAL`.catch(console.error)
```
Se os PRAGMAs falharem (ex: banco em filesystem read-only, versão incompatível do SQLite, ou erro de Prisma), o erro é apenas logado no console. A aplicação continua sem WAL, sem proteção a crash, sem avisar o usuário.

**Impacto:** Perda silenciosa de proteção contra corrupção de dados. O usuário trabalha acreditando que está protegido.

**Recomendações:**
- Verificar o resultado do PRAGMA WAL no startup e alertar o usuário via toast se falhar
- Bloquear inicialização se WAL não puder ser ativado (ou oferecer confirmação explícita ao usuário)

---

### ARQRISCO-11 — `Book.config` como JSON Serializado sem Validação na Leitura | BAIXA

**Descrição:** O campo `config` no model `Book` armazena `BookConfig` como `String` (JSON serializado). A arquitetura documenta validação Zod na **entrada** (via Route Handlers), mas não menciona validação na **leitura** do banco.

Se o banco SQLite for editado diretamente (ferramenta externa como DB Browser for SQLite), um valor inválido em `config` pode bypassar a validação e chegar aos prompts de IA ou ao renderizador de exportação sem sanitização.

**Impacto:** Baixo no threat model atual (single-user local). Relevante se o banco for comprometido ou compartilhado.

**Recomendações:**
- Ao ler `Book.config` do banco, sempre fazer `BookConfigSchema.parse(JSON.parse(book.config))` antes de usar
- Se a validação falhar, retornar `config` padrão e alertar o usuário sobre inconsistência no banco

---

### ARQRISCO-12 — Auto-Save sem Autenticação de Requisição | BAIXA

**Descrição:** O hook `useAutoSave` envia o conteúdo do editor para `PATCH /api/books/{bookId}/chapters/{chapterId}` a cada 60 segundos sem qualquer token ou header de autenticação além do Origin. Em conjunto com ARQRISCO-02 (ausência de proteção CSRF), um site malicioso poderia potencialmente sobrescrever o conteúdo de um capítulo em edição.

**Impacto:** Baixo. Requer que o usuário tenha um site malicioso aberto simultaneamente e que conheça o UUID do bookId/chapterId.

**Recomendações:**
- Implementar verificação de `Origin` header como descrito em ARQRISCO-02
- Adicionar header customizado `X-BookCraft-Request: 1` em todas as chamadas do cliente

---

### ARQRISCO-13 — Ausência de Validação de Tamanho do Buffer de Texto (TXT) | BAIXA

**Descrição:** Em `lib/manuscript.ts`, arquivos TXT são processados com `buffer.toString('utf-8')` sem limite de tamanho do texto resultante. Um arquivo TXT de 50MB (permitido pelo limite de upload) pode gerar um string de 50 milhões de caracteres que é armazenado no banco, copiado para prompts de IA e processado pelo diff engine.

**Impacto:** Performance degradada. Possível OOM ao montar prompts de IA com conteúdo gigante. Custo alto de tokens.

**Recomendações:**
- Definir `MAX_MANUSCRIPT_CHARS = 500_000` (≈ 500 páginas de livro)
- Após extração de texto (qualquer formato), verificar tamanho e truncar com aviso ao usuário
- Considerar dividir manuscritos muito longos em seções processadas incrementalmente

---

## 3. Requisitos para o Data Architect

Os seguintes requisitos devem ser implementados no schema Prisma pelo Data Architect:

### REQ-DATA-SEC-01 — Validação do campo `Book.config` na leitura

O campo `config` é `String` (JSON serializado). O código de acesso ao banco deve sempre deserializar e validar com Zod antes de usar. Considerar armazenar como campos separados tipados em vez de JSON blob.

```
Ação: Definir se config será JSON string ou campos explícitos no schema.
Se JSON string: documentar obrigatoriedade de validação Zod em toda leitura.
```

### REQ-DATA-SEC-02 — `GeneratedImage.imageUrl` → `GeneratedImage.filename` (local)

Substituir o armazenamento de URL pública do fal.ai por download imediato + armazenamento local. O model deve ter `filename String` (UUID.png) em vez de `imageUrl String`.

```
Ação: Alterar model GeneratedImage:
- Remover: imageUrl  String
- Adicionar: filename String  // UUID.ext armazenado em ~/.bookcraft/uploads/images/
- Adicionar: originalUrl String?  // URL fal.ai como referência histórica (opcional, não usar em fetch)
```

### REQ-DATA-SEC-03 — Rastreamento de consumo de Whisper (áudio)

O REQ-SEC-05 menciona limite de minutos de áudio por dia, mas o schema não tem campo para rastrear isso.

```
Ação: Adicionar ao model AudioUpload:
- durationSeconds  Int?  // duração do áudio em segundos (obtida via API Whisper ou ffprobe)

Adicionar ao model Book:
- audioMinutesUsed Float @default(0)  // total de minutos de áudio transcritos
```

### REQ-DATA-SEC-04 — Campos de auditoria de storage nos uploads

```
Ação: Adicionar aos models AudioUpload e ManuscriptUpload:
- fileSize   Int  // tamanho em bytes — para auditoria de storage e limite de disco
- mimeType   String  // MIME type confirmado pelos magic bytes — para auditoria
```

### REQ-DATA-SEC-05 — Índice de performance para cleanup de streams zumbis

A query de startup busca chapters com `generationStatus: 'generating'` para resetar streams zumbis. Sem índice, essa query faz full scan.

```
Ação: Adicionar índice em Chapter:
@@index([generationStatus])
```

### REQ-DATA-SEC-06 — Contador de imagens por livro para REQ-SEC-05

Verificar `MAX_IMAGES_PER_BOOK` requer contar imagens no banco antes de gerar.

```
Ação: Adicionar campo derivado ou query helper:
- Verificar COUNT de GeneratedImage por bookId antes de chamar /api/generate-image
- Documentar a query de verificação na seção de padrões do Route Handler
```

---

## 4. Configurações Obrigatórias de Segurança para `next.config.ts`

O arquivo `next.config.ts` deve ser atualizado com headers HTTP de segurança antes da Sprint 1:

```typescript
import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  serverExternalPackages: [
    'mammoth',
    'pdf-parse',
    '@react-pdf/renderer',
    'epub-gen',
    'jsdom',
  ],

  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          // Impede framing (clickjacking)
          { key: 'X-Frame-Options', value: 'DENY' },
          // Impede MIME sniffing
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          // Limita referrer ao origin em cross-origin
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          // Desabilita câmera/mic/geolocalização
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
          // CSP adaptada para Next.js 14 (requer unsafe-eval para HMR em dev)
          {
            key: 'Content-Security-Policy',
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-eval' 'unsafe-inline'",  // Next.js requer estes
              "style-src 'self' 'unsafe-inline'",                  // Tailwind inline styles
              "img-src 'self' data: blob:",                        // data: para fontes, blob: para uploads preview
              "font-src 'self'",
              "connect-src 'self'",                                // Apenas localhost
              "frame-ancestors 'none'",                            // Reforça X-Frame-Options
              "form-action 'self'",
            ].join('; ')
          },
        ],
      },
    ]
  },
}

export default nextConfig
```

**Nota CSP:** Em produção (build final), `'unsafe-eval'` pode ser removido se não houver dependências que o requeiram. Testar com `next build` após remover.

### Middleware de verificação de Origin (CSRF)

Criar `src/middleware.ts` para validar Origin em rotas de mutação:

```typescript
// src/middleware.ts
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

const MUTATION_METHODS = ['POST', 'PATCH', 'PUT', 'DELETE']
const ALLOWED_ORIGIN = 'http://localhost:3000'

export function middleware(req: NextRequest) {
  // Verifica Origin apenas para mutações (não GET/HEAD)
  if (MUTATION_METHODS.includes(req.method)) {
    const origin = req.headers.get('origin')
    // Permite requests sem Origin (curl, Postman local) apenas em desenvolvimento
    if (origin && origin !== ALLOWED_ORIGIN) {
      return NextResponse.json(
        { error: 'Forbidden: origin não autorizado' },
        { status: 403 }
      )
    }
  }
  return NextResponse.next()
}

export const config = {
  matcher: '/api/:path*',
}
```

---

## 5. Checklist de Segurança — Específico da Arquitetura

### Sprint 1 — Fundação

- [ ] `next.config.ts` atualizado com headers HTTP de segurança (seção 4 deste doc)
- [ ] `src/middleware.ts` criado com verificação de Origin em mutações
- [ ] Dependências de segurança críticas com versões pinnadas (`pdf-parse`, `mammoth`, `file-type`, `epub-gen`, `isomorphic-dompurify`)
- [ ] `package-lock.json` commitado no repositório
- [ ] `npm audit --audit-level=high` sem alertas antes do primeiro commit
- [ ] `Book.config` — padrão de leitura com validação Zod documentado no `lib/validators.ts`

### Sprint 2 — Geração e Streaming

- [ ] Race condition de auto-reconnect SSE testada: cancelar geração e verificar que segundo stream não é iniciado
- [ ] Timeout de 5 minutos testado: stream deve abortar e atualizar `generationStatus = 'error'`
- [ ] Verificação de `MAX_IMAGES_PER_BOOK` implementada no Route Handler `/api/generate-image`
- [ ] Rastreamento de `audioMinutesUsed` implementado no Route Handler `/api/transcribe`
- [ ] Log de substituições em `sanitizePromptInjection()` para auditoria

### Sprint 3 — Upload e Processamento

- [ ] Timeout de 30s para `pdfParse()` e `mammoth.extractRawText()` testados com arquivos grandes
- [ ] `MAX_MANUSCRIPT_CHARS` definido e testado com arquivo TXT gigante
- [ ] Arquivo malicioso `.exe` renomeado para `.pdf` deve ser rejeitado pelo magic bytes check
- [ ] DOCX com texto enorme (> MAX) deve ser truncado com aviso ao usuário

### Sprint 4 — Exportação

- [ ] `GeneratedImage` armazenando arquivo local (não URL do fal.ai) após REQ-DATA-SEC-02
- [ ] `isomorphic-dompurify` testado com 10 payloads XSS conhecidos (OWASP XSS filter evasion)
- [ ] EPUB gerado não contém tags `<script>` ou handlers `on*` no arquivo ZIP inspecionado manualmente
- [ ] PDF gerado via `@react-pdf/renderer` não aceita conteúdo HTML raw (apenas JSON TipTap)

### Pré-MVP

- [ ] `npm audit` limpo sem vulnerabilidades críticas ou altas
- [ ] Headers HTTP verificados via DevTools (Network > Response Headers)
- [ ] CSRF testado: requisição cross-origin para `localhost:3000/api/books` deve retornar 403
- [ ] `PRAGMA journal_mode=WAL` verificado: `sqlite3 ~/.bookcraft/bookcraft.db "PRAGMA journal_mode;"` deve retornar `wal`
- [ ] Backup automático testado e arquivo restaurado com sucesso
- [ ] `grep -r "ANTHROPIC_API_KEY\|OPENAI_API_KEY\|FAL_API_KEY" .next/` deve retornar vazio

---

## 6. Resumo de Severidades

| Risco | ID | Severidade | Status |
|-------|----|-----------|--------|
| Headers HTTP de segurança ausentes | ARQRISCO-01 | MÉDIA-ALTA | Não atendido |
| CSRF em Route Handlers | ARQRISCO-02 | MÉDIA | Não atendido |
| pdf-parse OOM com PDFs maliciosos | ARQRISCO-03 | MÉDIA | Não atendido |
| mammoth.js OOM com DOCX maliciosos | ARQRISCO-04 | MÉDIA | Não atendido |
| GeneratedImage.imageUrl — SSRF potencial | ARQRISCO-05 | MÉDIA | Não atendido |
| SSE — race condition auto-reconnect | ARQRISCO-06 | MÉDIA | Parcial (mutex existe mas tem gap) |
| Dependências com versão "latest" | ARQRISCO-07 | MÉDIA | Não atendido |
| sanitizePromptInjection cobertura limitada | ARQRISCO-08 | BAIXA | Parcial |
| isomorphic-dompurify lacunas jsdom | ARQRISCO-09 | BAIXA | Não testado |
| PRAGMA WAL silencioso no catch | ARQRISCO-10 | BAIXA | Não atendido |
| Book.config sem validação na leitura | ARQRISCO-11 | BAIXA | Não atendido |
| Auto-save sem CSRF protection | ARQRISCO-12 | BAIXA | Não atendido (parte de ARQRISCO-02) |
| TXT sem limite de tamanho | ARQRISCO-13 | BAIXA | Não atendido |

---

*Documento gerado como parte do fluxo de planejamento BookCraft AI — Security Review da Arquitetura Técnica v1.0.*
*Próximo passo: Data Architect deve incorporar REQ-DATA-SEC-01 a REQ-DATA-SEC-06 no schema Prisma.*
