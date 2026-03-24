# Design System — BookCraft AI

**Versão:** 1.0
**Data:** 2026-03-24
**Status:** Aprovado para Arquitetura
**Autor:** Design & UI Agent
**Referência:** docs/bookcraft-prd.md + docs/bookcraft-security-prd.md

---

## A. Design Tokens

### A.1 Paleta de Cores

O tema principal é **escuro** (dark-first), com tema claro opcional. A identidade visual remete a escrita literária de alto padrão: tintas profundas, papel envelhecido, iluminação de cabeceira. Sem azul frio corporativo — o produto deve sentir como um **ateliê digital de escritores**.

#### Tema Escuro (Padrão)

```css
/* === BACKGROUNDS === */
--color-bg-base:        #0F0F14;   /* Fundo principal — quase preto com tom violeta */
--color-bg-surface:     #16161E;   /* Cards, painéis — um degrau acima do base */
--color-bg-elevated:    #1E1E2C;   /* Modais, dropdowns, popovers */
--color-bg-overlay:     #252536;   /* Hover states, seleções, toolbars */
--color-bg-sidebar:     #12121A;   /* Sidebar de índice — mais escuro que surface */

/* === BORDERS === */
--color-border-subtle:  #2A2A3E;   /* Divisores sutis entre seções */
--color-border-default: #3A3A58;   /* Bordas de cards, inputs */
--color-border-strong:  #5A5A7A;   /* Bordas de foco, hover em elementos interativos */

/* === PRIMÁRIA — Violeta Literário === */
--color-primary-50:     #F0EBFF;
--color-primary-100:    #DDD0FF;
--color-primary-200:    #BFA5FF;
--color-primary-300:    #9C77FF;
--color-primary-400:    #7C52F7;   /* ← Acento principal clicável */
--color-primary-500:    #6438E8;   /* ← Botão primário default */
--color-primary-600:    #5028D0;   /* ← Botão primário hover */
--color-primary-700:    #3E1FAE;
--color-primary-800:    #2E1680;
--color-primary-900:    #1E0E54;

/* === SECUNDÁRIA — Âmbar / Pergaminho === */
--color-amber-50:       #FFFBEB;
--color-amber-100:      #FEF3C7;
--color-amber-200:      #FDE68A;
--color-amber-300:      #FCD34D;
--color-amber-400:      #FBBF24;   /* ← Destaques, ícones especiais */
--color-amber-500:      #F59E0B;   /* ← Avisos, streaming cursor */
--color-amber-600:      #D97706;
--color-amber-700:      #B45309;

/* === TEXTO === */
--color-text-primary:   #F0EEF8;   /* Texto principal — branco quente levemente violeta */
--color-text-secondary: #A8A4C0;   /* Texto de suporte, labels, captions */
--color-text-muted:     #6B667E;   /* Placeholder, texto desabilitado */
--color-text-inverse:   #0F0F14;   /* Texto sobre fundos claros */
--color-text-link:      #9C77FF;   /* Links e CTAs inline */

/* === SEMÂNTICAS === */
--color-success-bg:     #0D2B1E;
--color-success-border: #1A5C3A;
--color-success-text:   #4ADE80;
--color-success-icon:   #22C55E;

--color-warning-bg:     #2B1E0A;
--color-warning-border: #6B4C0F;
--color-warning-text:   #FCD34D;
--color-warning-icon:   #FBBF24;

--color-error-bg:       #2B0E0E;
--color-error-border:   #6B1A1A;
--color-error-text:     #FCA5A5;
--color-error-icon:     #EF4444;

--color-info-bg:        #0E1B2B;
--color-info-border:    #1A3A6B;
--color-info-text:      #93C5FD;
--color-info-icon:      #3B82F6;

/* === GERAÇÃO (estados especiais de IA) === */
--color-stream-cursor:  #FBBF24;   /* Cursor piscante durante streaming */
--color-stream-bg:      #1A1A28;   /* Fundo do bloco sendo gerado */
--color-stream-glow:    rgba(124, 82, 247, 0.15); /* Glow sutil durante geração */

/* === DIFF VIEWER === */
--color-diff-add-bg:    #0D2B1A;
--color-diff-add-border:#1A5C35;
--color-diff-add-text:  #BBF7D0;
--color-diff-remove-bg: #2B0E0E;
--color-diff-remove-border:#6B1A1A;
--color-diff-remove-text:#FCA5A5;
```

#### Tema Claro (Opcional)

```css
/* === BACKGROUNDS === */
--color-bg-base:        #F8F6FF;   /* Branco com leve tom lavanda */
--color-bg-surface:     #FFFFFF;
--color-bg-elevated:    #FFFFFF;
--color-bg-overlay:     #F0EDF8;
--color-bg-sidebar:     #F4F1FC;

/* === BORDERS === */
--color-border-subtle:  #E8E4F4;
--color-border-default: #D4CFF0;
--color-border-strong:  #A89EDC;

/* === PRIMÁRIA — igual ao dark === */
--color-primary-400:    #7C52F7;
--color-primary-500:    #6438E8;
--color-primary-600:    #5028D0;

/* === TEXTO === */
--color-text-primary:   #1A1825;
--color-text-secondary: #4B4669;
--color-text-muted:     #8B86A8;
--color-text-link:      #5028D0;
```

#### Tailwind Config

```ts
// tailwind.config.ts
export default {
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        bg: {
          base:     'var(--color-bg-base)',
          surface:  'var(--color-bg-surface)',
          elevated: 'var(--color-bg-elevated)',
          overlay:  'var(--color-bg-overlay)',
          sidebar:  'var(--color-bg-sidebar)',
        },
        border: {
          subtle:  'var(--color-border-subtle)',
          default: 'var(--color-border-default)',
          strong:  'var(--color-border-strong)',
        },
        primary: {
          400: 'var(--color-primary-400)',
          500: 'var(--color-primary-500)',
          600: 'var(--color-primary-600)',
        },
        amber: {
          400: 'var(--color-amber-400)',
          500: 'var(--color-amber-500)',
        },
        text: {
          primary:   'var(--color-text-primary)',
          secondary: 'var(--color-text-secondary)',
          muted:     'var(--color-text-muted)',
          link:      'var(--color-text-link)',
        },
        stream: {
          cursor: 'var(--color-stream-cursor)',
          bg:     'var(--color-stream-bg)',
        },
      },
    },
  },
}
```

---

### A.2 Tipografia

