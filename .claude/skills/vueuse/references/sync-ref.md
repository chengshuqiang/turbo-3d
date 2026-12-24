---
skill: vueuse
title: syncRef
category: Reactivity 响应式
names: [syncRef, syncRefs, extendRef]
summary: 在多个 ref 之间建立单向或双向同步，并可给 ref 挂载额外派生属性
---

# `syncRef` / `syncRefs` / `extendRef`

> VueUse（vueuse）· 分类：Reactivity 响应式
> 返回目录：[index.md](../index.md)

## 用途

`syncRef` 让两个 ref 保持同步（单向或双向），`syncRefs` 把一份源同步到一组目标（如全局筛选条件同步到多个面板），`extendRef` 给已有 ref 附加计算属性。用于消除成对的 `watch` 赋值样板，尤其是"受控组件内部副本跟随外部 props"这类场景。

## 何时使用 / 何时不用

- 用：内部可写副本需要跟随外部只读 props（单向 `ltr`）。
- 用：一组开关/滑块需要共享同一个值（一对多）。
- 用：给 ref 补 `isEmpty`、`double` 之类派生属性（`extendRef`）。
- 不用：SFC 内实现 `v-model`，直接用 `defineModel()`，语义更清楚。
- 不用：两个来源需要合并成新值（映射、格式化），改用显式 `watch` + 转换函数。
- 不用：需要防抖后的同步，改用 `watchDebounced` + 赋值。

## 签名与返回值

```ts
const stop = syncRef(left, right, options?)
const stopAll = syncRefs(source, targets, options?)
const extended = extendRef(source, { isEmpty: (v) => !v })
```

| 参数 / 选项         | 类型                        | 说明与默认值                                      |
| ------------------- | --------------------------- | ------------------------------------------------- |
| `left` / `right`    | `Ref<T>`                    | 被同步的两个 ref，需可写才支持反向同步            |
| `options.direction` | `'ltr' \| 'rtl' \| 'both'`  | `syncRef` 默认 `'both'`，双向同步；单向可避免回写 |
| `options.transform` | `{ ltr?, rtl? }`            | 同步前的转换函数，如统一小写                      |
| `options.immediate` | `boolean`                   | 默认 `false`；为 `true` 时建立即先同步一次        |
| `targets`           | `Ref \| Ref[] \| () => Ref` | `syncRefs` 的同步目标集合                         |

三者都返回 `stop` 函数用于手动停止；组件卸载时会自动停止，`extendRef` 返回的扩展对象随源 ref 更新。

## 使用规范

1. 双向同步（`direction: 'both'`）时两侧都会触发对方，转换函数必须幂等，否则会出现来回抖动。
2. `immediate` 默认 `false`，需要初始就对齐时显式传 `true`，否则首帧仍是各自初始值。
3. 同步目标必须是可写 ref，`computed`（无 setter）会被静默跳过，表现为一边不更新。
4. 同步 `deep` 对象时两侧共享同一引用，改嵌套字段不会触发另一侧的 `watch`，需要 `deep` 选项或改成整体替换。
5. 组件外调用返回的 `stop` 必须手动执行，否则监听常驻内存。
6. `syncRefs` 的 `targets` 传函数时会在每次同步时重新求值，适合目标列表动态变化的场景。
7. `extendRef` 附加的属性是派生值，不能反写回源 ref；写源仍用 `source.value`。
8. SSR 安全：纯 ref 同步不依赖浏览器 API，但两侧若来自 `useStorage`，注意服务端与客户端初始值差异。

## 反例

```ts
// 错误：双向同步 + 非幂等转换，来回抖动
const a = ref('A')
const b = ref('')
syncRef(a, b, { transform: { ltr: (v) => `${v}!`, rtl: (v) => v.replace('!', '') } })
// 写 a 得到 "A!"，回写 a 又变成 "A!!"，无限循环

// 错误：目标是 computed，写不进去，同步失效且不报错
syncRefs(
  source,
  computed(() => 1),
)
```

## 示例

```vue
<script setup lang="ts">
import { syncRef, extendRef } from '@vueuse/core'
import { ref, watch } from 'vue'

const props = defineProps<{ modelValue: string }>()
const emit = defineEmits<{ 'update:modelValue': [string] }>()

// 外部值 -> 内部副本，单向跟随避免回写循环
const inner = ref(props.modelValue)
const external = computed({
  get: () => props.modelValue,
  set: (v) => emit('update:modelValue', v),
})
syncRef(external, inner, { direction: 'ltr', immediate: true })

// 附加派生属性，模板里可直接用 inner.isEmpty
const extended = extendRef(inner, {
  isEmpty: (v) => !v?.trim(),
})

watch(inner, (v) => console.log('输入长度', v.length))
</script>

<template>
  <span v-if="extended.isEmpty">请输入内容</span>
</template>
```
