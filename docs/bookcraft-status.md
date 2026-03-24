# Status: bookcraft-ai

## Fase atual: Execucao — Sprint 1 COMPLETA
## Ultimo agente: Next.js Stack Agent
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

#### Sprint 1: Setup e Infraestrutura OK

- TASK-1.1: Next.js 16.2.1 + React 19 + TypeScript strict OK (ja existia)
- TASK-1.2: shadcn/ui v4 + sonner + framer-motion + zustand + zod OK
- TASK-1.3: Prisma v7 + SQLite — schema completo + db push OK
- TASK-1.4: mammoth + pdf-parse + file-type OK
- TASK-1.5: @react-pdf/renderer + docx + TipTap (8 extensoes) OK
- TASK-1.6: @anthropic-ai/sdk + openai + @fal-ai/client OK
- TASK-1.7: src/lib/prisma.ts — singleton com WAL pragmas OK
- TASK-1.8: .env.example + .gitignore atualizado OK
- TASK-1.9: src/lib/anthropic.ts + openai.ts + falai.ts (server-only) OK
- TASK-1.10: src/lib/mock.ts — mock mode completo OK
- TASK-1.11: src/lib/validators.ts — schemas Zod (Zod v4 compativel) OK
- TASK-1.12: globals.css — design system dark amber OK
- TASK-1.13: estrutura de pastas completa OK
- TASK-1.14: next.config.ts — security headers + CSP OK
- TASK-1.15: proxy.ts — CSRF protection (Next.js 16, substituiu middleware.ts) OK
- TASK-1.16: src/lib/upload.ts — magic bytes + path confinement OK
- TASK-1.17: src/lib/prompts.ts — templates + sanitizacao prompt injection OK
- TASK-1.18: layout.tsx + page.tsx + error.tsx + loading.tsx OK
- TASK-1.19: src/lib/sanitize.ts — isomorphic-dompurify OK
- TASK-1.20: README.md + commit final OK
- Code Review: pendente (Task #10)
- QA: pendente (Task #12)

---

### Notas tecnicas da Sprint 1

- **Prisma v7:** url removida do schema.prisma — gerenciada pelo prisma.config.ts
- **SQLite + Prisma v7:** campos Json nao suportados com default "{}" — usando String serializado
- **Tailwind v4:** dark nao e utility class — usar classe CSS .dark no html ou color-scheme
- **shadcn/ui v4:** usa @base-ui/react/button — sem asChild prop
- **Next.js 16:** middleware.ts depreciado — usar proxy.ts na raiz
- **Zod v4:** z.record() exige dois args (key, value)
- **buttonVariants:** marcado como client-only — nao usar em Server Components

---

### Blockers

- Nenhum no momento.

---

### Pendencias tecnicas

- Definir estrategia de retry para falhas na API Anthropic durante streaming
- Avaliar biblioteca EPUB (epub-gen esta desatualizada — verificar alternativas)
- Confirmar limite de contexto para livros longos (tokens Anthropic)
- ARQRISCO-10: PRAGMA WAL com .catch() silencioso — considerar log no startup

---

### Proximo passo

Ativar Code Reviewer (Task #10) para revisar a Sprint 1, branch main.
Apos aprovacao do Code Review, ativar QA (Task #12).
