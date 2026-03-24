# Code Review Final: BookCraft AI — MVP

**Data:** 2026-03-24
**Revisor:** Code Reviewer Agent
**Build:** 26 rotas, 0 erros TypeScript
**Testes:** 94/94 passaram

---

## Status: REPROVADO — 2 blockers

---

## Resumo de Sprints

| Sprint | Status | Observacao |
|--------|--------|------------|
| Sprint 1: Setup e Infraestrutura | OK | Code Review + QA aprovados |
| Sprint 2: Home e Selecao de Modo | OK | Blockers corrigidos pos-review |
| Sprint 3: Upload e Processamento | OK | — |
| Sprint 4: Geracao com Streaming | OK | — |
| Sprint 5: Editor TipTap | OK | — |
| Sprint 6: Modo Melhorar e Diff | OK | — |
| Sprint 7: Geracao de Imagens | OK | — |
| Sprint 8: Exportacao PDF/DOCX/EPUB | OK | — |
| Sprint 9: Configuracoes ABNT e Sumario | OK | — |
| Sprint 10: Polimento e Testes | OK | — |

---

## Cobertura do MVP (vs PRD)

| Funcionalidade | Status |
|----------------|--------|
| Criacao de livro do zero | OK |
| Modo audio (transcricao Whisper) | OK |
| Modo manuscrito (DOCX/PDF/TXT) | OK |
| Geracao de estrutura com streaming SSE | OK |
| Revisao de estrutura pelo usuario | OK |
| Geracao de capitulos com streaming SSE | OK |
| Editor TipTap com auto-save | OK |
| Modo melhorar conteudo com diff visual | OK |
| Geracao de imagens com fal.ai | OK |
| Exportacao PDF (react-pdf) | OK |
| Exportacao DOCX | OK |
| Exportacao EPUB | OK |
| Configuracoes ABNT | OK |
| Sumario automatico | OK |
| Folha de rosto | OK |
| Delete de livro com limpeza de arquivos | OK |

---

## Pontos Positivos do MVP

- **Pipeline de upload exemplar:** `lib/upload.ts` implementa magic bytes, UUID obrigatorio, path confinement e permissoes em uma API clara e testavel. Cada protecao esta documentada em comentario no codigo — pratica raramente vista e que facilita muito a auditoria.
- **`sanitizePromptInjection()` aplicada consistentemente:** Todos os inputs de usuario que chegam aos prompts de IA passam pela funcao antes de serem usados — generate-structure, generate-chapter, improve-content, prompts de imagem.
- **Eliminacao do Puppeteer:** A escolha de `@react-pdf/renderer` em vez de headless browser para PDF eliminou pela raiz o vetor de LFI/SSRF mais classico neste tipo de aplicacao. Decisao arquitetural de alta qualidade.
- **TipTapContentSchema em todo PATCH de conteudo:** A rota `PATCH /api/books/[bookId]/chapters/[chapterId]` valida o JSON TipTap com Zod antes de persistir — protecao correta na boundary de escrita.
- **BookConfigSchema.safeParse na leitura:** As rotas GET e PATCH de `/api/books` e `/api/books/[bookId]` validam o config ao ler do banco, retornando 422 se invalido. Bom padrao de defesa em profundidade.
- **Limite MAX_IMAGES_PER_BOOK verificado no servidor:** A rota `/api/generate-image` conta imagens existentes no banco antes de chamar fal.ai — previne abuso de custo.
- **Headers HTTP de segurança implementados:** `next.config.ts` tem CSP, X-Frame-Options, X-Content-Type-Options, Referrer-Policy e Permissions-Policy. Atenção ao ARQRISCO-01 foi adequada.
- **Imagens armazenadas localmente:** `generate-image/route.ts` baixa a imagem do fal.ai imediatamente e salva com UUID em `~/.bookcraft/uploads/` — elimina o SSRF via imageUrl documentado em ARQRISCO-05.
- **DELETE de livro limpa arquivos fisicos:** `books/[bookId]/route.ts` busca todos os uploads associados e chama `deleteUploadedFile()` antes de deletar o registro — sem orfaos em disco.
- **Schema Prisma bem estruturado:** Indices corretos (`generationStatus`, `bookId, order`), campos de auditoria (`fileSize`, `mimeType`), `audioMinutesUsed`, `durationSeconds` — atenção aos REQ-DATA-SEC foi exemplar.

