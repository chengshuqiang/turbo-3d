// 根级 ESLint 配置：全仓库共享一套规则，各 app / package 不再重复声明。
// 设计原则：只保留「会真实拦住 bug」的规则，格式问题交给 Prettier。
import js from '@eslint/js'
import prettier from 'eslint-config-prettier'
import pluginVue from 'eslint-plugin-vue'
import globals from 'globals'
import tseslint from 'typescript-eslint'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

/**
 * lint-staged 会从仓库根批量检查跨包文件，解析器默认按文件目录推断 tsconfig 根目录，
 * monorepo 下会出现多个候选（仓库根 + 各 app）导致解析失败。
 * 这里显式固定仓库根，并复用到所有会经过 TS 解析器的文件类型。
 */
const TS_CONFIG_ROOT_DIR = dirname(fileURLToPath(import.meta.url))

export default tseslint.config(
  // ---------- 忽略目录 ----------
  // 构建产物、缓存、运行期数据与日志都不参与静态检查。
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/.turbo/**',
      '**/coverage/**',
      // 本地运行数据与日志由服务写入，不纳入代码规范。
      '**/data/**',
      '**/logs/**',
      'pnpm-lock.yaml',
    ],
  },

  // ---------- 基础规则集 ----------
  // eslint 推荐规则 + TypeScript 推荐规则 + Vue 推荐规则。
  js.configs.recommended,
  ...tseslint.configs.recommended,
  ...pluginVue.configs['flat/recommended'],

  // ---------- Vue 单文件组件 ----------
  // <script setup lang="ts"> 使用 TS 解析器，<template> 仍按 Vue 规则检查。
  {
    files: ['**/*.vue'],
    languageOptions: {
      parserOptions: {
        parser: tseslint.parser,
        ecmaVersion: 2023,
        sourceType: 'module',
        tsconfigRootDir: TS_CONFIG_ROOT_DIR,
      },
    },
  },

  // ---------- React（monitor-dashboard） ----------
  // tsx 需要显式开启 JSX 语法，否则无法解析组件返回值。
  {
    files: ['**/*.tsx'],
    languageOptions: {
      parserOptions: {
        ecmaFeatures: { jsx: true },
        tsconfigRootDir: TS_CONFIG_ROOT_DIR,
      },
    },
  },

  // ---------- 根级运维脚本（scripts/*.mjs） ----------
  // 这些脚本只在 Node 环境运行，需要 Node 全局变量（process / fetch / Buffer 等）。
  {
    files: ['scripts/**/*.mjs'],
    languageOptions: {
      ecmaVersion: 2023,
      sourceType: 'module',
      globals: {
        ...globals.node,
      },
    },
  },

  // ---------- 项目统一规则 ----------
  {
    files: ['**/*.{ts,tsx,vue}'],
    languageOptions: {
      ecmaVersion: 2023,
      sourceType: 'module',
      // lint-staged 会从仓库根批量检查跨包文件；显式固定根目录，
      // 避免 parser 在多个 tsconfig 候选目录之间出现歧义。
      parserOptions: {
        tsconfigRootDir: TS_CONFIG_ROOT_DIR,
      },
      // 同时允许浏览器与 Node 全局变量：monorepo 内前后端同仓库。
      globals: {
        ...globals.browser,
        ...globals.node,
      },
    },
    rules: {
      // 禁止隐式 any，边界数据必须显式建模。
      '@typescript-eslint/no-explicit-any': 'error',
      // 类型导入必须使用 import type，避免运行期错误引入。
      '@typescript-eslint/consistent-type-imports': [
        'error',
        { prefer: 'type-imports', fixStyle: 'separate-type-imports' },
      ],
      // 未使用变量报错，下划线前缀表示「有意忽略」。
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrorsIgnorePattern: '^_' },
      ],
      // 统一用 logger 输出；仅保留 warn / error 作为调试出口。
      'no-console': ['warn', { allow: ['warn', 'error'] }],
      // 强制 ===，避免隐式类型转换带来的判断错误。
      eqeqeq: ['error', 'always'],
      'prefer-const': 'error',
      // 组件文件名已按功能命名，无需强制多词。
      'vue/multi-word-component-names': 'off',
      'vue/require-default-prop': 'off',
    },
  },

  // 必须放在最后：关闭与 Prettier 冲突的格式类规则。
  prettier,
)
