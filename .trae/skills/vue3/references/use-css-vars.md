---
skill: vue3
title: useCssVars
category: 组合式：组件实例
names: [useCssVars]
summary: 把响应式值写入组件根元素的 CSS 变量，供样式动态取值
---

# `useCssVars`

> 返回目录：[index.md](../index.md)

## 用途

把响应式的值以 CSS 变量形式写到组件根元素上，样式里用 `var(--x)` 读取，随数据变化自动更新。
属于组合式 API 中的组件实例工具，替代在模板上大量写内联 `style` 的做法。

## 何时使用 / 何时不用

- 用：主题色、间距、进度条宽度等需要参与 CSS 计算的动态值。
- 用：需要在伪元素或媒体查询中使用运行时值，内联 `style` 做不到。
- 用：把 JS 计算结果交给 CSS `calc()` 组合使用。
- 不用：只是单个属性，直接写 `:style` 更直观。
- 不用：需要穿透到子组件内部样式，CSS 变量可以继承，但作用范围要确认。

## 签名与返回值

```ts
useCssVars(vars: (ctx: ComponentPublicInstance) => Record<string, string | number>): void
```

无返回值；回调返回值中的每个键会以 `--key` 的形式设置到组件根元素上。

| 参数 / 选项 | 类型                                        | 说明与默认值                                            |
| ----------- | ------------------------------------------- | ------------------------------------------------------- |
| `vars`      | `(ctx) => Record<string, string \| number>` | 回调，返回值即变量集合                                  |
| 键名        | `string`                                    | 会自动补 `--` 前缀，写 `themeColor` 得到 `--themeColor` |
| 生效范围    | 根元素及其后代                              | 组件多根节点时只在根元素上设置                          |

## 使用规范

1. 必须在 `setup` 同步执行期调用，其他时机没有活动实例。
2. 变量名会自动加 `--` 前缀，写键名时不要再手动加，避免出现 `----x`。
3. 组件是多根节点（Fragment）时变量无处挂载，需用单根容器包裹。
4. 值必须是字符串或数字，复杂对象要先序列化成字符串。
5. 变量会参与样式计算，高频更新（如鼠标移动）需节流，避免持续重排。
6. SSR 阶段变量注入以安装版本行为为准，首屏依赖它时应做降级默认值。

## 反例

```ts
// 错误：键名自带前缀，最终变量变成 ----color
useCssVars(() => ({ '--color': 'red' }))

// 错误：组件是多根节点，变量没有可挂载的根元素
```

## 示例

```vue
<script setup lang="ts">
import { computed, ref, useCssVars } from 'vue'

const percent = ref(0)
const hue = ref(210)

// 变量注入根元素，样式里用 var(--progress) / var(--brand) 读取
useCssVars(() => ({
  progress: `${percent.value}%`,
  brand: `hsl(${hue.value} 80% 50%)`,
}))

const label = computed(() => `${percent.value}%`)
</script>

<template>
  <div class="bar"><span class="bar__fill" /></div>
</template>

<style scoped>
.bar {
  height: 6px;
  background: #eee;
}
.bar__fill {
  display: block;
  height: 100%;
  width: var(--progress);
  background: var(--brand);
}
</style>
```
