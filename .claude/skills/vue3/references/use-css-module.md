---
skill: vue3
title: useCssModule
category: 组合式：组件实例
names: [useCssModule]
summary: 读取 CSS Modules 编译后的类名映射，用于 setup 中拼接类名
---

# `useCssModule`

> 返回目录：[index.md](../index.md)

## 用途

返回 `<style module>` 编译出的「原始类名 → 哈希类名」映射，让脚本里也能安全使用样式类。
属于组合式 API 中的组件实例工具，模板中可直接写 `:class="$style.title"`，脚本里则用它。

## 何时使用 / 何时不用

- 用：需要在脚本中根据状态拼接 CSS Modules 类名。
- 用：动态渲染 `h()` 创建的节点需要带模块类名。
- 用：一个组件包含多个 `<style module="name">` 块，需要按名字取映射。
- 不用：模板中静态使用，直接写 `$style.xxx` 即可。
- 不用：普通 `<style scoped>`，作用域样式不需要取映射。

## 签名与返回值

```ts
useCssModule(name?: string): Record<string, string>
```

返回类名映射对象；不传名字时返回默认模块（对应 `<style module>`）。

| 参数 / 选项 | 类型                     | 说明与默认值                             |
| ----------- | ------------------------ | ---------------------------------------- |
| `name`      | `string`                 | 命名模块名，对应 `<style module="name">` |
| 返回值      | `Record<string, string>` | 原始类名到哈希类名的映射                 |
| 前提        | —                        | 组件必须存在对应的 module 样式块         |

## 使用规范

1. 必须在 `setup` 同步执行期调用，其他时机没有活动实例。
2. 生产构建会把类名哈希化，禁止手写或字符串拼出最终类名，一律走映射。
3. 命名模块要显式传名字，否则拿不到对应的映射对象。
4. 映射对象只读，不要修改，避免影响同组件其他渲染。
5. 与 `:class` 的对象语法配合时用映射值作为键，例如 `{ [styles.active]: isActive }`。
6. 不要在 CSS Modules 中依赖全局类名，需要全局样式请用 `:global`。

## 反例

```ts
// 错误：手写哈希后的类名，构建产物变化后立即失效
const cls = 'title_a1b2c'

// 错误：直接拼接类名前缀，CSS Modules 不保证命名规则
const cls2 = `btn-${type}`
```

## 示例

```vue
<script setup lang="ts">
import { computed } from 'vue'

const styles = useCssModule()
const props = defineProps<{ type: 'primary' | 'ghost'; active?: boolean }>()

// 用映射值拼类名，构建后仍指向正确样式
const classes = computed(() => [
  styles.button,
  styles[`button--${props.type}`],
  { [styles['is-active']]: props.active },
])
</script>

<template>
  <button :class="classes"><slot /></button>
</template>

<style module>
.button {
  padding: 4px 12px;
}
.button--primary {
  background: #3b82f6;
  color: #fff;
}
.is-active {
  outline: 2px solid #3b82f6;
}
</style>
```
