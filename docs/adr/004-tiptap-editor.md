# ADR-004 — Editor de Texto Rico: TipTap

**Status:** Aceito
**Data:** 2026-03-24
**Contexto:** BookCraft AI — editor para revisão e personalização do livro gerado

---

## Contexto

O BookCraft AI precisa de um editor de texto rico (rich text editor) para que o usuário revise e edite o livro gerado pela IA. Os requisitos são:

1. Suporte a H1/H2/H3 (capítulos/seções/subseções)
2. Negrito, itálico, sublinhado, tachado
3. Listas ordenadas e não-ordenadas
4. Citações (blockquote)
5. Notas de rodapé (extensão customizada)
6. Parágrafo com alinhamento e indentação
7. **Conteúdo armazenado como JSON** (não HTML) — para parsing seguro e conversão para PDF/DOCX
8. Extensível (extensões customizadas para casos específicos do produto)
9. **Sidebar com índice dinâmico** extraído dos headings em tempo real

---

## Decisão

Usar **TipTap** como editor de texto rico.

---

## Razões

### 1. Baseado em ProseMirror — o padrão da indústria

TipTap é construído sobre ProseMirror, o engine de editor mais robusto do ecossistema open-source. É o mesmo engine usado pelo Notion, GitLab, e outros editores profissionais. Garante comportamento correto de seleção de texto, undo/redo, e composição de caracteres (IME para línguas asiáticas, acentos).

### 2. Conteúdo como JSON estruturado

TipTap armazena o documento como um **AST JSON tipado** (`JSONContent`), não como HTML raw. Isso é fundamental para o BookCraft AI por:
- **Exportação segura:** O JSON é parseado e convertido para `@react-pdf/renderer`, `docx`, e `epub-gen` sem passar por HTML — elimina vetores de injeção
- **Manipulação programática:** A IA pode inserir, modificar e consultar o documento via API do TipTap sem manipulação de strings HTML
- **Persistência confiável:** JSON tem schema definido, é versionável e migrável

### 3. API de extensões

TipTap tem um sistema de extensões de primeira classe. A extensão de **notas de rodapé** (Fase 2) pode ser implementada como uma extensão customizada do TipTap sem modificar o core. Outras extensões necessárias (auto-save, sidebar de índice) integram-se via hooks `onUpdate` e `onTransaction`.

### 4. Headless (sem CSS prescrito)

TipTap é **headless** — não força nenhum CSS. O design system do BookCraft AI (fundo escuro, violeta literário, tokens do `bookcraft-design.md`) é aplicado integralmente via classes Tailwind no `EditorContent`. Nenhum conflito com estilos do editor.

### 5. React nativo

TipTap tem bindings React de primeira classe via `useEditor` hook e `<EditorContent>` component. Integra-se naturalmente com Zustand (`onUpdate` → `setContent` no store) e com Next.js App Router (Client Component com `'use client'`).

### 6. Sidebar de índice via API

```typescript
// Extração de headings em tempo real para a sidebar
const { editor } = useEditor(...)

const tableOfContents = editor?.state.doc.descendants((node) => {
  if (node.type.name === 'heading') {
    return { level: node.attrs.level, text: node.textContent }
  }
})
```

O TipTap expõe o documento via `editor.state.doc` com API ProseMirror para traversal — perfeito para construir a sidebar dinâmica.

---

## Integração com o Zustand editorStore

```typescript
// TipTapEditor.tsx
const editor = useEditor({
  extensions: [StarterKit, Heading, ...],
  content: initialContent,    // JSONContent vindo do Prisma
  onUpdate: ({ editor }) => {
    setContent(chapterId, editor.getJSON())  // → editorStore
    markDirty()                               // → trigger auto-save
  },
})
```

O `editorStore` é a fonte de verdade em memória durante a edição. O Prisma (SQLite) é a fonte de verdade persistida. O auto-save sincroniza os dois a cada 60 segundos.

---

## Extensão de Notas de Rodapé

Implementada como extensão TipTap customizada (Fase 2):

```typescript
// FootnoteExtension.ts — estrutura básica
const FootnoteExtension = Extension.create({
  name: 'footnote',
  addExtensions() {
    return [FootnoteNode, FootnoteReference]
  },
  // ...
})
```

Os números de nota são calculados dinamicamente no documento e exportados como notas nativas no DOCX (via `docx` npm) e ao rodapé da página no PDF (via `@react-pdf/renderer`).

---

## Consequências

**Positivas:**
- Conteúdo JSON estruturado elimina vetores HTML injection na exportação
- Extensível para casos futuros (notas de rodapé, citações acadêmicas, trackchanges)
- Headless facilita aplicação total do design system
- ProseMirror garante comportamento de edição correto e testado

**Negativas:**
- Curva de aprendizado da API ProseMirror para extensões avançadas
- Bundle size (~150KB gzipped para o core + extensões) — aceitável para uma aplicação desktop
- Extensão de notas de rodapé requer implementação customizada (não existe pronta)

---

## Alternativas Consideradas

| Opção | Motivo de rejeição |
|-------|-------------------|
| Quill.js | Baseado em Delta (não JSON estruturado), menos extensível, manutenção reduzida |
| Slate.js | Excelente, mas requer muito mais boilerplate para features básicas vs TipTap |
| CKEditor 5 | Licenciamento comercial para versão completa |
| contenteditable puro | Muito baixo nível, comportamento inconsistente entre browsers |
| Lexical (Meta) | Bom, mas ecossistema menor e menos extensões prontas que TipTap |
