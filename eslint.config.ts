import { globalIgnores } from 'eslint/config'
import { defineConfigWithVueTs, vueTsConfigs } from '@vue/eslint-config-typescript'
import pluginVue from 'eslint-plugin-vue'
import skipFormatting from '@vue/eslint-config-prettier/skip-formatting'

// To allow more languages other than `ts` in `.vue` files, uncomment the following lines:
// import { configureVueProject } from '@vue/eslint-config-typescript'
// configureVueProject({ scriptLangs: ['ts', 'tsx'] })
// More info at https://github.com/vuejs/eslint-config-typescript/#advanced-setup

export default defineConfigWithVueTs(
  {
    name: 'app/files-to-lint',
    files: ['**/*.{ts,mts,tsx,vue}'],
  },

  globalIgnores(['**/dist/**', '**/dist-ssr/**', '**/coverage/**']),

  pluginVue.configs['flat/essential'],
  vueTsConfigs.recommended,
  skipFormatting,

  {
    rules: {
      // 禁止使用 any 类型
      '@typescript-eslint/no-explicit-any': 'error',

      // 禁止 console 语句（除了 console.error 和 console.warn）
      'no-console': ['warn', {
        allow: ['warn', 'error']
      }],

      // 检查未使用的变量
      '@typescript-eslint/no-unused-vars': ['error', {
        argsIgnorePattern: '^_',
        varsIgnorePattern: '^_'
      }],

      // 检查隐式 this 类型
      '@typescript-eslint/no-this-alias': 'error',

      // 检查不必要的类型断言
      '@typescript-eslint/no-unnecessary-type-assertion': 'warn',

      // 检查不必要的类型约束
      '@typescript-eslint/no-unnecessary-type-constraint': 'warn',

      // 检查未使用的导入
      '@typescript-eslint/no-unused-imports': 'error',

      // 检查函数返回类型
      '@typescript-eslint/explicit-function-return-type': 'off',

      // 检查异步函数返回 Promise
      '@typescript-eslint/explicit-module-boundary-types': 'off'
    }
  }
)
