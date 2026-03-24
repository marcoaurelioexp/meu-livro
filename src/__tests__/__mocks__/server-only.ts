// Mock for 'server-only' package.
// In test environments, this import is a no-op — it only exists to prevent
// accidental client-side usage in production. Vitest aliases this file
// so that server modules (prompts.ts, sanitize.ts, upload.ts) can be imported.
export {}
