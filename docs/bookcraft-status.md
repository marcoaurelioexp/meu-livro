# Status: bookcraft-ai

## Fase atual: Planejamento ✅ COMPLETO — Pronto para Execução
## Último agente: Backlog Agent (backlog-agent)
## Branch: main

---

### Planejamento

- [x] PRD + User Stories (PO): `docs/bookcraft-prd.md` ✅ — 2026-03-24
- [x] Security Review (PRD): `docs/bookcraft-security-prd.md` ✅ — 2026-03-24
- [x] Design & UI: `docs/bookcraft-design.md` ✅ — 2026-03-24
- [x] System Architect: `docs/bookcraft-architecture.md` + `docs/adr/` + `CLAUDE.md` ✅ — 2026-03-24
- [x] Security Review (arquitetura): `docs/bookcraft-security-architecture.md` ✅ — 2026-03-24
- [x] Data Architect: `docs/bookcraft-data-architecture.md` ✅ — 2026-03-24
- [x] Security Review (schema): `docs/bookcraft-security-data.md` ✅ — 2026-03-24
- [x] Backlog: `docs/bookcraft-backlog.md` ✅ — 2026-03-24 (10 sprints, 87 tasks)

---

### Execução

_Não iniciada. Aguardando conclusão do planejamento._

---

### Blockers

- Nenhum no momento.

---

### Pendências técnicas

- Definir estratégia de retry para falhas na API Anthropic durante streaming
- Avaliar biblioteca EPUB (epub-gen está desatualizada — verificar alternativas)
- Confirmar limite de contexto para livros longos (tokens Anthropic)
- ARQRISCO-10: PRAGMA WAL com `.catch(console.error)` silencioso — tratar no startup com alerta ao usuário
- ARQRISCO-02: Proteção CSRF em Route Handlers — implementar middleware de verificação de Origin
- ARQRISCO-01: Headers HTTP de segurança no `next.config.ts` — implementar antes da Sprint 1

---

### Próximo passo

**Planejamento concluído.** Iniciar execução com a **Sprint 1 — Setup e Infraestrutura**.

Ativar: Stack Agent (nextjs-agent) para Sprint 1, branch `feature/sprint-1-setup`.

Sprint 1 foco: Next.js 14 + Prisma + SQLite + segurança base + mock mode.
