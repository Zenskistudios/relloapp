import { defineConfig, globalIgnores } from 'eslint/config'
import nextVitals from 'eslint-config-next/core-web-vitals'
import nextTypescript from 'eslint-config-next/typescript'

export default defineConfig([
  ...nextVitals,
  ...nextTypescript,
  globalIgnores(['.next/**', 'out/**', 'dist/**', '.wrangler/**', 'coverage/**', 'next-env.d.ts', 'supabase/**']),
  {
    rules: {
      // The data layer is the only place allowed to know where data is kept.
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@/data/local/*', '@/data/supabase/*'],
              message: 'Use the repository from @/data instead.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/data/**', 'tests/**'],
    rules: { 'no-restricted-imports': 'off' },
  },
])
