# Status: bookcraft-ai
## Fase atual: Security Audit — APROVADO COM RESSALVAS
## Ultimo agente: Security Agent (Security Audit pre-deploy)
## Branch: main

---

### Planejamento

- [x] PRD + User Stories (PO): `docs/bookcraft-prd.md` OK — 2026-03-24
- [x] Security Review (PRD): `docs/bookcraft-security-prd.md` OK — 2026-03-24
- [x] Design & UI: `docs/bookcraft-design.md` OK — 2026-03-24
- [x] System Architect: `docs/bookcraft-architecture.md` + `docs/adr/` + `CLAUDE.md` OK — 2026-03-24
- [x] Security Review (arquitetura): `docs/bookcraft-security-architecture.md` OK — 2026-03-24
- [x] Data Architect: `docs/bookcraft-data-architecture.md` OK — 2026-03-24
- [x] Security Review (schema): `docs/bookcraft-security-data.md` OK — 2026-03-24
- [x] Backlog: `docs/bookcraft-backlog.md` OK — 2026-03-24 (10 sprints, 87 tasks)

---

### Execucao

#### Sprint 1: Setup e Infraestrutura — CONCLUIDA
#### Sprint 2: Home e Selecao de Modo — CONCLUIDA
#### Sprint 3: Upload e Processamento — CONCLUIDA
#### Sprint 4: Geracao com Streaming — CONCLUIDA
#### Sprint 5: Editor TipTap — CONCLUIDA
#### Sprint 6: Modo Melhorar e Diff Visual — CONCLUIDA
#### Sprint 7: Geracao de Imagens — CONCLUIDA
#### Sprint 8: Exportacao PDF/DOCX/EPUB — CONCLUIDA
#### Sprint 9: Configuracoes ABNT e Sumario — CONCLUIDA
#### Sprint 10: Polimento e Testes — CONCLUIDA

#### Code Review Final — APROVADO (com correcoes)
- Report: `docs/bookcraft-review-final.md` — 2026-03-24

#### QA Final — APROVADO com ressalvas
- Report: `docs/bookcraft-qa-final.md` — 2026-03-24
- Build: PASSOU — 26 rotas, 0 erros TypeScript
- Testes: 94/94 passaram

#### Security Audit — APROVADO COM RESSALVAS (requer correcoes High antes de deploy em rede)
- Report: `docs/bookcraft-security-audit.md` — 2026-03-24
- Problemas encontrados: 3 High, 5 Medium, 4 Low
- Para deploy local (uso pessoal): APROVADO
- Para deploy em rede compartilhada: corrigir High-01 e High-02 primeiro

### Blockers para deploy em rede compartilhada

- **High-01:** CSRF ausente em 3 endpoints (`POST /api/books`, `POST /api/books/[bookId]/chapters`, `POST /api/optimize-prompt`) — implementar `src/middleware.ts` centralizado
- **High-02:** CSRF ausente no proxy fal.ai (`src/app/api/fal/proxy/route.ts`) — adicionar verificacao de Origin
- **High-03:** 6 vulnerabilidades High no npm audit (em dependencias transitivas do Prisma — nao afetam runtime de producao, mas corrigir com `npm audit fix`)

### Pendencias tecnicas pos-MVP (Medium/Low do Audit)

- Medium-01: Delimitadores `<user_content>` nos prompts (prompts.ts)
- Medium-02: Timeout para processamento de DOCX com mammoth (process-manuscript/route.ts)
- Medium-03: Verificacao de MAX_TOKENS_PER_BOOK antes de iniciar geracao (generate-chapter/route.ts)
- Medium-04: AbortController e timeout server-side em generate-chapter (generate-chapter/route.ts)
- Medium-05: `productionBrowserSourceMaps: false` no next.config.ts
- Low-01: Remover 'unsafe-eval' da CSP para build de producao
- Low-02: Pinnar versoes exatas de dependencias criticas no package.json
- Low-04: Logging estruturado de acoes criticas (custo, upload, geracao)
- ESLint: regra `no-restricted-imports` com 30 falsos positivos
- 2 imagens sem atributo `alt` (a11y)
- `<img>` em vez de `<Image />` do Next.js em ImageGallery
- tokenUsage com valor fixo em vez do uso real da API

### Resultado dos testes

- **Build:** PASSOU — 26 rotas, 0 erros TypeScript
- **Testes:** 94/94 passaram (2 test files)
- **TypeScript:** 0 erros
- **Prisma:** schema valido

### Proximo passo

Para **deploy local (uso pessoal):** aplicacao pronta.
Para **deploy em rede compartilhada:** ativar Stack Agent para corrigir High-01 e High-02 (CSRF em 3 endpoints + proxy fal.ai) antes de prosseguir.