```css
/* === FONTES === */

/* UI — Interface geral, labels, botões, navegação */
--font-ui: 'Inter', 'Geist', system-ui, sans-serif;

/* Editor — Conteúdo do livro, leitura longa */
--font-editor: 'Lora', 'Georgia', 'Times New Roman', serif;

/* Código / Monospace — metadados, configs técnicas */
--font-mono: 'Geist Mono', 'JetBrains Mono', 'Fira Code', monospace;

/* === ESCALA DE TAMANHOS === */
--text-2xs:  10px;   /* 0.625rem — badges minúsculos */
--text-xs:   12px;   /* 0.75rem  — captions, timestamps */
--text-sm:   14px;   /* 0.875rem — body secundário, labels */
--text-base: 16px;   /* 1rem     — body principal UI */
--text-md:   18px;   /* 1.125rem — body grande, leads */
--text-lg:   20px;   /* 1.25rem  — subtítulos menores */
--text-xl:   24px;   /* 1.5rem   — títulos de seção */
--text-2xl:  30px;   /* 1.875rem — títulos de página */
--text-3xl:  36px;   /* 2.25rem  — hero headings */
--text-4xl:  48px;   /* 3rem     — display grande */

/* === PESOS === */
--weight-regular:   400;
--weight-medium:    500;
--weight-semibold:  600;
--weight-bold:      700;

/* === LINE HEIGHTS === */
--leading-tight:    1.25;   /* Títulos grandes */
--leading-snug:     1.375;  /* Títulos médios */
--leading-normal:   1.5;    /* Body UI */
--leading-relaxed:  1.625;  /* Body editor curto */
--leading-loose:    1.75;   /* Conteúdo do livro */

/* === LETTER SPACING === */
--tracking-tight:   -0.025em;  /* Títulos grandes */
--tracking-normal:  0;
--tracking-wide:    0.05em;    /* Labels, caps */
--tracking-wider:   0.1em;     /* Micro labels uppercase */

/* === ESCALA DO EDITOR (conteúdo do livro) === */
/* Aplicado ao TipTap content — fonte serif, tamanho maior */
.editor-content {
  font-family: var(--font-editor);
  font-size: 18px;
  line-height: 1.8;
  letter-spacing: 0.01em;
}

.editor-content h1 { font-size: 2rem;   font-weight: 700; line-height: 1.2; }
.editor-content h2 { font-size: 1.5rem; font-weight: 600; line-height: 1.3; }
.editor-content h3 { font-size: 1.25rem;font-weight: 600; line-height: 1.4; }
```

---

### A.3 Espaçamentos (Escala 4px)

```css
/* Base unit: 4px */
--space-0:    0px;
--space-0-5:  2px;
--space-1:    4px;
--space-1-5:  6px;
--space-2:    8px;
--space-2-5:  10px;
--space-3:    12px;
--space-4:    16px;
--space-5:    20px;
--space-6:    24px;
--space-7:    28px;
--space-8:    32px;
--space-10:   40px;
--space-12:   48px;
--space-14:   56px;
--space-16:   64px;
--space-20:   80px;
--space-24:   96px;
--space-32:   128px;

/* Semânticos */
--space-section-y:    var(--space-12);   /* Padding vertical de seções */
--space-container-x:  var(--space-6);    /* Padding horizontal do container */
--space-card-padding: var(--space-5);    /* Padding interno de cards */
--space-form-gap:     var(--space-4);    /* Gap entre campos do formulário */
--space-stack-gap:    var(--space-3);    /* Gap entre itens em pilha */
```

---

### A.4 Border Radius

```css
--radius-none:   0;
--radius-xs:     2px;    /* Tags, badges minúsculos */
--radius-sm:     4px;    /* Inputs, botões pequenos */
--radius-md:     6px;    /* Botões, campos, chips */
--radius-lg:     8px;    /* Cards, painéis */
--radius-xl:     12px;   /* Cards grandes, modais */
--radius-2xl:    16px;   /* Modais grandes, drawers */
--radius-3xl:    24px;   /* Cards hero, ilustrações */
--radius-full:   9999px; /* Badges redondos, avatares, toggles */
```

---

### A.5 Sombras

```css
/* Tema escuro — glow sutil em vez de sombra hard */
--shadow-xs:  0 1px 2px rgba(0, 0, 0, 0.5);
--shadow-sm:  0 1px 4px rgba(0, 0, 0, 0.4), 0 0 1px rgba(0, 0, 0, 0.3);
--shadow-md:  0 4px 12px rgba(0, 0, 0, 0.5), 0 1px 3px rgba(0, 0, 0, 0.4);
--shadow-lg:  0 8px 24px rgba(0, 0, 0, 0.6), 0 2px 6px rgba(0, 0, 0, 0.4);
--shadow-xl:  0 16px 40px rgba(0, 0, 0, 0.7), 0 4px 12px rgba(0, 0, 0, 0.5);

/* Glow primário — para elementos ativos, focados */
--shadow-glow-sm: 0 0 0 1px var(--color-primary-500), 0 0 8px rgba(100, 56, 232, 0.3);
--shadow-glow-md: 0 0 0 2px var(--color-primary-500), 0 0 16px rgba(100, 56, 232, 0.4);

/* Glow âmbar — geração ativa */
--shadow-glow-amber: 0 0 12px rgba(251, 191, 36, 0.25), 0 0 4px rgba(251, 191, 36, 0.15);

/* Focus ring — acessibilidade */
--shadow-focus: 0 0 0 2px var(--color-bg-base), 0 0 0 4px var(--color-primary-500);
```

---

### A.6 Z-Index

```css
--z-base:      0;
--z-raised:    10;    /* Elementos levemente elevados no fluxo */
--z-dropdown:  100;   /* Dropdowns, selects */
--z-sticky:    200;   /* Headers, toolbars fixas */
--z-sidebar:   300;   /* Sidebars e drawers */
--z-overlay:   400;   /* Overlays de fundo de modal */
--z-modal:     500;   /* Modais e dialogs */
--z-toast:     600;   /* Notificações toast */
--z-tooltip:   700;   /* Tooltips */
--z-cursor:    999;   /* Cursor de drag, elementos sobre tudo */
```

---

### A.7 Transições e Animações

```css
/* Durações */
--duration-instant:  0ms;
--duration-fast:     100ms;
--duration-normal:   200ms;
--duration-slow:     300ms;
--duration-slower:   500ms;

/* Easing */
--ease-default:      cubic-bezier(0.4, 0, 0.2, 1);
--ease-in:           cubic-bezier(0.4, 0, 1, 1);
--ease-out:          cubic-bezier(0, 0, 0.2, 1);
--ease-spring:       cubic-bezier(0.34, 1.56, 0.64, 1);   /* Bounce suave */

/* Compostos */
--transition-colors: color var(--duration-fast) var(--ease-default),
                     background-color var(--duration-fast) var(--ease-default),
                     border-color var(--duration-fast) var(--ease-default);
--transition-all:    all var(--duration-normal) var(--ease-default);
```

