// apps/monitor-api 的独立 ESLint 配置。
// 该服务不经过根配置，因此这里重复声明最小规则集，保证独立构建时也能校验。
import tseslint from 'typescript-eslint'

export default tseslint.config(
  // 基础规则：TypeScript 推荐规则。
  ...tseslint.configs.recommended,
  // 服务端源码与测试使用同一套规则。
  {
    files: ['src/**/*.ts', 'test/**/*.ts'],
    languageOptions: {
      // 从仓库根批量 lint（lint-staged）时固定本服务目录，避免 tsconfig 候选歧义。
      parserOptions: {
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      // 禁止隐式 any：上报数据必须经过 schema 校验后才进入业务层。
      '@typescript-eslint/no-explicit-any': 'error',
      // 类型导入统一使用 import type。
      '@typescript-eslint/consistent-type-imports': 'error',
      // 未使用变量报错，下划线前缀表示有意忽略。
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrorsIgnorePattern: '^_' },
      ],
    },
  },
  // 构建产物不参与检查。
  {
    ignores: ['dist/**'],
  },
)
