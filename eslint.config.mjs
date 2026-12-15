import { defineConfig, globalIgnores } from "eslint/config";
import js from "@eslint/js";
import astro from "eslint-plugin-astro";
import globals from "globals";
import tseslint from "typescript-eslint";

export default defineConfig([
  globalIgnores([
    "dist/",
    ".astro/",
    ".tests/",
    ".wrangler/",
    "legacy-next/",
    "playwright-report/",
    "test-results/",
  ]),
  js.configs.recommended,
  tseslint.configs.strict,
  tseslint.configs.stylistic,
  astro.configs.recommended,
  astro.configs["jsx-a11y-recommended"],
  {
    languageOptions: {
      globals: { ...globals.browser, ...globals.node },
    },
    rules: {
      // Elementos e entradas garantidos pelo próprio markup/conteúdo
      "@typescript-eslint/no-non-null-assertion": "off",
    },
  },
  {
    files: ["tests/**"],
    rules: {
      // JSON-LD lido da página nos testes
      "@typescript-eslint/no-explicit-any": "off",
    },
  },
]);