---

## B. Componentes Principais

### B.1 BookCard

**Propósito:** Representa um livro na listagem da home.

**Anatomia visual:**
```
┌─────────────────────────────────────┐
│  [thumbnail — proporção 3:4]         │  ← capa gerada ou placeholder
│                                     │
│  📘 Capa placeholder com ícone      │
│     + gradiente bg-surface          │
│                                     │
├─────────────────────────────────────┤
│  Título do Livro                    │  ← text-base, weight-semibold
│  Técnico · 8 capítulos · 120 págs   │  ← text-sm, text-secondary, dots
│                                     │
│  [●●●●●●●○○○] 60% concluído         │  ← progress bar âmbar
│  Editando   · Atualizado há 2h      │  ← badge status + timestamp
│                                     │
│  [Continuar →]          [···]       │  ← botão primário + menu overflow
└─────────────────────────────────────┘
```

**Estados:**
- `default` — border: border-subtle, shadow-sm
- `hover` — border: border-default, shadow-md, translateY(-2px), transition 200ms
- `active` — border: border-strong, shadow-sm
- `generating` — borda animada com glow âmbar pulsante (keyframes opacity 0.4→1)
- `skeleton` — todas as áreas em placeholder animado (shimmer left→right)

**Sizes:**
- `sm` — 180px wide, compacto, grid 4 colunas (mobile landscape)
- `md` — 240px wide, padrão desktop (grid 3 colunas)
- `lg` — 320px wide, feature card (home, 1 livro destacado)

**Badge de status:**
| Status | Cor | Label |
|--------|-----|-------|
| draft | text-muted | Rascunho |
| generating | amber-400, animated | Gerando... |
| editing | primary-400 | Editando |
| exported | success-text | Exportado |

---

### B.2 ModeSelector

**Propósito:** Seleção entre "Criar Livro" e "Melhorar Manuscrito" na tela `/create`.

**Anatomia visual:**
```
┌────────────────────────────────────────────────────────┐
│                                                        │
│   ┌────────────────────────┐  ┌────────────────────┐  │
│   │                        │  │                    │  │
│   │    ✦ CRIAR LIVRO       │  │  ↑ MELHORAR        │  │
│   │                        │  │    MANUSCRITO      │  │
│   │  A partir de áudio,    │  │                    │  │
│   │  texto ou ideia.       │  │  Aprimorar seu     │  │
│   │  A IA estrutura e      │  │  manuscrito com    │  │
│   │  escreve o livro       │  │  revisão inteligente│ │
│   │  completo.             │  │  preservando sua   │  │
│   │                        │  │  voz.              │  │
│   │  [ Começar →]          │  │  [ Começar →]      │  │
│   │                        │  │                    │  │
│   └────────────────────────┘  └────────────────────┘  │
│                                                        │
└────────────────────────────────────────────────────────┘
```

**Comportamento:**
- Cards com height fixa (320px desktop, auto mobile)
- Hover: borda primária com glow-sm + background levemente mais claro (bg-overlay)
- Selected: borda primary-500, glow-md, check icon no canto superior direito
- Ícone grande centralizado acima do título: 48px, primary-400
- Mobile: cards empilhados verticalmente, largura full

---

### B.3 FileUploader

**Propósito:** Upload de áudio (MP3/WAV/M4A) ou documentos (DOCX/PDF/TXT).

**Anatomia visual — estado idle:**
```
┌─────────────────────────────────────────────────────┐
│                                                     │
│         ⬆  Arraste o arquivo aqui                  │
│                                                     │
│         ou  [Selecionar arquivo]                    │
│                                                     │
│         MP3, WAV, M4A · Máx. 25MB                  │ ← text-xs, text-muted
│                                                     │
└─────────────────────────────────────────────────────┘
```

**Anatomia visual — estado uploading:**
```
┌─────────────────────────────────────────────────────┐
│  🎵  gravacao-ideias.mp3                  23.4 MB   │ ← file info row
│                                                     │
│  ████████████████░░░░░░░░  68%  Enviando...         │ ← progress bar
│                                            [✕]     │ ← cancelar
└─────────────────────────────────────────────────────┘
```

**Anatomia visual — estado processing (transcrição):**
```
┌─────────────────────────────────────────────────────┐
│  🎵  gravacao-ideias.mp3                  ✓ enviado  │
│                                                     │
│  ⟳ Transcrevendo com Whisper...                     │ ← spinner âmbar
│    Isso pode levar até 1 minuto                     │ ← text-xs, text-muted
└─────────────────────────────────────────────────────┘
```

**Anatomia visual — estado done:**
```
┌─────────────────────────────────────────────────────┐
│  🎵  gravacao-ideias.mp3           ✓  Transcrito    │ ← success badge
│                                                     │
│  [Visualizar transcrição ↗]             [✕ Remover] │
└─────────────────────────────────────────────────────┘
```

**Comportamento:**
- Drag & drop com visual feedback (borda primary-500, bg levemente primary com opacity 10%)
- Validação de MIME por extensão visual (ícone diferente para áudio vs documento)
- Erro de formato: borda error-border, mensagem inline em error-text
- Erro de tamanho: mesmo padrão
- Múltiplos arquivos: empilha cards de arquivo com mesma anatomia
- Acessibilidade: `role="button"`, `aria-label`, suporte a teclado (Enter/Space abre file picker)

---

### B.4 BookConfigForm

**Propósito:** Formulário de configurações editoriais do livro.