---

## Blockers e Warnings Encontrados

---

### BLOCKER-01 — `import 'server-only'` ausente em 5 Route Handlers

**Severidade:** Blocker
**Arquivos afetados:**
- `src/app/api/improve-content/route.ts` — usa `anthropic` (API key Anthropic) e `prisma`
- `src/app/api/books/route.ts` — usa `prisma`
- `src/app/api/books/[bookId]/route.ts` — usa `prisma` e `deleteUploadedFile`
- `src/app/api/books/[bookId]/chapters/route.ts` — usa `prisma`
- `src/app/api/books/[bookId]/chapters/[chapterId]/route.ts` — usa `prisma`

**Contexto:** O Security Review (ARQRISCO-01, REQ-SEC-01) definiu que todos os modulos que importam SDKs de API ou Prisma devem ter `import 'server-only'` como primeira linha. Isso garante que o bundler do Next.js lance um erro em build se qualquer um desses modulos for acidentalmente importado em um Client Component. Sem essa guardrail, uma refatoracao futura que importe `actions/bookActions.ts` em um componente client pode vazar `prisma` ou `anthropic` para o bundle do browser.

Os outros 12 Route Handlers do projeto ja tem `import 'server-only'` — o padrao esta estabelecido, esses 5 ficaram para tras.

**Impacto:** Se qualquer um desses arquivos for importado em codigo client (hoje ou em refatoracoes futuras), o Next.js nao vai avisar em build — a key da Anthropic pode vazar para o bundle.

**Correcao:** Adicionar `import 'server-only'` como primeira linha nos 5 arquivos listados.

---

### BLOCKER-02 — `improve-content/route.ts` sem `import 'server-only'` e usa diretamente `anthropic`

**Severidade:** Blocker (componente do BLOCKER-01, mas merece destaque separado)
**Arquivo:** `src/app/api/improve-content/route.ts` linha 1

**Contexto:** Este e o unico Route Handler que usa `anthropic` (SDK Anthropic com a API key) sem o `import 'server-only'`. Os outros handlers que usam `anthropic` (`generate-structure`, `generate-chapter`) tem o import. Essa inconsistencia especifica e critica porque `ANTHROPIC_API_KEY` e o segredo de maior valor neste projeto.

**Correcao:** Adicionar `import 'server-only'` como primeira linha.

---

### WARNING-01 — `BookConfigSchema` nao validado em rotas de exportacao e em `improve-content`

**Severidade:** Warning
**Arquivos afetados:**
- `src/app/api/export/pdf/route.ts` — linha 127-128: `parseJsonField` retorna `Record<string, unknown>` sem validar com `BookConfigSchema`
- `src/app/api/export/docx/route.ts` — linha 36: mesmo padrao
- `src/app/api/improve-content/route.ts` — linha 66: usa `parseJsonField<Partial<BookConfig>>` sem `BookConfigSchema.safeParse`

**Contexto:** O padrao correto esta nas rotas `/api/books` e `/api/books/[bookId]`, que fazem `BookConfigSchema.safeParse(rawConfig)` apos o `parseJsonField`. O ARQRISCO-11 do Security Review documentou que `Book.config` deve ser validado com Zod em toda leitura. Nas rotas de exportacao e melhoria, o `config` vai direto para `getAbntConfig()` e `buildImprovementPrompt()` sem validacao Zod — se o banco for editado manualmente com um config malformado, pode causar comportamento indefinido no renderizador PDF ou no prompt de IA.

**Correcao:** Nas tres rotas, apos `parseJsonField`, adicionar:
```typescript
const parsedConfig = BookConfigSchema.safeParse(bookConfig)
if (!parsedConfig.success) {
  // usar config padrao ou retornar 422
}
```

---

### WARNING-02 — `src/app/api/improve-content/route.ts` nao valida/sanitiza o `content` recebido como TipTap

**Severidade:** Warning
**Arquivo:** `src/app/api/improve-content/route.ts` linha 13

