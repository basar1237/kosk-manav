// ESLint 9 flat config — eslint-config-next 16 flat config'i doğrudan dışa aktarır,
// FlatCompat / @eslint/eslintrc gerekmez.
import { defineConfig, globalIgnores } from 'eslint/config'
import nextVitals from 'eslint-config-next/core-web-vitals'
import nextTs from 'eslint-config-next/typescript'

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      '@typescript-eslint/ban-ts-comment': 'warn',
      '@typescript-eslint/no-empty-object-type': 'warn',
      '@typescript-eslint/no-explicit-any': 'warn',
      '@typescript-eslint/no-unused-vars': [
        'warn',
        {
          vars: 'all',
          args: 'after-used',
          ignoreRestSiblings: false,
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
          destructuredArrayIgnorePattern: '^_',
          caughtErrorsIgnorePattern: '^(_|ignore)',
        },
      ],
    },
  },
  globalIgnores([
    // eslint-config-next varsayılanları
    '.next/**',
    'out/**',
    'build/**',
    'next-env.d.ts',
    // Üretilen dosyalar
    'src/payload-types.ts',
    'src/payload-generated-schema.ts',
    'src/app/(payload)/**',
    'src/migrations/**',
    // Test çıktıları
    'test-results/**',
    'playwright-report/**',
    'coverage/**',
  ]),
])

export default eslintConfig