**Layout:**
```
┌─────────────────────────────────────────────────────────────┐
│  CONFIGURAÇÕES DO LIVRO                                      │
│  ─────────────────────────────────────────────────────────  │
│                                                             │
│  Estilo de Escrita                                          │
│  [Literário] [Técnico] [Didático] [Jornalístico] [Auto...] │ ← pill tabs
│                                                             │
│  Tom                                                        │
│  [Formal] [Informal] [Inspiracional] [Humorístico] [...]   │ ← pill tabs
│                                                             │
│  Tipo de Linguagem                                          │
│  ○ Simples  ○ Intermediário  ○ Avançado  ○ Especializado   │ ← radio group
│                                                             │
│  Público-alvo                                               │
│  [________________________ ex: gestores de PMEs _________] │ ← text input
│  0/500 caracteres                                           │
│                                                             │
│  Faixa Etária                                               │
│  [ Infantil ▾ ]                                             │ ← select                                  │
│                                                             │
│  Extensão Estimada                                          │
│  ○ Curto (até 80 págs)                                     │
│  ● Médio (80–200 págs)       ← selecionado por padrão      │
│  ○ Longo (200+ págs)                                        │
│                                                             │
│  Formato do Livro                                           │
│  [A5] [14×21cm ✓] [A4] [Pocket] [Personalizado]           │ ← pill tabs
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

**Estilo dos pill tabs:**
- `default`: bg-overlay, border-subtle, text-secondary
- `selected`: bg-primary-500 (com opacity 15%), border-primary-500, text-primary-400, weight-medium
- `hover`: bg-overlay hover, border-default

**Inputs:**
- Height: 44px (mobile-friendly)
- Border: border-default, radius-md
- Focus: border-primary-500, shadow-glow-sm
- Placeholder: text-muted

---

### B.5 AbntSettings

**Propósito:** Configurações ABNT expandíveis, colapso por padrão.

**Anatomia:**
```
┌────────────────────────────────────────────────────────┐
│  Formatação ABNT (NBR 6029)          ◉──── (toggle)   │ ← header clicável
│  ─────────────────────────────────────────────────────│
│  ▼ EXPANDIDO quando toggle ON                          │
│                                                        │
│  Margens                                               │
│    Superior [  3 cm  ]  Inferior [  2 cm  ]           │ ← inputs numéricos inline
│    Esquerda [  3 cm  ]  Direita  [  2 cm  ]           │
│                                                        │
│  Tipografia                                            │
│    Fonte do corpo  [ Times New Roman  ▾ ]             │
│    Tamanho         [    12   ] pt                     │
│    Espaçamento     [   1,5   ] entrelinhas            │
│                                                        │
│  Numeração de páginas                                  │
│    ● Arábicos, canto superior direito (padrão ABNT)   │
│    ○ Sem numeração                                     │
│    ○ Personalizado                                     │
│                                                        │
│  Elementos automáticos                                 │
│    [✓] Sumário automático                             │
│    [✓] Folha de rosto                                 │
│    [□] Ficha catalográfica (CIP)                      │
│                                                        │
│  [Restaurar padrão ABNT]                              │ ← botão ghost
└────────────────────────────────────────────────────────┘
```

**Animação:** height 0→auto com `transition: height 300ms ease-out`. Opacity fade simultâneo.

**Toggle:**
- OFF: bg-overlay, cinza
- ON: bg-primary-500 handle branco
- Transição: 200ms spring

---

### B.6 GenerationProgress

**Propósito:** Stepper de etapas de geração com streaming visível em tempo real.

**Layout desktop:**
```
┌─────────────────────────────────────────────────────────────────────┐
│                                                                     │
│  ●────────●────────●────────●                                       │
│  ①        ②        ③        ④                                       │
│  Análise  Índice  Capítulos Revisão                                 │
│  ✓ Done   ✓ Done  ⟳ 3/8    ○ Pending                               │
│                                                                     │
│  ─────────────────────────────────────────────────────────────────  │
│                                                                     │
│  GERANDO CAPÍTULO 3 DE 8                                            │ ← em progress
│  "A Jornada do Herói no Contexto Corporativo"                       │
│                                                                     │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │                                                              │  │
│  │  Lorem ipsum dolor sit amet, consectetur adipiscing elit.   │  │ ← texto streaming
│  │  Sed do eiusmod tempor incididunt ut labore et dolore magna  │  │   (overflow scroll)
│  │  aliqua. Ut enim ad minim veniam, quis nostrud exercitation  │  │
│  │  ullamco laboris nisi ut aliquip ex ea commodo consequat.   │  │
│  │  █                                                          │  │ ← cursor piscante âmbar
│  │                                                              │  │
│  └──────────────────────────────────────────────────────────────┘  │
│                                                                     │
│  [■ Pausar geração]                   ████████████░░░░░░ 47%       │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

**Stepper estados por etapa:**
| Estado | Visual |
|--------|--------|
| `pending` | Círculo border-subtle, número text-muted, linha pontilhada |
| `active` | Círculo glow-amber, spinner âmbar, número text-primary |
| `done` | Círculo filled primary-500, ✓ icon branco, linha sólida primary |
| `error` | Círculo error-border, × icon, mensagem inline |

**Cursor de streaming:**
```css
@keyframes blink {
  0%, 49% { opacity: 1; }
  50%, 100% { opacity: 0; }
}
.streaming-cursor {
  display: inline-block;
  width: 2px;
  height: 1.1em;
  background: var(--color-stream-cursor);
  animation: blink 0.9s step-end infinite;
  vertical-align: text-bottom;
  margin-left: 1px;
}
```

**Glow de geração ativa:**
- Box shadow âmbar suave no container do streaming
- Background `color-stream-bg`
- Subtle gradient de baixo para cima (escurece no topo, abre no texto visível)

---

### B.7 ChapterList (Sidebar)

**Propósito:** Índice navegável do livro no editor, coluna esquerda.

**Anatomia:**
```
┌─────────────────────────────┐
│  ÍNDICE              [≡][✕] │ ← título + collapse + close
│  ─────────────────────────  │
│                             │
│  ● Capítulo 1               │ ← H1, ativo/current, primary-400, indicador esquerdo
│    • Subseção 1.1           │ ← H2, text-secondary, indent 12px
│    • Subseção 1.2           │
│                             │
│  ○ Capítulo 2               │ ← H1, não ativo
│    • Intro                  │
│    • Desenvolvimento        │
│    • Conclusão              │
│                             │
│  ○ Capítulo 3               │
│    • Análise                │
│    ⟳ gerando...             │ ← capítulo sendo gerado
│                             │
│  ─────────────────────────  │
│  Total: 8 capítulos         │ ← footer info
│  ~120 páginas estimadas     │
└─────────────────────────────┘
```

**Comportamento:**
- Item ativo: borda esquerda 2px primary-500, text-primary, bg-overlay, weight-medium
- Hover: bg-overlay (transition 100ms)
- Scroll sync: ao mover o cursor no editor, item ativo atualiza com highlight
- Clique: `scrollIntoView({ behavior: 'smooth' })`
- Geração em andamento: shimmer animado + ícone spinner âmbar
- Recolhível: ao colapsar, vira rail de 40px com apenas ícone de livro + dica (tooltip on hover)

---

### B.8 TipTap Toolbar

**Propósito:** Barra de formatação do editor de texto.

**Layout:**
```
┌──────────────────────────────────────────────────────────────────────────┐
│ [H1] [H2] [H3] │ [B] [I] [U] [S] │ [≡] [•] [1.] │ ["] [—] │ [fn] [🖼] │
│                                                                          │
│ Salvando...  ←  indicador de save (canto direito)                        │
└──────────────────────────────────────────────────────────────────────────┘
```

