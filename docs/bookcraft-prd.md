# PRD — BookCraft AI

**Versão:** 1.0
**Data:** 2026-03-24
**Status:** Rascunho inicial
**Autor:** Product Owner Agent

---

## 1. Visão Geral do Produto

### 1.1 Propósito

BookCraft AI é uma plataforma web para criação e aprimoramento de livros com inteligência artificial. O usuário fornece conteúdo em diferentes formatos (áudio, texto, documento) e a plataforma gera, estrutura e refina o livro completo, com formatação profissional pronta para publicação.

### 1.2 Problema que Resolve

Escritores, profissionais e criadores de conteúdo enfrentam barreiras técnicas e criativas para transformar suas ideias em livros publicáveis:
- Dificuldade de estruturar e desenvolver ideias em capítulos coesos
- Tempo excessivo em formatação e padronização (ABNT, estilos editoriais)
- Falta de ferramentas integradas para edição, geração de imagens e exportação
- Manuscritos existentes que precisam de refinamento mas não de reescrita completa

### 1.3 Solução

Plataforma que combina transcrição de áudio (Whisper), geração de texto por IA (Claude Sonnet), edição colaborativa (TipTap), geração de imagens (fal.ai) e exportação multiplo formato (PDF/DOCX/EPUB) em um único fluxo guiado.

### 1.4 Público-Alvo

| Perfil | Necessidade principal |
|--------|----------------------|
| Escritores iniciantes | Estruturar ideias em livro completo |
| Profissionais / Especialistas | Transformar conhecimento oral/escrito em livro |
| Acadêmicos | Formatar conforme ABNT com precisão |
| Autores com manuscrito | Refinar e melhorar obra existente |

### 1.5 Objetivos de Produto (MVP)

1. Permitir criação de livro a partir de áudio, texto ou combinação
2. Permitir melhoria de manuscrito existente (DOCX/PDF/TXT) com diferentes níveis de intervenção
3. Gerar livro estruturado em etapas com streaming em tempo real
4. Disponibilizar editor rico (TipTap) para revisão e personalização
5. Exportar em PDF, DOCX e EPUB com formatação profissional
6. Suporte a formatação ABNT (NBR 6029)

---

## 2. Stack Tecnológica

| Camada | Tecnologia |
|--------|-----------|
| Frontend | Next.js 14 (App Router) + TypeScript + Tailwind CSS |
| Estado global | Zustand |
| Banco de dados | SQLite + Prisma ORM |
| Validação | Zod |
| Testes | Vitest |
| Editor | TipTap |
| IA — Texto | Anthropic Claude (claude-sonnet-4-20250514) com streaming |
| IA — Áudio | OpenAI Whisper |
| IA — Imagens | fal.ai (fal-ai/flux/schnell) |
| Exportação PDF | Puppeteer / @react-pdf/renderer |
| Exportação DOCX | docx (npm) |
| Exportação EPUB | epub-gen ou equivalente |

---

## 3. Módulos e Funcionalidades

### Módulo 1 — Entrada de Conteúdo

#### 1A. Modo "Criar Livro" (do zero)

Permite ao usuário fornecer matéria-prima para criação de um livro novo.

**Sub-modos de entrada:**
- **Áudio:** Upload de arquivos MP3, WAV ou M4A. O arquivo é enviado para transcrição via OpenAI Whisper. Limite de tamanho recomendado: 25MB (limite da API Whisper).
- **Texto:** Campo de texto livre para digitar ou colar ideia, roteiro, esboço, anotações ou contexto.
- **Combinado:** Usuário pode fornecer áudio + texto simultaneamente. Ambos são processados e mesclados como contexto unificado.

**Fluxo:**
1. Usuário seleciona "Criar Livro"
2. Escolhe sub-modo (áudio / texto / combinado)
3. Faz upload ou digita o conteúdo
4. Conteúdo é transcrito (se áudio) e normalizado
5. Usuário avança para Painel de Configurações

#### 1B. Modo "Melhorar Livro" (manuscrito existente)

Permite ao usuário fazer upload de um manuscrito existente para refinamento por IA.