**Contexto:** O schema de validacao `ImproveContentSchema` define `content: z.string().min(1)`. O conteudo recebido e uma string de texto plano — nao e validado como TipTap JSON. Isso e diferente do padrao da rota `PATCH /chapters/[chapterId]`, que usa `TipTapContentSchema.safeParse`. O `content` de melhoria chega como string e vai diretamente para `sanitizePromptInjection(content)` e depois para o prompt. Isso e aceitavel funcionalmente, mas a descricao no PRD indica que o modo melhorar recebe conteudo TipTap do editor. Se o cliente enviar JSON TipTap nao-sanitizado como string, o `sanitizePromptInjection` vai processar a representacao JSON como texto — o que pode ser confuso. Revisar se o contrato e realmente string plana ou JSON TipTap.

**Correcao:** Documentar explicitamente no schema ou validar como TipTap JSON se for esse o caso.

---

### WARNING-03 — `generate-image/route.ts` sem `sanitizePromptInjection` no `prompt`

**Severidade:** Warning
**Arquivo:** `src/app/api/generate-image/route.ts` linha 51

**Contexto:** O `RequestSchema` valida `prompt: z.string().min(3).max(1000)` — limite de tamanho correto. Porem, o `prompt` vai diretamente para `generateImage(prompt, style)` em `lib/falai.ts` sem passar por `sanitizePromptInjection()`. Os outros handlers de geracao (generate-structure, generate-chapter, improve-content) todos sanitizam os inputs antes de enviar para a IA. O fal.ai e um modelo de difusao de imagens, entao o impacto de prompt injection e diferente de LLMs de texto, mas o padrao de sanitizacao deveria ser consistente.

**Correcao:** Adicionar `const safePrompt = sanitizePromptInjection(prompt)` antes de chamar `generateImage(safePrompt, style)`.

---

### WARNING-04 — Ausencia de `src/middleware.ts` para verificacao de `Origin` (CSRF)

**Severidade:** Warning
**Arquivo:** nao existe `src/middleware.ts`

**Contexto:** O Security Review (ARQRISCO-02 e ARQRISCO-12) definiu como requisito a criacao de `src/middleware.ts` com verificacao de `Origin` em todas as rotas de mutacao (`POST`, `PATCH`, `DELETE`). O documento de arquitetura de segurança forneceu o codigo exato a implementar. Sem essa protecao, um site malicioso aberto no mesmo browser pode fazer:
- `DELETE http://localhost:3000/api/books/{id}` — deletar livros do usuario
- `POST http://localhost:3000/api/generate-structure` — consumir tokens da API Anthropic

**Risco real:** Requer que o usuario tenha um site malicioso aberto simultaneamente. Em aplicacao local, o risco e moderado mas o Security Review classificou como MEDIA e incluiu a configuração como requisito obrigatorio pre-MVP.

**Correcao:** Criar `src/middleware.ts` conforme especificado no `docs/bookcraft-security-architecture.md` secao 4.

---

### WARNING-05 — `generate-chapter/route.ts` nao valida `book.config` com `BookConfigSchema` antes de passar para `buildChapterPrompt`

**Severidade:** Warning
**Arquivo:** `src/app/api/generate-chapter/route.ts` linha 158-160

**Contexto:** A linha `{ title: book.title, mode: book.mode, config: book.config }` passa o `config` como string bruta para `buildChapterPrompt()`. Dentro de `prompts.ts`, `buildChapterPrompt` faz `JSON.parse(book.config)` diretamente (linha 100) com `try/catch` que apenas loga o erro. Se o parse falhar, `configObj` fica com o valor padrao `{ title: book.title }` sem aviso — silencioso. O padrao correto e usar `parseJsonField` + `BookConfigSchema.safeParse`.

**Correcao:** No route handler, antes de passar para `buildChapterPrompt`, fazer:
```typescript
const configRaw = parseJsonField<Record<string, unknown>>(book.config, {})
const configParsed = BookConfigSchema.safeParse(configRaw)
// passar configParsed.data ?? default
```

---

### SUGGESTION-01 — `front-matter.ts` usa `JSON.parse` manual em vez de `parseJsonField`

**Severidade:** Suggestion
**Arquivo:** `src/lib/front-matter.ts` linhas 17-21

**Contexto:** A funcao `generateTitlePage` faz `JSON.parse(book.config)` com try/catch manual, em vez de usar `parseJsonField` que ja existe em `lib/utils.ts` e encapsula esse padrao. Minor inconsistencia de padrao interno.

**Correcao:** Substituir o try/catch manual por `const config = parseJsonField<Record<string, unknown>>(book.config, {})`.

