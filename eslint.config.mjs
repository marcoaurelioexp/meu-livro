import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import boundaries from "eslint-plugin-boundaries";

// Server-only modules that must never be imported by client components
const SERVER_ONLY_LIBS = [
  "*/lib/anthropic",
  "*/lib/openai",
  "*/lib/falai",
  "*/lib/prisma",
  "*/lib/upload",
  "*/lib/sanitize",
  "*/lib/prompts",
  "*/lib/actions/*",
];

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
  // Prevent server-only modules from being imported in client components
  {
    plugins: { boundaries },
    files: ["src/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: SERVER_ONLY_LIBS.map((pattern) => ({
            group: [pattern],
            message:
              "Server-only module. Cannot be imported in client components. Use a Server Action or Route Handler instead.",
          })),
        },
      ],
    },
    settings: {
      "boundaries/ignore": ["**/*.test.*", "**/*.spec.*"],
    },
  },
]);

export default eslintConfig;