**Formatos aceitos:** DOCX, PDF, TXT

**Níveis de intervenção:**
| Nível | Descrição |
|-------|-----------|
| Revisão leve | Correção ortográfica e gramatical, sem alterar voz ou estrutura |
| Refinamento de estilo | Melhora fluidez, coesão e estilo mantendo a estrutura |
| Reestruturação | Reorganiza capítulos e seções para melhor fluxo narrativo |
| Expansão | Adiciona conteúdo, desenvolve seções rasas, expande argumentos |

**Diff visual:**
- Apresenta comparação lado a lado: Original x Melhorado
- Por trecho (parágrafo ou seção), usuário pode:
  - Aceitar alteração
  - Rejeitar e manter original
  - Editar manualmente antes de confirmar

---

### Módulo 2 — Painel de Configurações do Livro

Configurações editoriais que guiam a geração pela IA.

| Campo | Opções / Formato |
|-------|-----------------|
| Estilo de escrita | Literário, Técnico, Didático, Jornalístico, Autobiográfico, Ensaístico |
| Tom | Formal, Informal, Inspiracional, Humorístico, Reflexivo, Direto |
| Tipo de linguagem | Simples, Intermediário, Avançado, Especializado |
| Público-alvo | Campo de texto livre (ex: "gestores de pequenas empresas") |
| Faixa etária | Infantil (0-12), Juvenil (13-17), Adulto (18+), Terceira Idade |
| Extensão estimada | Curto (até 80 páginas), Médio (80-200 páginas), Longo (200+ páginas) |
| Formato do livro | A5 (14,8×21cm), 14×21cm, A4 (21×29,7cm), Pocket (10,5×14,8cm), Personalizado |

---

### Módulo 3 — Configurações ABNT (NBR 6029)

Formatação acadêmica/editorial conforme normas brasileiras.

**Parâmetros configuráveis:**

| Elemento | Padrão ABNT | Personalizável |
|----------|------------|---------------|
| Margem superior | 3cm | Sim |
| Margem inferior | 2cm | Sim |
| Margem esquerda | 3cm | Sim |
| Margem direita | 2cm | Sim |
| Fonte do corpo | Times New Roman ou Arial | Sim |
| Tamanho da fonte | 12pt | Sim |
| Espaçamento entrelinhas | 1,5 | Sim |
| Numeração de páginas | Algarismos arábicos, canto superior direito | Sim |

**Elementos gerados automaticamente:**
- Sumário (baseado nos H1/H2/H3 do documento)
- Folha de rosto (título, autor, cidade, ano, editora)
- Ficha catalográfica (CIP — metadados básicos)

---

### Módulo 4 — Geração em Etapas com Streaming

Processo de geração do livro dividido em etapas sequenciais com feedback em tempo real via streaming da API Anthropic.

**Etapas:**

```
Etapa 1: Análise
  → IA analisa o conteúdo fornecido e extrai temas, estrutura e intenção
  → Exibe resumo da análise ao usuário

Etapa 2: Índice (editável)
  → IA propõe estrutura de capítulos e seções
  → Usuário pode reorganizar, renomear, adicionar ou remover capítulos
  → Confirmar índice para prosseguir

Etapa 3: Geração Capítulo a Capítulo
  → Cada capítulo gerado com streaming (texto aparece progressivamente)
  → Progresso visível na sidebar (capítulo 1/N, 2/N, ...)
  → Usuário pode pausar e revisar antes de continuar

Etapa 4: Revisão Global
  → IA revisa coesão, consistência e estilo em todo o documento
  → Sugestões de ajuste exibidas ao usuário
  → Usuário confirma ou descarta cada sugestão
```

**Requisitos técnicos:**
- Streaming via Server-Sent Events (SSE) ou fetch streaming
- Estado da geração persistido no SQLite (retomável em caso de falha)
- Indicador de progresso em tempo real

---

### Módulo 5 — Editor TipTap

Editor de texto rico integrado para revisão e personalização do livro gerado.

**Funcionalidades de formatação:**