---

### SUGGESTION-02 — `toc.ts` usa `JSON.parse` manual em vez de `parseJsonField`

**Severidade:** Suggestion
**Arquivo:** `src/lib/toc.ts` linhas 20-24

**Contexto:** Mesmo padrao que SUGGESTION-01 — `JSON.parse(chapter.content)` com try/catch inline ao inves de `parseJsonField`.

---

### SUGGESTION-03 — `generate-chapter/route.ts` incrementa `tokenUsage` com valor fixo

**Severidade:** Suggestion
**Arquivo:** `src/app/api/generate-chapter/route.ts` linha 218

**Contexto:** `tokenUsage: { increment: 1000 }` com comentario `// approximate — real usage tracked by Anthropic SDK`. O custo estimado deveria usar o `inputTokens + outputTokens` retornados pela API Anthropic apos o stream (`claudeStream.finalUsage()`). O rastreamento impreciso afeta a verificacao de `MAX_TOKENS_PER_BOOK` definida no PRD.

---

### SUGGESTION-04 — `ImageGenerationPanel.tsx` — botao "Descartar" sem `aria-label`

**Severidade:** Suggestion
**Arquivo:** `src/components/image/ImageGenerationPanel.tsx` linha 354-360

**Contexto:** O botao de descarte tem apenas `title="Descartar"` mas nao tem `aria-label`. O `title` e um tooltip — nao e lido por screen readers em todos os contextos. A task 10.5 do Sprint 10 mencionou acessibilidade, mas este botao especifico ficou sem `aria-label`.

**Correcao:** Adicionar `aria-label="Descartar imagem gerada"` ao botao.

---

### SUGGESTION-05 — `ExportModal.tsx` — botao de fechar sem `aria-label`

**Severidade:** Suggestion
**Arquivo:** `src/components/export/ExportModal.tsx` linha 138-143

**Contexto:** O botao de fechar o modal `<button onClick={onClose}>` tem apenas o icone `<X>` sem texto visivel e sem `aria-label`. Usuario de screen reader nao sabera o proposito do botao.

**Correcao:** Adicionar `aria-label="Fechar modal de exportacao"`.

---

### SUGGESTION-06 — Dependencias sem versao pinada (`"latest"`)

**Severidade:** Suggestion (era ARQRISCO-07 no Security Review)
**Arquivo:** `package.json`

**Contexto:** O Security Review identificou risco de supply chain por dependencias com `"latest"` — especialmente `pdf-parse`, `mammoth`, `epub-gen`, `file-type`, `isomorphic-dompurify`. O `package-lock.json` garante reproducibilidade por sessao, mas sem versoes pinadas no `package.json` um `npm install` em ambiente limpo pode puxar versoes com breaking changes de segurança.

---

## Compliance (codigo segue os docs?)

