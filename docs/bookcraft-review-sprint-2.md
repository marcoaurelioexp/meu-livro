# Code Review: Sprint 2 — Home e Selecao de Modo

**Data:** 2026-03-24
**Revisor:** Code Reviewer Agent
**Scope:** TASK-2.1 a TASK-2.10 (10 tasks)

---

## Status: REPROVADO (2 blockers, 5 warnings)

---

## Objetivo do Sprint

Navegacao completa entre telas, stores Zustand configurados, formularios de configuracao funcionais.

---

## Criterio de Saida

- [x] Zustand stores funcionais e acessiveis em componentes client
- [x] Route Handlers GET e POST /api/books implementados
- [x] Route Handlers GET, PATCH, DELETE /api/books/[bookId] implementados
- [x] BookCard com badges de modo e status
- [x] Home com lista e empty state
- [x] Paginas /book/new, /book/new/create, /book/improve implementadas
- [x] FormatSelector e AbntSettings implementados
- [x] Pagina /book/new/config com POST /api/books ao submeter
- [x] Layout /book/[bookId] com steps indicator
- [x] `npm run build` passou sem erros

---

## Tasks Validadas

| Task | Status | Observacao |
|------|--------|------------|
| 2.1: Zustand stores | OK | bookStore, uiStore, generationStore implementados |
| 2.2: GET + POST /api/books | RESSALVA | BookConfigSchema de validators.ts nao e usado (ver B1) |
| 2.3: BookCard | OK | Delete com confirmacao, badges, hover states |
| 2.4: Home page | RESSALVA | Prisma diretamente em Server Component (pattern aceitavel mas ver W2) |
| 2.5: ModeSelector | RESSALVA | Navega para /book/new/create e /book/improve — nao usa query param como especificado no backlog (ver W1) |
| 2.6: Pagina criar livro | RESSALVA | audioFile nao e salvo no draftContent ao avancar (ver B2) |
| 2.7: Pagina melhorar livro | RESSALVA | manuscriptFile nao e salvo no draftContent; interventionLevel nao e salvo (ver B2) |
| 2.8: FormatSelector + AbntSettings | OK | Implementacao fiel ao design system |
| 2.9: Config page e POST /api/books | RESSALVA | Config page esta em /book/new/config, nao em /book/[bookId]/config como definido no backlog/arquitetura (ver W3) |
| 2.10: Layout /book/[bookId] | OK | Steps indicator, breadcrumb, responsivo |

---

## Pontos Positivos

- Excelente uso de `'use client'` apenas onde necessario — Server Components usados corretamente na Home e em `/book/new`.
- Pattern `BookCardWrapper` (Client) + `HomePage` (Server) e elegante e correto para o caso de uso de delete reativo com dados de SSR.
- Zod v4 aplicado corretamente: `.issues[0]` em vez de `.errors[0]` em todos os Route Handlers — demonstra atencao as notas tecnicas da sprint.
- `JSON.parse/stringify` aplicado corretamente para campos String do SQLite em todos os endpoints, com try/catch adequado.
- `params` awaited corretamente no Next.js 15+ em todos os Route Handlers dinamicos.
- Duplo clique prevenido no submit do ConfigPage via estado `submitting` + `disabled`.
- Formularios com feedback de erro em pt-BR consistente.

---

## Compliance (codigo segue os docs?)

### Design e UI

- [x] Tokens de cor do design system respeitados (amber-400, backgrounds dark)
- [x] Mobile-first com breakpoints Tailwind (sm:, lg:, xl:)
- [x] Estados de loading/error tratados nas paginas de formulario
- [x] Textos em pt-BR consistentes
- [x] Estado vazio na Home implementado com CTA
- [x] `aria-label` nos botoes de toggle sem texto visivel (ABNT toggle, audio toggle)
- [ ] 🟡 W4: Botao de exclusao do BookCard (icone Trash2) usa `title="Excluir livro"` em vez de `aria-label` — `title` nao e lido confiavelmente por screen readers em todos os contextos. Preferir `aria-label`.
- [ ] 🟡 W5: Botao de fechar arquivo de audio no CreateBookPage (`<X />`) e botao de fechar manuscrito no ImprovePage nao tem `aria-label`. Icon buttons sem texto visivel precisam de `aria-label`.

### Arquitetura

