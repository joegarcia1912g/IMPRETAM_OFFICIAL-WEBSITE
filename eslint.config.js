import js from '@eslint/js'
import globals from 'globals'
export default [
  {
    files: ['**/*.{js,mjs}'],
    languageOptions: { globals: globals.node },
    rules: {
      ...js.configs.recommended.rules,
      'no-empty': ['error', { allowEmptyCatch: true }],
      'no-unused-vars': 'off',
    },
  },
  {
    files: ['web/src/**/*.js', 'server/*-client.js', 'server/admin/*.js'],
    languageOptions: { globals: { ...globals.browser, ...globals.worker } },
  },
]