| Recurso | Descrição |
|---------|-----------|
| Títulos | H1 (capítulo), H2 (seção), H3 (subseção) |
| Texto | Negrito, itálico, sublinhado, tachado |
| Listas | Ordenadas e não-ordenadas |
| Citações | Bloco de citação (blockquote) |
| Notas de rodapé | Inserção e numeração automática |
| Parágrafo | Alinhamento e indentação |

**Sidebar com índice navegável:**
- Lista automática de H1 e H2 do documento
- Clique navega para o capítulo/seção correspondente
- Atualiza dinamicamente conforme o usuário edita

---

### Módulo 6 — Geração de Imagens via fal.ai

Geração de imagens para ilustração do livro usando o modelo `fal-ai/flux/schnell`.

**Estilos visuais disponíveis (8):**
1. Realista fotográfico
2. Ilustração editorial
3. Aquarela artística
4. Arte conceitual digital
5. Minimalista / Linha
6. Vintage / Retrô
7. Sci-Fi / Futurista
8. Fantasia / Épico

**Posicionamentos disponíveis (4):**
1. Capa do livro (proporção vertical, alta resolução)
2. Ilustração de capítulo (largura total da página)
3. Ilustração inline (flutuante com texto)
4. Vinheta decorativa (elemento gráfico menor)

**Fluxo de geração:**
1. Usuário seleciona trecho do livro ou capítulo
2. Anthropic Claude otimiza o prompt para geração de imagem (context-aware)
3. Prompt enviado ao fal.ai
4. Imagem gerada e adicionada à galeria do livro
5. Usuário pode inserir no editor ou regenerar

**Galeria por livro:**
- Todas as imagens geradas ficam disponíveis na galeria do livro
- Possível reordenar, deletar ou baixar imagens individualmente

---

### Módulo 7 — Exportação

Exportação do livro em múltiplos formatos com formatação aplicada.

| Formato | Biblioteca | Recursos |
|---------|-----------|----------|
| PDF | Puppeteer + @react-pdf/renderer | Margens ABNT, fontes, numeração, sumário |
| DOCX | docx (npm) | Estilos de parágrafo, títulos, imagens inline |
| EPUB | epub-gen | Metadados, capítulos, capa, índice navegável |

**Pré-exportação:**
- Preview do documento antes de exportar
- Seleção de elementos a incluir (capa, sumário, ficha catalográfica)
- Configuração de metadados (título, autor, ISBN opcional)

---

## 4. User Stories

### Épico 1: Entrada de Conteúdo

**US-01 — Upload de áudio para transcrição**
> Como escritor, quero fazer upload de um áudio gravado com minhas ideias para que ele seja transcrito automaticamente e usado como base do meu livro.

**Critérios de aceite:**
- [ ] Aceita arquivos MP3, WAV e M4A
- [ ] Exibe progresso do upload e da transcrição
- [ ] Transcrição retornada e exibida em campo editável antes de prosseguir
- [ ] Erro de formato ou tamanho exibido com mensagem clara
- [ ] Transcrição salva no banco associada ao projeto do livro

---

**US-02 — Digitar ou colar texto de contexto**
> Como escritor, quero digitar ou colar meu esboço e anotações em um campo de texto para que a IA use esse conteúdo como base da criação do livro.

**Critérios de aceite:**
- [ ] Campo de texto com suporte a pelo menos 50.000 caracteres
- [ ] Contador de caracteres visível
- [ ] Texto salvo automaticamente (auto-save a cada 30s)
- [ ] Suporte a paste de texto formatado (strip de HTML mantendo quebras de parágrafo)

---

**US-03 — Combinação de áudio e texto**
> Como escritor, quero combinar um áudio transcrito com texto adicional para que a IA tenha um contexto mais completo para gerar meu livro.

**Critérios de aceite:**
- [ ] Interface permite adicionar áudio E texto simultaneamente
- [ ] Transcrição e texto são mesclados em contexto unificado
- [ ] Usuário pode visualizar o contexto combinado antes de prosseguir
- [ ] Ordem de prioridade configurável (áudio primeiro / texto primeiro)

---