**Detalhes dos grupos (separados por `│`):**
1. **Headings:** H1 (Capítulo), H2 (Seção), H3 (Subseção)
2. **Inline:** Negrito, Itálico, Sublinhado, Tachado
3. **Listas:** Parágrafo/alinhamento, Lista não-ordenada, Lista ordenada
4. **Especiais:** Citação (blockquote), Linha horizontal
5. **Extras:** Nota de rodapé, Gerar imagem para seleção

**Estados dos botões:**
- `default`: bg transparent, text-secondary, rounded-sm
- `hover`: bg-overlay, text-primary
- `active/pressed`: bg-primary-500 (opacity 20%), text-primary-400, border-bottom 2px primary-500
- `disabled`: opacity 40%, cursor not-allowed

**Indicador de save:**
- `idle` — invisível
- `saving` — "Salvando..." text-muted, text-xs, spinner 12px
- `saved` — "✓ Salvo" text-success-text, fade in/out em 2s

**Sticky behavior:** Toolbar fica sticky ao topo da área de edição, z-sticky.

---

### B.9 DiffViewer

**Propósito:** Comparação lado a lado do manuscrito original vs versão melhorada pela IA.

**Layout desktop:**
```
┌────────────────────────────────────────────────────────────────────────┐
│  ORIGINAL                        MELHORADO                            │
│  ─────────────────────────       ──────────────────────────────────── │
│                                                                        │
│  ┌──────────────────────┐       ┌──────────────────────────────────┐  │
│  │ O herói partiu numa  │       │ O herói embarcou numa jornada    │  │
│  │ jornada longa e      │  ←→   │ repleta de desafios e descobertas│  │
│  │ cansativa.           │       │ que transformariam sua visão     │  │
│  │                      │       │ de mundo.                        │  │
│  └──────────────────────┘       └──────────────────────────────────┘  │
│                                                                        │
│                    [✓ Aceitar]  [✕ Rejeitar]  [✎ Editar]             │ ← ações por bloco
│                                                                        │
│  ┌──────────────────────┐       ┌──────────────────────────────────┐  │
│  │ As montanhas eram    │  ←→   │ As montanhas imponentes          │  │ ← próximo bloco
│  │ altas.               │       │ erguiam-se majestosas.           │  │
│  └──────────────────────┘       └──────────────────────────────────┘  │
│                                                                        │
│                    [✓ Aceitar]  [✕ Rejeitar]  [✎ Editar]             │
│                                                                        │
│  ─────────────────────────────────────────────────────────────────── │
│  [✓ Aceitar todas as alterações]    [✕ Rejeitar todas]               │
│  12 de 24 trechos revisados                                           │
└────────────────────────────────────────────────────────────────────────┘
```

**Codificação de cores:**
- Bloco com alteração: lado direito com borda `diff-add-border`, bg `diff-add-bg`
- Texto removido (inline diff): `diff-remove-text`, strikethrough
- Texto adicionado (inline diff): `diff-add-text`, sublinhado suave
- Bloco aceito: opacidade 60%, check verde no canto
- Bloco rejeitado: opacidade 60%, × vermelho no canto

**Mobile:** Empilha verticalmente (Original acima, Melhorado abaixo) com toggle para alternar visão.

---

### B.10 ImageGallery

**Propósito:** Galeria de imagens geradas por IA para o livro.

**Anatomia:**
```
┌───────────────────────────────────────────────────────────┐
│  IMAGENS DO LIVRO              [+ Gerar nova imagem]      │
│  ─────────────────────────────────────────────────────── │
│                                                           │
│  [Todas] [Cap. 1] [Cap. 2] [Cap. 3] [Capas]             │ ← filtros por capítulo
│                                                           │
│  ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐        │
│  │         │ │         │ │         │ │    +    │        │ ← última card = add
│  │  img 1  │ │  img 2  │ │  img 3  │ │  Gerar  │        │
│  │         │ │         │ │         │ │         │        │
│  └─────────┘ └─────────┘ └─────────┘ └─────────┘        │
│  Aquarela   Realista    Linha       Nova                  │ ← estilo label
│  Cap. 1     Capa        Cap. 2                            │
│                                                           │
└───────────────────────────────────────────────────────────┘
```

**Hover em cada imagem:**
```
┌─────────────┐
│             │
│   [imagem]  │ ← overlay escuro 60%
│             │
│  ↓ Inserir  │ ← botões centralizados
│  ↓ Baixar   │
│  🗑 Excluir  │
│             │
└─────────────┘
```

**Comportamento:**
- Grid 2 colunas mobile, 3 colunas tablet, 4 colunas desktop
- Aspect ratio 3:4 para imagens de capa, 16:9 para capítulo
- Lazy loading com skeleton blur placeholder
- Lightbox ao clicar: modal com imagem em alta resolução + ações
- Drag para reordenar (react-beautiful-dnd ou similar)

---

### B.11 ExportModal

**Propósito:** Modal de opções de exportação do livro.

**Anatomia:**
```
┌──────────────────────────────────────────────────────────┐
│  Exportar "Liderança Criativa"                      [✕]  │ ← header modal
│  ──────────────────────────────────────────────────────  │
│                                                          │
│  Formato de exportação                                   │
│                                                          │
│  ┌────────────┐  ┌────────────┐  ┌────────────┐         │
│  │            │  │            │  │            │         │
│  │    PDF     │  │   DOCX     │  │   EPUB     │         │
│  │  ●         │  │            │  │            │         │
│  └────────────┘  └────────────┘  └────────────┘         │
│  Selecionado        Word           E-Book                │
│                                                          │
│  ── Opções ──────────────────────────────────────────── │
│                                                          │
│  [✓] Incluir sumário                                     │
│  [✓] Incluir folha de rosto                              │
│  [□] Incluir ficha catalográfica                         │
│  [✓] Incluir imagens                                     │
│                                                          │
│  Metadados                                               │
│  Título  [Liderança Criativa___________________]         │
│  Autor   [Marco Aurélio________________________]         │
│  ISBN    [opcional________________________________]       │
│                                                          │
│  ── Preview ─────────────────────────────────────────── │
│  Formato A5 · ~128 páginas · ~2.4 MB estimado           │
│                                                          │
│  ──────────────────────────────────────────────────────  │
│             [Cancelar]  [⬇ Exportar PDF]                │ ← botões footer
└──────────────────────────────────────────────────────────┘
```

**Comportamento:**
- Modal centralizado, max-width 540px, radius-2xl
- Overlay bg-base opacity 80%, backdrop-blur-sm
- Animação: scale 0.95→1 + opacity 0→1 em 200ms ease-out
- Durante exportação: botão vira spinner + "Gerando...", modal não fecha
- Sucesso: checkmark animado + "Download iniciando..." + fechar automático em 2s

---

## C. Fluxo de Telas

### C.1 Home — `/`