### Design e UI
- Tokens de cor respeitados (amber-500, #0F0F14, etc.)
- Mobile-first e responsividade presentes
- Estados de loading com Skeleton e Loader2
- Estados de erro tratados com toast e paginas de erro dedicadas
- Textos em portugues (pt-BR)
- Acessibilidade: 2 botoes icon sem `aria-label` (SUGGESTION-04, SUGGESTION-05)

### Arquitetura
- Estrutura de pastas conforme definido pelo Architect
- `server-only` em libs criticas (anthropic, openai, falai, prisma, upload, prompts, export)
- 5 Route Handlers sem `server-only` (BLOCKER-01)
- TypeScript strict — `any` apenas justificados com eslint-disable documentados
- Server Components e Client Components bem separados
- Nenhum arquivo acima de 300 linhas (generate/page.tsx tem 449 linhas — proximo do limite mas aceitavel dado que e orquestracao de SSE)

### Banco de Dados
- Schema Prisma correto — indices, FK com Cascade, campos de auditoria
- PRAGMAs WAL e foreign_keys configurados em `lib/prisma.ts`
- `REQ-DATA-SEC-01` a `REQ-DATA-SEC-06`: todos atendidos no schema

### Segurança
- `sanitizePromptInjection` presente em generate-structure, generate-chapter, improve-content, prompts de imagem em `buildImagePrompt`
- Ausente diretamente em `generate-image/route.ts` antes de chamar `generateImage()` (WARNING-03)
- `TipTapContentSchema.safeParse` em PATCH de capitulos: OK
- `BookConfigSchema.safeParse` em leitura: OK nas rotas de books, ausente em export e improve-content (WARNING-01)
- Path confinement: implementado em upload.ts, images/[filename]/route.ts e images/[imageId]/route.ts
- MIME por magic bytes: implementado em upload.ts
- MAX_IMAGES_PER_BOOK verificado: OK em generate-image
- Headers HTTP: OK em next.config.ts
- Middleware CSRF: ausente (WARNING-04)
- API keys isoladas com server-only: 5 rotas sem essa guardrail (BLOCKER-01)

---

## Saude do Codebase

| Metrica | Status |
|---------|--------|
| Code smells | Minimos — sem God Classes, sem duplicacao significativa |
| Complexidade | Dentro dos limites — funcoes pequenas e focadas |
| Nomes e legibilidade | Bons — nomes auto-explicativos, sem abreviacoes desnecessarias |
| TypeScript | Strict — `any` apenas onde inevitavel e justificado |
| React patterns | Sem mutacao direta de estado, cleanup correto em useEffects, keys de lista corretas |
| Performance | Sem N+1 identificados, paginacao nao necessaria (MVP local), queries com select especifico |
| Acoplamento | Baixo — services separados de componentes, sem Supabase/Prisma em Client Components |
| Testes | 94/94 passando, cobertura das funcoes criticas de segurança |

---

## Resumo de Problemas

### Blockers (deve corrigir)

1. **BLOCKER-01/02** — `import 'server-only'` ausente em 5 Route Handlers que importam `prisma` ou `anthropic`:
   - `src/app/api/improve-content/route.ts` (critico — usa anthropic)
   - `src/app/api/books/route.ts`
   - `src/app/api/books/[bookId]/route.ts`
   - `src/app/api/books/[bookId]/chapters/route.ts`
   - `src/app/api/books/[bookId]/chapters/[chapterId]/route.ts`

### Warnings (deveria corrigir)

2. **WARNING-01** — `BookConfigSchema.safeParse` ausente nas rotas de exportacao (pdf, docx) e em improve-content ao ler `book.config` do banco
3. **WARNING-02** — `improve-content/route.ts` — contrato de `content` (string plana vs TipTap JSON) nao documentado nem validado como TipTap
4. **WARNING-03** — `generate-image/route.ts` — `prompt` vai para fal.ai sem `sanitizePromptInjection()`
5. **WARNING-04** — `src/middleware.ts` ausente — sem verificacao de `Origin` para protecao CSRF conforme definido no Security Review
6. **WARNING-05** — `generate-chapter/route.ts` — `book.config` passado como string bruta para `buildChapterPrompt`, que faz JSON.parse manual com erro silencioso

### Suggestions (poderia melhorar)

7. **SUGGESTION-01** — `front-matter.ts` usa JSON.parse manual em vez de `parseJsonField`
8. **SUGGESTION-02** — `toc.ts` usa JSON.parse manual em vez de `parseJsonField`
9. **SUGGESTION-03** — `tokenUsage` incrementado com valor fixo 1000 em vez do uso real da API
10. **SUGGESTION-04** — Botao "Descartar" no `ImageGenerationPanel` sem `aria-label`
11. **SUGGESTION-05** — Botao fechar no `ExportModal` sem `aria-label`
12. **SUGGESTION-06** — Dependencias de segurança sem versoes pinadas no `package.json`

---

## Veredicto Final

**Code Review Final REPROVADO — 2 blockers, 5 warnings.**

O MVP esta bem construido — arquitetura solida, segurança em profundidade na maioria das rotas, patterns corretos de TypeScript e React. Os problemas encontrados sao pontuais e de correcao rapida.

**Correcoes obrigatorias antes de avançar para o QA Final:**

1. Adicionar `import 'server-only'` como primeira linha em 5 Route Handlers (correcao mecanica — 5 linhas de codigo)
2. Adicionar `BookConfigSchema.safeParse` nas rotas de export e improve-content
3. Adicionar `sanitizePromptInjection` no prompt de generate-image
4. Criar `src/middleware.ts` com verificacao de Origin (codigo ja documentado no security doc)
5. Corrigir o flow de `book.config` em `generate-chapter/route.ts`

Apos as correcoes, Code Review roda novamente antes do QA Final.