**US-04 — Upload de manuscrito para melhoria**
> Como autor com manuscrito existente, quero fazer upload do meu texto em DOCX, PDF ou TXT para que a IA o aprimore sem perder minha voz e estrutura.

**Critérios de aceite:**
- [ ] Aceita DOCX, PDF e TXT
- [ ] Extrai texto preservando estrutura de títulos e parágrafos
- [ ] Exibe preview do conteúdo extraído antes de prosseguir
- [ ] Falha de extração exibida com orientação ao usuário

---

**US-05 — Selecionar nível de intervenção no manuscrito**
> Como autor, quero escolher o nível de intervenção da IA no meu manuscrito (leve, estilo, reestruturação ou expansão) para que o resultado respeite minha intenção com o texto.

**Critérios de aceite:**
- [ ] 4 opções de nível claramente descritas com exemplos
- [ ] Opção selecionada impacta o prompt enviado à IA
- [ ] Usuário pode alterar o nível antes de confirmar a geração

---

**US-06 — Diff visual com aceitar/rejeitar**
> Como autor, quero ver as diferenças entre meu original e a versão melhorada trecho a trecho para que eu possa aceitar ou rejeitar cada alteração individualmente.

**Critérios de aceite:**
- [ ] Exibe original à esquerda e melhorado à direita (ou inline diff)
- [ ] Botão "Aceitar" e "Rejeitar" por trecho (parágrafo ou bloco)
- [ ] "Aceitar tudo" e "Rejeitar tudo" disponíveis como ações globais
- [ ] Estado de aceite/rejeição persiste na sessão
- [ ] Documento final usa apenas os trechos aceitos

---

### Épico 2: Configurações

**US-07 — Configurar estilo e tom do livro**
> Como escritor, quero definir o estilo de escrita, tom, linguagem e público-alvo antes da geração para que o livro resultante corresponda ao meu objetivo editorial.

**Critérios de aceite:**
- [ ] Todos os campos do Módulo 2 disponíveis no painel
- [ ] Valores padrão pré-selecionados ao abrir o painel
- [ ] Configurações salvas no projeto e reutilizáveis
- [ ] Preview textual de como cada configuração afeta o estilo (tooltip ou exemplo)

---

**US-08 — Configurar formato e dimensões do livro**
> Como escritor, quero escolher o formato físico do livro (A5, 14×21, A4, Pocket ou personalizado) para que a exportação já saia com as dimensões corretas.

**Critérios de aceite:**
- [ ] 5 formatos pré-definidos com dimensões exibidas
- [ ] Formato "Personalizado" com campos de largura e altura
- [ ] Formato selecionado aplicado ao PDF exportado
- [ ] Preview de página com proporção correta no editor

---

**US-09 — Ativar e configurar formatação ABNT**
> Como acadêmico ou autor brasileiro, quero ativar a formatação ABNT (NBR 6029) e ajustar margens, fontes e espaçamento para que meu livro siga as normas editoriais brasileiras.

**Critérios de aceite:**
- [ ] Toggle para ativar/desativar ABNT
- [ ] Quando ativo, preenche automaticamente os campos com padrão NBR 6029
- [ ] Cada campo individualmente editável
- [ ] PDF exportado reflete exatamente as configurações definidas

---

### Épico 3: Geração

**US-10 — Análise do conteúdo fornecido**
> Como escritor, quero que a IA analise meu conteúdo e me mostre um resumo do que entendeu antes de gerar o livro para que eu possa corrigir interpretações equivocadas.

**Critérios de aceite:**
- [ ] Análise exibida em tela antes de gerar o índice
- [ ] Resumo inclui: temas identificados, tom detectado, estrutura sugerida
- [ ] Usuário pode editar observações antes de prosseguir
- [ ] Botão "Prosseguir" e "Ajustar contexto" disponíveis

---

**US-11 — Revisar e editar o índice antes da geração**
> Como escritor, quero ver e editar o índice proposto pela IA antes que ela gere os capítulos para que eu tenha controle total sobre a estrutura do livro.