```
╔══════════════════════════════════════════════════════════════════════╗
║  TOPO: Header                                                        ║
║  ┌─────────────────────────────────────────────────────────────────┐ ║
║  │  📖 BookCraft AI          [Tema ☽]                             │ ║
║  └─────────────────────────────────────────────────────────────────┘ ║
╠══════════════════════════════════════════════════════════════════════╣
║                                                                      ║
║  Bem-vindo, escritor!                        [+ Novo Livro]          ║
║  Você tem 3 livros em progresso                                      ║
║                                                                      ║
║  ── Em progresso ──────────────────────────────────────────────────  ║
║                                                                      ║
║  [BookCard: Liderança Criativa]  [BookCard: Guia de Produtividade]   ║
║  [BookCard: Memórias 2025]                                           ║
║                                                                      ║
║  ── Concluídos ────────────────────────────────────────────────────  ║
║                                                                      ║
║  [BookCard: O Método Ágil]  [BookCard: Histórias da Infância]        ║
║                                                                      ║
╠══════════════════════════════════════════════════════════════════════╣
║  ESTADO VAZIO (sem livros):                                          ║
║                                                                      ║
║          📖                                                          ║
║    Seu primeiro livro espera                                         ║
║    Transforme suas ideias em obra publicável com IA                  ║
║                                                                      ║
║                  [✦ Criar meu primeiro livro →]                      ║
║                                                                      ║
╚══════════════════════════════════════════════════════════════════════╝
```

**Elementos chave:**
- Grid de BookCards: 1 col mobile, 2 col tablet, 3 col desktop
- Seção "Em progresso" separada de "Concluídos"
- FAB (Floating Action Button) em mobile para "+ Novo Livro" (fixed bottom-right)
- Estado vazio com ilustração e CTA forte

---

### C.2 Seleção de Modo — `/create`

```
╔══════════════════════════════════════════════════════════════════════╗
║  ← Voltar                                                            ║
║                                                                      ║
║         Como você quer criar seu livro?                              ║
║         Escolha a abordagem mais adequada para você.                 ║
║                                                                      ║
║  ┌───────────────────────────────┐  ┌───────────────────────────┐   ║
║  │                               │  │                           │   ║
║  │    ✦                          │  │    ↑                      │   ║
║  │                               │  │                           │   ║
║  │    CRIAR DO ZERO              │  │    MELHORAR MANUSCRITO    │   ║
║  │                               │  │                           │   ║
║  │  A partir de áudio gravado,   │  │  Faça upload do seu       │   ║
║  │  notas de texto ou ideias.    │  │  manuscrito existente e   │   ║
║  │  A IA estrutura e escreve     │  │  a IA o aprimora com      │   ║
║  │  o livro completo.            │  │  diferentes níveis de     │   ║
║  │                               │  │  intervenção.             │   ║
║  │  ✓ Áudio (MP3/WAV/M4A)       │  │                           │   ║
║  │  ✓ Texto livre               │  │  ✓ DOCX, PDF, TXT        │   ║
║  │  ✓ Combinado                 │  │  ✓ Diff visual            │   ║
║  │                               │  │  ✓ Aceitar/Rejeitar      │   ║
║  │       [Começar →]             │  │       [Começar →]         │   ║
║  │                               │  │                           │   ║
║  └───────────────────────────────┘  └───────────────────────────┘   ║
║                                                                      ║
╚══════════════════════════════════════════════════════════════════════╝
```

---

### C.3 Entrada de Conteúdo — `/create/input`

**Sub-tela: Criar do zero**

```
╔══════════════════════════════════════════════════════════════════════╗
║  ← Voltar          Criar Livro — Etapa 1 de 3          ●○○          ║
║                                                                      ║
║  Como você quer fornecer o conteúdo?                                ║
║                                                                      ║
║  [🎙 Áudio]  [✍ Texto]  [🎙+✍ Combinado]    ← tabs de modo         ║
║  ──────────────────────────────────────────────────────────────────  ║
║                                                                      ║
║  ABA ÁUDIO:                                                          ║
║  ┌────────────────────────────────────────────────────────────────┐  ║
║  │  [FileUploader para MP3/WAV/M4A]                               │  ║
║  └────────────────────────────────────────────────────────────────┘  ║
║                                                                      ║
║  Transcrição (editável)                                              ║
║  ┌────────────────────────────────────────────────────────────────┐  ║
║  │  Lorem ipsum... [texto transcrito aparece aqui]                │  ║
║  │                                                                │  ║
║  │                                                                │  ║
║  └────────────────────────────────────────────────────────────────┘  ║
║  ℹ Você pode editar a transcrição antes de continuar               ║
║                                                                      ║
║  ABA TEXTO:                                                          ║
║  ┌────────────────────────────────────────────────────────────────┐  ║
║  │  Digite ou cole suas ideias, esboço ou roteiro aqui...         │  ║
║  │                                                                │  ║
║  │                                                                │  ║
║  │                                                                │  ║
║  └────────────────────────────────────────────────────────────────┘  ║
║  0 / 50.000 caracteres                                               ║
║                                                                      ║
║                              [Continuar → Configurações]             ║
╚══════════════════════════════════════════════════════════════════════╝
```

**Sub-tela: Melhorar Manuscrito**

```
╔══════════════════════════════════════════════════════════════════════╗
║  ← Voltar       Melhorar Manuscrito — Etapa 1 de 3      ●○○         ║
║                                                                      ║
║  1. Faça upload do seu manuscrito                                    ║
║  ┌────────────────────────────────────────────────────────────────┐  ║
║  │  [FileUploader para DOCX/PDF/TXT]                              │  ║
║  └────────────────────────────────────────────────────────────────┘  ║
║                                                                      ║
║  Preview do conteúdo extraído                                        ║
║  ┌────────────────────────────────────────────────────────────────┐  ║
║  │  [primeiros 500 caracteres do documento, em scroll]            │  ║
║  └────────────────────────────────────────────────────────────────┘  ║
║  ℹ A estrutura de títulos e parágrafos foi preservada              ║
║                                                                      ║
║  2. Escolha o nível de intervenção da IA                            ║
║                                                                      ║
║  ○ Revisão leve                                                      ║
║    Correção ortográfica e gramatical — voz e estrutura intactas     ║
║                                                                      ║
║  ● Refinamento de estilo                    ← default recomendado   ║
║    Fluidez e coesão melhoradas — estrutura preservada               ║
║                                                                      ║
║  ○ Reestruturação                                                    ║
║    Reorganiza capítulos para melhor fluxo narrativo                  ║
║                                                                      ║
║  ○ Expansão                                                          ║
║    Adiciona conteúdo, desenvolve seções rasas                        ║
║                                                                      ║
║                              [Continuar → Configurações]             ║
╚══════════════════════════════════════════════════════════════════════╝
```

