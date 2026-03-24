# ADR-001 — SQLite ao invés de Supabase

**Status:** Aceito
**Data:** 2026-03-24
**Contexto:** BookCraft AI — decisão de banco de dados

---

## Contexto

A stack padrão dos projetos do desenvolvedor usa **Supabase (PostgreSQL + Auth + Storage)**. O BookCraft AI foi definido no PRD como uma **aplicação local single-user**, sem autenticação, sem compartilhamento de dados entre usuários, sem acesso remoto.

---

## Decisão

Usar **SQLite + Prisma ORM** em vez de Supabase.

---

## Razões

### 1. Natureza local do produto

O BookCraft AI é explicitamente um app desktop local (PRD seção 9: "Fora do escopo: Autenticação de usuários, Compartilhamento de livros entre usuários"). Não há necessidade de banco remoto, autenticação ou Row Level Security.

### 2. Zero dependências externas de infraestrutura

SQLite não requer servidor, container, conta em serviço externo, ou conexão de internet. O usuário instala e usa — sem configuração de ambiente além das API keys das IAs.

### 3. Custo zero

Supabase tem plano gratuito limitado (500MB, 2 projetos, pausa após inatividade). SQLite é gratuito e ilimitado para uso local.

### 4. Adequação ao perfil de uso

Single-user, sem concorrência de múltiplas conexões simultâneas. O PRD menciona explicitamente: "SQLite não adequado para concorrência — adequado para MVP single-user local, migrar para Postgres em versão multi-user." Esse caminho é correto.

### 5. Prisma como camada de abstração

Usando Prisma ORM, a migração futura para PostgreSQL/Supabase (quando houver versão multi-user) é uma mudança de 1 linha no `schema.prisma` (`provider = "sqlite"` → `"postgresql"`), mais ajuste da `DATABASE_URL`. Os models, migrations e queries permanecem iguais.

---

## Consequências

**Positivas:**
- Setup instantâneo sem infraestrutura
- Dados 100% locais (privacidade por padrão)
- Sem custo operacional
- Backup simples (copiar um arquivo `.db`)

**Negativas:**
- Não adequado para versão multi-user (mitigado pelo design evolutivo com Prisma)
- Sem Row Level Security (desnecessário para single-user)
- Sem replicação ou alta disponibilidade (aceitável para uso local)
- WAL mode necessário para resiliência a crash (implementado — ver REQ-SEC-07)

---

## Alternativas Consideradas

| Opção | Motivo de rejeição |
|-------|-------------------|
| Supabase | Overhead desnecessário para app local, requer conta e internet |
| PostgreSQL local (Docker) | Requer Docker instalado, mais pesado que necessário |
| PlanetScale/Neon | Banco remoto — viola o princípio de dados locais |
| lowdb (JSON file) | Sem transações, sem relações, sem migrations |

---

## Notas

Quando o produto evoluir para versão multi-user/SaaS, revisar este ADR e migrar para Supabase seguindo o padrão da stack padrão do desenvolvedor.
