import { fileURLToPath } from 'node:url';
import tsParser from '@typescript-eslint/parser';
import tailwind from 'eslint-plugin-tailwindcss';
import vueParser from 'vue-eslint-parser';

export default [
  tailwind.configs.recommended,
  {
    files: ['**/*.ts', '**/*.tsx'],
    languageOptions: {
      parser: tsParser,
    },
  },
  {
    files: ['**/*.vue'],
    languageOptions: {
      parser: vueParser,
      parserOptions: {
        parser: tsParser,
        sourceType: 'module',
      },
    },
  },
  {
    settings: {
      tailwindcss: {
        cssConfigPath: fileURLToPath(
          new URL('./apps/chess/src/assets/main.css', import.meta.url),
        ),
      },
    },
    rules: {
      'tailwindcss/no-contradicting-classname': 'error',
      'tailwindcss/classnames-order': 'warn',
    },
  },
];
