---
skill: vue3
title: version
category: 全局 API
names: [version]
summary: 当前 Vue 运行时的版本号字符串，用于兼容判断与问题排查
---

# `version`

> 返回目录：[index.md](../index.md)

## 用途

暴露当前运行中的 Vue 版本号，可在运行时判断能力是否存在并做兼容降级。
属于全局 API 中的元信息常量，替代 Vue 2 的 `Vue.version`，值为字符串且不可修改。

## 何时使用 / 何时不用

- 用：库代码需兼容多个 Vue 3 次版本，按版本决定走哪套实现。
- 用：线上排查问题时把版本号一并上报到日志。
- 不用：判断某 API 是否可用，直接特性检测（`typeof useId === 'function'`）更可靠。
- 不用：构建期就能确定的分支，用编译常量判断，避免把兼容代码打进产物。
- 不用：业务组件里写版本分支，应统一升级依赖。

## 签名与返回值

```ts
const version: string
```

只读字符串，形如 `'3.5.13'`；具体值随安装版本变化，不要硬编码比较。

| 参数 / 选项 | 类型     | 说明与默认值                         |
| ----------- | -------- | ------------------------------------ |
| 类型        | `string` | 语义化版本号，如 `3.4.21`            |
| 可变性      | 只读     | 运行时赋值无效                       |
| 使用前提    | 无       | 直接 `import { version } from 'vue'` |

## 使用规范

1. 比较版本必须按数字拆段，禁止字符串比较，`'3.10.0' < '3.9.0'` 会得出错误结论。
2. 优先特性检测，`version` 只作兜底或日志信息，避免与实际能力脱节。
3. 兼容分支会增加包体与测试成本，库作者尽量只保留最近两个次版本的分支。
4. 不要在模板中渲染版本号做展示，构建期注入更合适。
5. 上报日志时附带版本号，有助于识别依赖重复安装导致的异常。
6. 服务端与客户端应使用同一版本，hydration 异常时先核对两端 `version`。

## 反例

```ts
// 错误：字符串比较，'3.10.0' 会被判定为小于 '3.9.0'
if (version < '3.9.0') legacyPath()
// 错误：用版本判断替代特性检测，微版本差异会误判
const hasUseId = version >= '3.5.0'
```

## 示例

```ts
import { version } from 'vue'

// 按数字段比较，缺位补 0，避免字符串比较的陷阱
function compareVersion(target: string, current = version): number {
  const toNum = (v: string) => v.split('.').map((n) => Number.parseInt(n, 10) || 0)
  const a = toNum(current)
  const b = toNum(target)
  for (let i = 0; i < 3; i++) {
    const diff = (a[i] ?? 0) - (b[i] ?? 0)
    if (diff !== 0) return diff
  }
  return 0
}

export const supportsUseTemplateRef = compareVersion('3.5.0') >= 0
```