---

### C.4 Configurações do Livro — `/create/config`

```
╔══════════════════════════════════════════════════════════════════════╗
║  ← Voltar       Configurar Livro — Etapa 2 de 3         ●●○         ║
║                                                                      ║
║  [BookConfigForm — seção completa]                                   ║
║                                                                      ║
║  ────────────────────────────────────────────────────────────────── ║
║                                                                      ║
║  [AbntSettings — toggle + campos expandíveis]                        ║
║                                                                      ║
║  ────────────────────────────────────────────────────────────────── ║
║                                                                      ║
║  Preview das configurações selecionadas:                             ║
║  ┌────────────────────────────────────────────────────────────────┐  ║
║  │  Estilo: Técnico · Tom: Formal · Linguagem: Avançado           │  ║
║  │  Público: Gestores de PMEs · Faixa: Adulto · Extensão: Médio  │  ║
║  │  Formato: A5 (14,8×21cm) · ABNT: Ativado                      │  ║
║  └────────────────────────────────────────────────────────────────┘  ║
║                                                                      ║
║                [← Voltar]          [Iniciar Geração →]               ║
╚══════════════════════════════════════════════════════════════════════╝
```

---

### C.5 Geração — `/create/generate`

```
╔══════════════════════════════════════════════════════════════════════╗
║  "Liderança Criativa para Gestores de PMEs"                          ║
║                                                                      ║
║  [GenerationProgress — stepper 4 etapas]                             ║
║                                                                      ║
║  ──── ETAPA 2: ÍNDICE PROPOSTO ──────────────────────────────────── ║
║  ┌────────────────────────────────────────────────────────────────┐  ║
║  │  Arraste para reordenar                                         │  ║
║  │  ┌──┐  Capítulo 1: Introdução à Liderança Criativa      [✎][✕] │  ║
║  │  │≡ │  Capítulo 2: Ferramentas do Líder Inovador        [✎][✕] │  ║
║  │  │≡ │  Capítulo 3: Gestão de Equipes Criativas          [✎][✕] │  ║
║  │  │≡ │  Capítulo 4: Superando Bloqueios                  [✎][✕] │  ║
║  │  │≡ │  Capítulo 5: Casos Práticos                       [✎][✕] │  ║
║  │  └──┘  [+ Adicionar capítulo]                                   │  ║
║  └────────────────────────────────────────────────────────────────┘  ║
║                                                                      ║
║  ℹ Este índice é uma sugestão. Edite livremente antes de confirmar. ║
║                                                                      ║
║  [Ajustar contexto ←]          [✓ Confirmar índice e gerar →]       ║
║                                                                      ║
║  ──── ETAPA 3: GERAÇÃO (em progresso) ───────────────────────────── ║
║  [GenerationProgress com streaming — conteúdo streaming visível]     ║
║                                                                      ║
╚══════════════════════════════════════════════════════════════════════╝
```

---

### C.6 Editor — `/editor/[bookId]`

**Layout 3 colunas (desktop):**

```
╔══════════════════════════════════════════════════════════════════════╗
║  📖 Liderança Criativa  [● Salvo]    [⬇ Exportar] [🖼 Imagens] [⋮]  ║ ← header
╠═══════════════╦══════════════════════════════════╦═══════════════════╣
║  ÍNDICE       ║  [TipTap Toolbar]                ║  PAINEL DIREITO   ║
║  (240px)      ╠══════════════════════════════════╣  (280px)          ║
║               ║                                  ║                   ║
║  [ChapterList]║  # Capítulo 1: Introdução         ║  [ImageGallery    ║
║               ║                                  ║   (thumb grid)]   ║
║               ║  Lorem ipsum dolor sit amet,     ║                   ║
║               ║  consectetur adipiscing elit.    ║  ─────────────── ║
║               ║  Sed do eiusmod tempor...        ║                   ║
║               ║                                  ║  EXPORTAR         ║
║               ║  ## 1.1 Contexto Histórico       ║  [PDF] [DOCX]     ║
║               ║                                  ║  [EPUB]           ║
║               ║  Ut enim ad minim veniam,        ║                   ║
║               ║  quis nostrud exercitation...    ║  ─────────────── ║
║               ║                                  ║                   ║
║               ║  > "A criatividade é a           ║  GERAR IMAGEM     ║
║               ║  inteligência se divertindo."    ║  [Selecione       ║
║               ║  — Albert Einstein               ║   trecho e        ║
║               ║                                  ║   clique aqui]    ║
╚═══════════════╩══════════════════════════════════╩═══════════════════╝
```

**Painel direito — tabs:**
```
[Imagens] [Exportar] [Config]
```

**Mobile — editor tela cheia com sidebars em drawer:**
- Sidebar esquerda (índice): drawer deslizante da esquerda
- Painel direito: bottom sheet deslizante
- Toolbar compacta: apenas ícones, scroll horizontal

---

### C.7 Diff View — dentro do editor

```
╔══════════════════════════════════════════════════════════════════════╗
║  ← Editor     REVISÃO — Melhorar Manuscrito                         ║
║                                                                      ║
║  Mostrando 24 trechos com alterações · 12 revisados                 ║
║  [✓ Aceitar todas]                          [✕ Rejeitar todas]      ║
║                                                                      ║
║  [DiffViewer — blocos lado a lado]                                   ║
║                                                                      ║
║  ─── Filtrar: [Todos] [Aceitos] [Rejeitados] [Pendentes] ─────────── ║
║                                                                      ║
║                                     [Finalizar revisão →]            ║
╚══════════════════════════════════════════════════════════════════════╝
```

---

## D. Responsividade

### D.1 Breakpoints

```ts
// Tailwind padrão — mobile-first
const breakpoints = {
  sm:  '640px',   // Landscape mobile / tablet pequeno
  md:  '768px',   // Tablet
  lg:  '1024px',  // Desktop pequeno / laptop
  xl:  '1280px',  // Desktop padrão
  '2xl': '1536px' // Desktop grande / ultrawide
}
```

### D.2 Mobile (< 640px)

**Home:**
- Grid de BookCards: 1 coluna, cards full-width horizontal (thumbnail à esquerda, info à direita)
- FAB "+" fixo no canto inferior direito (56px, primary-500, sombra forte)
- Header simplificado: apenas logo e tema

**Seleção de modo:**
- ModeSelector: cards empilhados verticalmente, cada um em full-width
- Menor padding, títulos em text-xl

**Configurações:**
- BookConfigForm em steps (1 grupo de campos por vez)
- Navegação: botões "Anterior" e "Próximo" no rodapé
- AbntSettings: accordion separado após form principal