- [x] Estrutura de pastas conforme architecture.md (components/book/, stores/, app/api/books/)
- [x] server-only em prisma.ts — Server Component Home importa diretamente, o que e correto
- [x] TypeScript strict, sem `any` em nenhum arquivo da sprint
- [x] Codigo em ingles (variaveis, funcoes, componentes)
- [ ] 🟡 W3: `src/app/book/new/config/page.tsx` deveria ser `src/app/book/[bookId]/config/page.tsx` conforme architecture.md e backlog (TASK-2.9). A config page foi criada como rota pre-livro, enquanto o fluxo correto e: criar livro na config → navegar para /book/[bookId]/generate. Isso e uma divergencia arquitetural — o livro e criado dentro da config page, que nao pertence a nenhum [bookId] ainda. Funciona, mas diverge do plano e precisara de refatoracao quando a config page precisar carregar dados existentes de um livro (ex: editar configuracao de livro ja criado).
- [ ] 🟢 S1: `bookStore.ts` define `isLoading` como booleano, mas a TASK-2.1 no backlog especificava `fetchBooks()` como action do store. A implementacao escolheu acao de fetch via fetch() direto nas paginas + estado local — e uma decisao valida (store mais simples), mas nao documentada nas notas tecnicas da sprint.

### Banco de Dados

- [x] Cascata `onDelete: Cascade` em Chapter, AudioUpload, ManuscriptUpload, BookImage — DELETE de livro remove registros filhos automaticamente
- [x] Indices definidos conforme data-architecture.md
- [x] Campos config e structure como String com JSON.stringify/parse (Prisma v7 + SQLite)
- [x] PRAGMA WAL ausente no prisma.ts da Sprint 2 — verificado: foi removido junto com a refatoracao para PrismaBetterSqlite3. Isso e um problema de regressao de Sprint 1 (ver secao de Regressao).

### Seguranca

- [ ] 🔴 B1: **BookConfigSchema nao e usado nos Route Handlers** — O backlog (TASK-2.2) e o documento de data-architecture (DATARISCO-01/security-data) exigem que `Book.config` seja validado com `BookConfigSchema.safeParse()` em toda leitura do banco. Os Route Handlers `/api/books/route.ts` e `/api/books/[bookId]/route.ts` fazem `JSON.parse(book.config)` diretamente sem passar pelo `BookConfigSchema` de `src/lib/validators.ts`. Isso viola REQ-DATA-SEC-01. Alem disso, o `CreateBookSchema` local no route.ts aceita `config: z.record(z.string(), z.unknown()).optional()` — um schema permissivo que nao valida os campos de config do livro. O schema correto a usar e `BookConfigSchema` de validators.ts.
  - Arquivo: `src/app/api/books/route.ts` (linhas 5-8, 26-29)
  - Arquivo: `src/app/api/books/[bookId]/route.ts` (linhas 5-7, 31-37, 87-97)
  - Correcao: substituir `z.record(z.string(), z.unknown())` por `BookConfigSchema.partial()` para POST/PATCH; apos `JSON.parse(book.config)`, passar por `BookConfigSchema.safeParse()` e retornar 422 em falha.

- [ ] 🔴 B2: **Estado do arquivo (audio/manuscrito) nao e persistido antes de avancar** — Em `src/app/book/new/create/page.tsx`, a funcao `onSubmit` chama `setDraftContent({ text: data.text })` mas nao inclui o `audioUploadId` — o arquivo de audio selecionado pelo usuario e completamente descartado ao avancar para config. Da mesma forma, em `src/app/book/improve/page.tsx`, o `handleSubmit` chama `setDraftMode('improve')` mas nao persiste `manuscriptFile` nem `interventionLevel` no draftContent. Isso significa que o fluxo completo de "Criar com audio" e "Melhorar manuscrito" esta quebrado — o arquivo nunca chega ao pipeline de processamento da Sprint 3. E um blocker funcional que impede o fluxo principal do MVP.
  - Arquivo: `src/app/book/new/create/page.tsx` (linha 66-68)
  - Arquivo: `src/app/book/improve/page.tsx` (linha 69-74)
  - Observacao: a interface `draftContent` em bookStore.ts tem campo `audioUploadId` (string), mas o que precisa ser armazenado neste momento e o `File` em si (antes do upload) ou uma indicacao de que ha audio pendente. O store precisara de ajuste para suportar `audioFile?: File | null` ou o upload deve acontecer antes de avancar para config.

---

## Qualidade de Codigo

### Code Smells

- [x] Sem duplicacao significativa entre os Route Handlers (estrutura similar e aceitavel para casos de uso distintos)
- [ ] 🟡 W2: **Duplicacao de logica de parse JSON entre os dois Route Handlers** — O padrao de parse de `config` e `structure` (try/catch com IIFE) aparece identico em `GET /api/books`, `GET /api/books/[bookId]` e `PATCH /api/books/[bookId]` — 3 ocorrencias. Uma funcao utilitaria `parseBookJson(value: string | null)` evitaria a repeticao e seria o lugar certo para adicionar o `BookConfigSchema.safeParse()` de B1.
- [x] Sem God Components — componentes com responsabilidade unica
- [x] ConfigPage tem ~315 linhas mas a maior parte sao constantes de dados (arrays de opcoes) — logica de componente esta dentro do limite

