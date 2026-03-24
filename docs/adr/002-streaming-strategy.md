# ADR-002 — Estratégia de Streaming: SSE via ReadableStream Nativo

**Status:** Aceito
**Data:** 2026-03-24
**Contexto:** BookCraft AI — streaming de geração de capítulos via Claude API

---

## Contexto

O PRD requer que a geração de capítulos ocorra com **streaming em tempo real** (texto aparece progressivamente, palavra a palavra), via Claude Sonnet da Anthropic. É necessário definir a estratégia de implementação do streaming em Next.js 14 App Router.

Opções avaliadas:
1. **Server-Sent Events (SSE) via ReadableStream nativo**
2. **WebSockets**
3. **Polling (fetch periódico)**
4. **AI SDK da Vercel (ai package)**

---

## Decisão

Usar **Server-Sent Events (SSE) com ReadableStream nativo do Next.js** — sem bibliotecas de streaming externas.

---

## Razões

### 1. SSE é perfeito para streaming unidirecional

Geração de texto pela IA é inherentemente **unidirecional** (servidor → cliente). SSE foi projetado exatamente para este caso. WebSockets adicionam complexidade bidirecional desnecessária.

### 2. ReadableStream é nativo no Next.js 14 App Router

Next.js 14 suporta nativamente retornar `ReadableStream` de Route Handlers com `Content-Type: text/event-stream`. Não requer biblioteca adicional. É a abordagem recomendada pela documentação oficial do Next.js.

### 3. AbortController nativo para cancelamento

A API Web nativa `AbortController` funciona perfeitamente com SSE — quando o cliente aborta a requisição, o `ReadableStream.cancel()` é chamado automaticamente, permitindo cleanup adequado (REQ-SEC-06).

### 4. Compatibilidade direta com Anthropic SDK

O `@anthropic-ai/sdk` retorna um `AsyncIterable` em modo streaming (`messages.stream()`), que é trivialmente consumido em um loop `for await...of` dentro do `ReadableStream.start()`. Zero adaptação necessária.

### 5. Simplicidade operacional

Sem estado compartilhado de WebSocket, sem reconnection logic complexa, sem autenticação de socket. Para single-user local, SSE com auto-reconnect do browser é suficiente.

---

## Por que não o AI SDK da Vercel?

O `ai` package da Vercel (Vercel AI SDK) oferece helpers prontos para streaming, mas:
- Adiciona uma dependência pesada com abstrações que ocultam o comportamento real
- O projeto usa Claude da Anthropic diretamente — o SDK Vercel tem melhor suporte para OpenAI
- Para um projeto educacional/local, entender o mecanismo real é mais valioso que a abstração
- A implementação manual com `ReadableStream` tem exatamente o mesmo resultado

---

## Implementação

### Route Handler (servidor)
```typescript
// Retorna ReadableStream com Content-Type: text/event-stream
return new Response(stream, {
  headers: {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive',
  },
})
```

### Formato dos eventos SSE
```
data: {"type":"delta","text":"palavra "}

data: {"type":"delta","text":"gerada "}

data: {"type":"done"}

```

### Cliente (hook useGeneration)
```typescript
const reader = response.body!.getReader()
const decoder = new TextDecoder()

while (true) {
  const { done, value } = await reader.read()
  if (done) break

  const lines = decoder.decode(value).split('\n')
  for (const line of lines) {
    if (line.startsWith('data: ')) {
      const event = JSON.parse(line.slice(6))
      if (event.type === 'delta') appendStreamText(event.text)
      if (event.type === 'done') finalizeChapter()
    }
  }
}
```

---

## Requisitos de Segurança Atendidos

- **REQ-SEC-06:** AbortController implementado em servidor e cliente
- Timeout de 5 minutos por capítulo via `setTimeout + abort()`
- Cleanup de streams "zumbis" no startup da aplicação
- Mutex: verificar `generationStatus !== 'generating'` antes de novo stream

---

## Consequências

**Positivas:**
- Implementação simples e totalmente controlada
- Zero dependências adicionais
- AbortController nativo funciona perfeitamente
- Debug fácil (eventos SSE visíveis no DevTools > Network)

**Negativas:**
- SSE é unidirecional — se precisar de interatividade bidirecional futura (ex: colaboração real-time), será necessário migrar para WebSockets
- Reconnection automática do browser pode reabrir stream cancelado — mitigado pelo mutex no banco