**Editor:**
- Layout 1 coluna — apenas área de edição visível
- Botão flutuante para abrir índice (drawer da esquerda)
- Botão flutuante para exportar/imagens (bottom sheet)
- Toolbar: overflow horizontal scroll, ícones sem labels

**Geração:**
- Stepper compacto: apenas ícones + label da etapa ativa
- Streaming em tela cheia
- Botão pausar como FAB

### D.3 Tablet (640px – 1024px)

**Home:**
- Grid 2 colunas de BookCards

**Editor:**
- Sidebar de índice: colapsável (botão toggle), sobrepõe o editor quando aberta
- Painel direito: bottom sheet ou drawer (não coluna fixa)
- Toolbar: completa com labels abreviados

**ModeSelector:**
- 2 cards lado a lado (full breakpoint)

### D.4 Desktop (> 1024px)

- Layout completo conforme wireframes acima
- Editor com 3 colunas fixas
- Sidebars sempre visíveis por padrão (com toggle de colapso)
- BookCard grid 3 colunas

---

## E. Estados de UI

### E.1 Loading / Skeleton States

```
BookCard skeleton:
┌─────────────────────────────┐
│  ████████████████████████   │ ← thumbnail shimmer
│  ██████████████████         │
├─────────────────────────────┤
│  ████████████               │ ← título shimmer
│  ██████   ████   █████      │ ← meta shimmer
│  ████████████░░░░           │ ← progress shimmer
└─────────────────────────────┘
```

**Padrão de shimmer:**
```css
@keyframes shimmer {
  0%   { background-position: -1000px 0; }
  100% { background-position: 1000px 0; }
}
.skeleton {
  background: linear-gradient(
    90deg,
    var(--color-bg-overlay) 25%,
    var(--color-bg-elevated) 50%,
    var(--color-bg-overlay) 75%
  );
  background-size: 2000px 100%;
  animation: shimmer 1.5s infinite linear;
  border-radius: var(--radius-sm);
}
```

**Elementos com skeleton:**
- BookCard (home)
- ChapterList (enquanto carrega)
- ImageGallery thumbnails
- Editor (conteúdo inicial)
- Qualquer lista de dados

### E.2 Erro com Feedback Visual

**Inline (campos de formulário):**
```
┌────────────────────────────────────────┐
│  Público-alvo                          │
│  [texto inválido ou muito longo ____]  │ ← border-error
│                                        │
│  ⚠ Máximo de 500 caracteres (523/500)  │ ← text-error-text, text-sm
└────────────────────────────────────────┘
```

**Alert inline (blocos de erro):**
```
┌────────────────────────────────────────────────────┐
│  ✕  Falha ao transcrever o áudio                   │ ← bg-error-bg, border-error
│     O arquivo parece estar corrompido ou no        │
│     formato incorreto. Tente com MP3 ou WAV.       │
│                                                    │
│     [Tentar novamente]  [Remover arquivo]          │
└────────────────────────────────────────────────────┘
```

**Toast de erro:**
```
┌──────────────────────────────────────────┐
│  ✕  Erro ao salvar                       │
│     Tente novamente em alguns segundos.  │
└──────────────────────────────────────────┘
```
- Posição: top-right desktop, bottom centro mobile
- Auto-dismiss: 5s para erros, 3s para sucesso
- z-toast

### E.3 Geração em Andamento (Streaming)

- Container com `color-stream-bg`
- Borda sutil `color-border-subtle` com glow âmbar
- Cursor piscante no final do texto (ver B.6)
- Botão "Pausar" ativo e acessível (nunca desabilitado durante geração)
- Progress bar âmbar animada no header da seção
- Ícone de livro com animação de "escrita" (lápis/cursor) no título da aba

**Indicador visual de streaming ativo:**
```css
@keyframes pulse-glow {
  0%, 100% { box-shadow: var(--shadow-glow-amber); }
  50% { box-shadow: 0 0 20px rgba(251, 191, 36, 0.4), 0 0 8px rgba(251, 191, 36, 0.2); }
}
.generation-active {
  animation: pulse-glow 2s ease-in-out infinite;
}
```

### E.4 Sucesso

**Toast de sucesso:**
```
┌─────────────────────────────────────────────┐
│  ✓  Livro salvo com sucesso                 │
└─────────────────────────────────────────────┘
```
- `color-success-bg`, borda `color-success-border`
- Ícone check animado (draw SVG path em 300ms)
- Auto-dismiss: 3s

**Geração concluída:**
- Stepper mostra todas etapas com check verde
- Banner de sucesso: "Livro gerado com sucesso! Revise no editor."
- Botão "Abrir Editor →" em destaque (primary-500, animação pulse inicial)
- Confetti opcional (leve, não invasivo) — partículas violeta/âmbar

**Export concluído:**
- Modal fecha automaticamente em 2s após download iniciar
- Toast: "✓ PDF gerado — download iniciando"

### E.5 Disabled States

```css
/* Qualquer elemento desabilitado */
.disabled, [disabled], [aria-disabled="true"] {
  opacity: 0.4;
  cursor: not-allowed;
  pointer-events: none;
  user-select: none;
}
```

### E.6 Empty States

**Galeria de imagens vazia:**
```
        🖼
  Nenhuma imagem gerada ainda
  Selecione um trecho no editor e
  clique em "Gerar Imagem"

  [Gerar primeira imagem →]
```

**Sem livros (home):**
```
        📖
  Seu ateliê está vazio
  Crie seu primeiro livro com IA

  [✦ Criar livro →]
```

---

## F. Tokens de Acessibilidade

```css
/* Focus visível para navegação por teclado */
:focus-visible {
  outline: none;
  box-shadow: var(--shadow-focus);
}

/* Skip link */
.skip-to-content {
  position: absolute;
  top: -100%;
  left: 16px;
  z-index: var(--z-cursor);
  background: var(--color-primary-500);
  color: white;
  padding: 8px 16px;
  border-radius: var(--radius-md);
  font-weight: var(--weight-semibold);
  transition: top 100ms;
}
.skip-to-content:focus { top: 16px; }

/* Reduced motion */
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
  .streaming-cursor { animation: none; opacity: 1; }
  .skeleton { animation: none; }
}
```

**Requisitos de contraste (WCAG AA):**
- Texto primário `#F0EEF8` sobre `#0F0F14`: ratio 17.4:1 ✓
- Texto secondary `#A8A4C0` sobre `#16161E`: ratio 7.2:1 ✓
- primary-400 `#7C52F7` sobre `#0F0F14`: ratio 5.1:1 ✓ (large text)
- Botão primary-500 com texto branco sobre `#6438E8`: ratio 5.8:1 ✓

---

*Documento gerado como parte do fluxo de planejamento BookCraft AI — referência para o System Architect e implementação do Backlog.*