### Nomes e Legibilidade

- [x] Nomes auto-explicativos em todos os arquivos
- [x] Consistencia: `handleDelete`, `handleSubmit`, `handleFileChange` — padrao uniforme
- [x] Constantes nomeadas em UPPER_CASE onde adequado (AUDIO_MAX_MB, MANUSCRIPT_MAX_MB, PRESET_FORMATS)
- [x] Variaveis internas nomeadas conforme contexto (ex: `parsed`, `existing`, `updated`)

### Complexidade

- [x] Funcoes dentro do limite de ~20 linhas de logica
- [x] Maximo 2 niveis de indentacao na maioria dos componentes
- [x] `getActiveStepIndex` em layout.tsx e simples e direta
- [x] Arquivos dentro do limite de 200 linhas (exceto ConfigPage com ~315 — mas maioria sao dados)

### Performance

- [x] GET /api/books seleciona apenas colunas necessarias para os chapters (`select: { id, title, order }`)
- [x] Home page usa `select` preciso em vez de `findMany()` sem projecao
- [x] BookCardWrapper recebe dados ja computados — sem fetching redundante no cliente
- [x] Sem queries N+1 identificadas

### React Patterns

- [x] Nenhum `useEffect` com subscription sem cleanup (nao ha subscriptions ainda nesta sprint)
- [x] Nenhuma mutacao direta de estado
- [x] Keys corretamente definidas: `book.id` no BookCardWrapper, `format.id` no FormatSelector, `level.id` no ImprovePage
- [x] `useState` com inicializacao correta nos componentes
- [x] Zustand sem `isLoading` do TanStack Query — nao aplicavel (nao usa TanStack Query)
- [ ] 🟡 W4 (duplicado de a11y): Botao Trash2 sem aria-label (listado acima)

### Acoplamento

- [x] Componentes nao importam Prisma diretamente — acesso via fetch() para API
- [x] Home page e o unico Server Component com acesso direto ao Prisma (correto por design)
- [x] Stores Zustand sao puros (sem dependencias de framework alem de Zustand)
- [x] FormatSelector e AbntSettings sao componentes controlados puros (value + onChange) — bem desacoplados

---

## Acessibilidade

- [x] Botoes de toggle com `aria-label` (ABNT toggle, audio toggle)
- [x] `<button>` nativo usado em todos os elementos clicaveis (nenhum `<div onClick>`)
- [x] `<label>` com input associado via HTML semantico nos formularios de upload (label wrapping input)
- [x] Inputs de texto e select com labels visiveis
- [ ] 🟡 W5: Botao X (fechar arquivo de audio) em CreateBookPage — `<button>` sem `aria-label`. Mesma situacao no botao X do manuscrito em ImprovePage.
- [ ] 🟡 W4: Botao Trash2 em BookCard — `title` em vez de `aria-label`.
- [ ] 🟢 S2: Dropdown customizado de nivel de intervencao em ImprovePage nao tem `role="listbox"` / `role="option"` nem gerenciamento de foco por teclado (Escape para fechar, setas para navegar). E um padrao de a11y que deveria ser considerado — uso de `<select>` nativo ou Radix Select seria preferivel.

---

## Seguranca

- [x] Sem API keys expostas no cliente
- [x] `prisma.ts` com `import 'server-only'`
- [x] Route Handlers com try/catch e logs estruturados (`[GET /api/books]`)
- [x] Inputs do POST e PATCH validados com Zod antes de qualquer operacao no banco
- [x] DELETE verifica existencia do livro antes de deletar (evita leakage de informacao por timing)
- [x] Cascata configurada no schema — DELETE de livro limpa todos os dados relacionados
- [ ] 🔴 B1: BookConfigSchema nao usado na leitura de config (detalhado acima)
- [ ] 🟡 W6: `prisma.ts` da Sprint 2 nao executa os PRAGMAs WAL/foreign_keys que estavam na Sprint 1. A refatoracao para `PrismaBetterSqlite3` removeu os PRAGMAs sem substituicao equivalente. `PRAGMA foreign_keys=ON` e especialmente importante para garantir que o `onDelete: Cascade` do schema funcione corretamente no SQLite (por padrao o SQLite nao aplica foreign keys).

---

## Regressao

A sprint atual refatorou `src/lib/prisma.ts` para usar `PrismaBetterSqlite3` (necessario para Prisma v7 com SQLite). Esta mudanca afeta Sprint 1.