**Critérios de aceite:**
- [ ] Índice exibido em lista editável com drag-and-drop para reordenar
- [ ] Possível adicionar, renomear e remover capítulos/seções
- [ ] Alterações salvas antes de prosseguir para geração
- [ ] Confirmação explícita do usuário antes de iniciar geração

---

**US-12 — Geração de capítulos com streaming**
> Como escritor, quero ver os capítulos sendo gerados em tempo real, palavra a palavra, para que eu tenha feedback imediato do progresso da IA.

**Critérios de aceite:**
- [ ] Texto do capítulo aparece progressivamente via streaming
- [ ] Indicador de progresso mostra capítulo atual (ex: "Gerando capítulo 3 de 8")
- [ ] Botão "Pausar" interrompe a geração ao final do parágrafo atual
- [ ] Geração retomável sem perder o que já foi gerado
- [ ] Erro de conexão exibe mensagem e opção de retomar

---

**US-13 — Revisão global da IA**
> Como escritor, quero que a IA faça uma revisão global do livro completo ao final da geração para que inconsistências e quebras de estilo sejam corrigidas.

**Critérios de aceite:**
- [ ] Etapa de revisão global inicia automaticamente após último capítulo
- [ ] Sugestões de revisão exibidas como diff por trecho
- [ ] Usuário pode aceitar ou rejeitar cada sugestão
- [ ] Documento final salvo com revisões confirmadas

---

### Épico 4: Editor

**US-14 — Editar o livro gerado no editor TipTap**
> Como escritor, quero editar livremente o texto gerado pela IA diretamente no editor para que eu possa adicionar minha voz e fazer ajustes finos.

**Critérios de aceite:**
- [ ] Editor TipTap com toolbar completa (H1/H2/H3, negrito, itálico, listas, citações)
- [ ] Auto-save a cada 60 segundos
- [ ] Histórico de alterações (undo/redo)
- [ ] Indicador de "Salvo" / "Salvando..." visível

---

**US-15 — Navegar pelo livro via índice lateral**
> Como escritor, quero um índice lateral navegável para que eu possa ir rapidamente para qualquer capítulo ou seção enquanto edito.

**Critérios de aceite:**
- [ ] Sidebar exibe H1 e H2 do documento em tempo real
- [ ] Clique em item da sidebar faz scroll suave até o trecho
- [ ] Item ativo no índice destacado conforme posição do cursor
- [ ] Sidebar recolhível para ampliar área de edição

---

**US-16 — Inserir notas de rodapé**
> Como autor acadêmico, quero inserir notas de rodapé no texto para que referências e comentários apareçam corretamente ao exportar.

**Critérios de aceite:**
- [ ] Botão "Nota de Rodapé" na toolbar do editor
- [ ] Nota inserida com número automático sequencial
- [ ] Notas exibidas ao rodapé da página no PDF exportado
- [ ] Clique no número da nota abre popup de edição inline

---

### Épico 5: Imagens

**US-17 — Gerar imagem para ilustração do livro**
> Como escritor, quero gerar imagens ilustrativas com IA para enriquecer meu livro com visuais coerentes com o conteúdo.

**Critérios de aceite:**
- [ ] Usuário seleciona trecho de texto ou capítulo como referência
- [ ] Interface permite escolher estilo visual (8 opções) e posicionamento (4 opções)
- [ ] Claude gera prompt otimizado internamente e envia ao fal.ai
- [ ] Imagem exibida com opção de inserir no editor ou regenerar
- [ ] Imagem salva na galeria do livro

---

**US-18 — Gerenciar galeria de imagens do livro**
> Como escritor, quero acessar uma galeria com todas as imagens geradas para meu livro para que eu possa reutilizá-las, baixá-las ou removê-las.

**Critérios de aceite:**
- [ ] Galeria acessível via botão na sidebar do editor
- [ ] Imagens exibidas em grid com thumbnail
- [ ] Ações por imagem: Inserir no editor, Baixar, Excluir
- [ ] Imagens organizadas por capítulo/data de geração

---

### Épico 6: Exportação

**US-19 — Exportar livro em PDF com formatação**
> Como escritor, quero exportar meu livro em PDF com a formatação correta (margens, fontes, numeração de páginas) para que ele esteja pronto para impressão ou publicação digital.

