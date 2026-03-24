import { defineConfig } from 'vitest/config'
import path from 'path'

export default defineConfig({
  test: {
    environment: 'node',
    globals: true,
    // Mock 'server-only' to allow importing server modules in tests
    alias: {
      'server-only': path.resolve(__dirname, 'src/__tests__/__mocks__/server-only.ts'),
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      'server-only': path.resolve(__dirname, 'src/__tests__/__mocks__/server-only.ts'),
    },
  },
})