- [ ] 🟡 W6 (tambem listado em Seguranca): Os PRAGMAs `journal_mode=WAL`, `synchronous=NORMAL` e `foreign_keys=ON` que estavam em Sprint 1 foram removidos na refatoracao. O arquivo atual de `prisma.ts` nao os executa. Isso significa:
  - WAL mode pode nao estar ativo (performance + concorrencia do SQLite)
  - Foreign keys podem nao estar sendo aplicadas (seguranca de integridade referencial)
  - O criterio de aceite de Sprint 1 (TASK-1.7) "WAL mode ativado no startup" deixou de ser atendido

---

## Resumo de Problemas

### 🔴 Blockers (deve corrigir)

1. **B1 — BookConfigSchema nao usado nos Route Handlers** — `JSON.parse(book.config)` direto sem `BookConfigSchema.safeParse()` viola DATARISCO-01. Arquivos: `src/app/api/books/route.ts` e `src/app/api/books/[bookId]/route.ts`. Schema permissivo no POST/PATCH (`z.record`) deve ser substituido por `BookConfigSchema.partial()`.

2. **B2 — audioFile e manuscriptFile nao persistidos ao avancar** — Fluxo "criar com audio" e "melhorar manuscrito" esta quebrado: o arquivo selecionado e descartado ao navegar para config. `setDraftContent` nao inclui informacao do arquivo de audio; `handleSubmit` do ImprovePage nao salva `manuscriptFile` nem `interventionLevel`. Arquivos: `src/app/book/new/create/page.tsx` (linha 66-68) e `src/app/book/improve/page.tsx` (linha 69-74).

### 🟡 Warnings (deveria corrigir)

1. **W2 — Duplicacao de parse JSON** — Logica identica de `JSON.parse` com IIFE repetida 3 vezes nos Route Handlers. Extrair funcao utilitaria `parseBookJson()` em `src/lib/prisma.ts` ou arquivo de util.

2. **W3 — Config page em rota errada** — `src/app/book/new/config/page.tsx` em vez de `src/app/book/[bookId]/config/page.tsx`. Diverge de architecture.md e TASK-2.9. Cria debito arquitetural para quando a pagina precisar carregar config existente de um livro.

3. **W4 — Botao Trash2 sem aria-label** — `BookCard.tsx` linha ~162: `title="Excluir livro"` deve ser `aria-label="Excluir livro"` para compatibilidade com screen readers.

4. **W5 — Botoes de fechar arquivo sem aria-label** — Botao X em `CreateBookPage` (remove audio) e em `ImprovePage` (remove manuscrito) sao icon buttons sem `aria-label`.

5. **W6 — PRAGMAs WAL e foreign_keys removidos** — `src/lib/prisma.ts` da Sprint 2 nao executa os PRAGMAs da Sprint 1. `PRAGMA foreign_keys=ON` e critico para garantir `onDelete: Cascade` no SQLite.

### 🟢 Suggestions (poderia melhorar)

1. **S1 — bookStore sem fetchBooks()** — Backlog definia `fetchBooks()` como action do store. Implementacao usa fetch direto nas paginas. Valido, mas nao documentado nas notas tecnicas.

2. **S2 — Dropdown de nivel de intervencao sem a11y de teclado** — Componente customizado em ImprovePage. Considerar Radix Select para navegacao por teclado e roles ARIA corretos.

---

## Criterios de Aceite das Stories (Sprint 2)

- [x] GET /api/books retorna [] em banco vazio
- [x] POST /api/books cria livro e retorna 201
- [x] Delete de livro no BookCard funciona com confirmacao
- [x] Home exibe estado vazio com CTA
- [x] Home exibe lista de livros quando ha dados
- [ ] "Criar Livro" deveria navegar para `/book/new?mode=create` (backlog TASK-2.5) — navega para `/book/new/create` (sem query param). Comportamento final e equivalente, diferenca apenas na URL.
- [x] FormatSelector com 5 opcoes de formato
- [x] AbntSettings com defaults corretos (3cm/2cm, Times 12, 1.5)
- [x] Layout /book/[bookId] com steps indicator
- [ ] Config salva no banco via BookConfigSchema — **nao atendido** (B1)

---

## Veredicto

**Code Review Sprint 2 REPROVADO. 2 blockers e 5 warnings encontrados.**

O stack agent deve corrigir os 2 blockers (B1 e B2) e os 5 warnings (W2 a W6) antes de avancar para o QA da Sprint 2.

**Blockers prioritarios:**
- B1 afeta a seguranca e integridade dos dados (DATARISCO-01)
- B2 quebra os dois fluxos principais do MVP (criar com audio, melhorar manuscrito)

**Apos as correcoes**, o Code Review deve rodar novamente para confirmar que os problemas foram resolvidos.