**Critérios de aceite:**
- [ ] PDF gerado com as configurações de formato e ABNT definidas
- [ ] Sumário automático com links internos
- [ ] Folha de rosto incluída (quando habilitada)
- [ ] Imagens inseridas no editor aparecem no PDF
- [ ] Numeração de páginas conforme configuração
- [ ] Download iniciado automaticamente ao concluir

---

**US-20 — Exportar livro em DOCX**
> Como escritor, quero exportar meu livro em DOCX para que eu possa continuar editando no Word ou entregar o manuscrito a uma editora.

**Critérios de aceite:**
- [ ] DOCX com estilos de parágrafo mapeados (Normal, Heading 1, Heading 2, etc.)
- [ ] Imagens inline preservadas
- [ ] Notas de rodapé como notas nativas do Word
- [ ] Arquivo baixável direto pelo browser

---

**US-21 — Exportar livro em EPUB**
> Como escritor, quero exportar meu livro em EPUB para publicação em plataformas de e-book (Amazon Kindle, Apple Books, Kobo).

**Critérios de aceite:**
- [ ] EPUB com metadados (título, autor, idioma, ISBN opcional)
- [ ] Índice navegável (TOC) incluído
- [ ] Imagem de capa incluída (quando disponível)
- [ ] Arquivo válido segundo especificação EPUB 3

---

## 5. Priorização: MVP vs Fase 2

### MVP (Sprint 1-3) — Funcionalidades essenciais

| Módulo | Funcionalidade | Prioridade |
|--------|---------------|-----------|
| Entrada | Upload de áudio (Whisper) | MUST |
| Entrada | Texto livre | MUST |
| Entrada | Upload de manuscrito (DOCX/PDF/TXT) | MUST |
| Entrada | Níveis de intervenção | MUST |
| Configurações | Estilo, tom, público-alvo, extensão | MUST |
| Configurações | Formato do livro | MUST |
| Geração | Análise + Índice editável | MUST |
| Geração | Geração por capítulo com streaming | MUST |
| Editor | TipTap com formatação básica | MUST |
| Editor | Sidebar com índice navegável | MUST |
| Exportação | PDF | MUST |
| Exportação | DOCX | MUST |

### Fase 2 — Após validação do MVP

| Módulo | Funcionalidade | Prioridade |
|--------|---------------|-----------|
| Entrada | Modo combinado (áudio + texto) | SHOULD |
| Entrada | Diff visual aceitar/rejeitar | SHOULD |
| Geração | Revisão global | SHOULD |
| Editor | Notas de rodapé | SHOULD |
| Imagens | Geração via fal.ai | SHOULD |
| Imagens | Galeria por livro | SHOULD |
| Configurações | ABNT completo (folha de rosto, ficha catalográfica) | SHOULD |
| Exportação | EPUB | COULD |
| Geração | Retomada de geração após falha | COULD |

---

## 6. Diagrama de Fluxo do Usuário

```
┌─────────────────────────────────────────────────────────────┐
│                    TELA INICIAL                              │
│                                                             │
│    [Criar Livro]          [Melhorar Livro]                  │
└────────────┬───────────────────┬────────────────────────────┘
             │                   │
             ▼                   ▼
┌────────────────────┐  ┌────────────────────┐
│  ENTRADA — CRIAR   │  │  ENTRADA — MELHORAR │
│                    │  │                    │
│  ◉ Áudio (upload)  │  │  Upload DOCX/PDF/TXT│
│  ◉ Texto (digitar) │  │  Nível de intervenção│
│  ◉ Combinado       │  │  [Preview extraído] │
└────────────┬───────┘  └────────────┬───────┘
             │                       │
             └───────────┬───────────┘
                         ▼
             ┌───────────────────────┐
             │  PAINEL DE CONFIGS    │
             │  Estilo / Tom / Público│
             │  Formato / ABNT       │
             └───────────┬───────────┘
                         ▼
             ┌───────────────────────┐
             │  GERAÇÃO — ETAPA 1    │
             │  Análise do conteúdo  │
             │  [Exibe resumo]       │
             └───────────┬───────────┘
                         ▼
             ┌───────────────────────┐
             │  GERAÇÃO — ETAPA 2    │
             │  Índice proposto      │
             │  [Editar / Confirmar] │
             └───────────┬───────────┘
                         ▼
             ┌───────────────────────┐
             │  GERAÇÃO — ETAPA 3    │
             │  Capítulos (streaming)│
             │  ████████░░ 3/8 caps  │
             └───────────┬───────────┘
                         ▼
             ┌───────────────────────┐
             │  GERAÇÃO — ETAPA 4    │
             │  Revisão global IA    │
             │  [Aceitar / Rejeitar] │
             └───────────┬───────────┘
                         ▼
             ┌───────────────────────┐
             │     EDITOR TIPTAP     │
             │  ┌──────┬──────────┐  │
             │  │Índice│  Texto   │  │
             │  │ cap1 │          │  │
             │  │ cap2 │  [editar]│  │
             │  │ cap3 │          │  │
             │  └──────┴──────────┘  │
             │  [Gerar Imagem]       │
             └───────────┬───────────┘
                         ▼
             ┌───────────────────────┐
             │      EXPORTAÇÃO       │
             │  [PDF] [DOCX] [EPUB]  │
             └───────────────────────┘
```

---

## 7. Modelo de Dados (Entidades Principais)

```
Book
├── id (uuid)
├── title
├── mode (create | improve)
├── status (draft | generating | editing | exported)
├── config (JSON — estilo, tom, formato, ABNT)
├── createdAt / updatedAt

Chapter
├── id (uuid)
├── bookId (FK)
├── order (int)
├── title
├── content (TipTap JSON)
├── generationStatus (pending | generating | done)

AudioUpload
├── id (uuid)
├── bookId (FK)
├── filePath
├── transcription (text)
├── status (uploaded | transcribing | done | error)

ManuscriptUpload
├── id (uuid)
├── bookId (FK)
├── filePath
├── extractedContent (text)
├── format (docx | pdf | txt)

GeneratedImage
├── id (uuid)
├── bookId (FK)
├── chapterId (FK, nullable)
├── prompt (text)
├── style
├── placement
├── imageUrl
├── createdAt
```

---

## 8. Riscos e Dependências

| Risco | Probabilidade | Impacto | Mitigação |
|-------|--------------|---------|-----------|
| Limite de tamanho da API Whisper (25MB) | Alta | Médio | Limitar upload a 25MB, orientar usuário a comprimir ou dividir o áudio |
| Latência alta na geração de capítulos longos | Alta | Alto | Streaming visível + geração paralela de capítulos independentes |
| Falha de API fal.ai durante geração de imagem | Média | Baixo | Retry automático (3x) + fallback com mensagem clara |
| Extração de PDF com layout complexo | Alta | Médio | Usar pdf-parse + avisar usuário sobre possíveis inconsistências |
| Custo de API Anthropic em livros longos | Alta | Alto | Estimativa de tokens antes da geração + limite configurável por livro |
| EPUB não compatível com todos leitores | Média | Baixo | Validação com epubcheck antes do download |
| SQLite não adequado para concorrência | Baixa | Alto | Adequado para MVP (single user local), migrar para Postgres em versão multi-user |

---

## 9. Fora do Escopo (MVP)

- Autenticação de usuários / contas (app local, single-user)
- Compartilhamento de livros entre usuários
- Versionamento histórico de capítulos
- Integração com plataformas de publicação (Amazon KDP, etc.)
- Geração de audiobook (TTS)
- Colaboração em tempo real (múltiplos editores)
- Templates de livro pré-prontos

---

## 10. Critérios de Sucesso do MVP

1. Usuário consegue ir do áudio/texto até PDF exportado em menos de 20 minutos
2. Livro gerado tem estrutura coerente e estilo consistente
3. Editor TipTap funciona sem travamentos em documentos de até 200 páginas
4. Exportação PDF respeita 100% das configurações de formato definidas
5. Geração com streaming visível e sem timeout em capítulos de até 3.000 palavras
