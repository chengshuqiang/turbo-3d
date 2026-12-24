---
skill: vueuse
title: useSorted
category: Array 数组
names: [useSorted]
summary: 在不改动源数组的前提下派生排序后的视图，支持比较函数与升降序开关
---

# `useSorted`

> VueUse（vueuse）· 分类：Array 数组
> 返回目录：[index.md](../index.md)

## 用途

对响应式数组做"只读排序视图"：源数组保持原顺序，返回排序后的新数组，源或排序条件变化时自动重算。用于表格列排序、按名称/时间切换排序，避免直接 `sort()` 污染原始数据导致其他视图顺序错乱。

## 何时使用 / 何时不用

- 用：表格列头点击切换升/降序。
- 用：需要保留原始顺序（如"按添加时间"）另存一份排序视图。
- 用：排序规则由用户选择（价格、销量、评分）。
- 不用：只需要排一次序且源数组不再变化，`[...list].sort()` 即可。
- 不用：需要多级排序与分页组合，写显式 `computed` 更清楚。
- 不用：数据量极大且排序频繁，考虑服务端排序。

## 签名与返回值

```ts
const sorted = useSorted(source, compareFn?)
const sorted2 = useSorted(source, { compare: (a, b) => a.price - b.price, order: 'asc' })
```

| 参数 / 选项        | 类型                     | 说明与默认值                                   |
| ------------------ | ------------------------ | ---------------------------------------------- |
| `source`           | `Ref<T[]>`               | 源数组，需为 ref / computed 才具备跟随能力     |
| `compare`          | `(a: T, b: T) => number` | 比较函数，语义与原生 `sort` 一致               |
| `options.order`    | `'asc' \| 'desc'`        | 升降序，默认 `'asc'`                           |
| `options.reactive` | `boolean`                | 是否需要随排序条件响应式变化（以安装版本为准） |

返回 `ComputedRef<T[]>`（新数组，不改动源），源或排序条件变化自动重算，无需清理。

## 使用规范

1. 源数组不会被修改，但返回数组里的元素仍是同一批引用，改元素属性会影响原数据。
2. 比较函数必须返回数字且保持稳定语义（相等返回 0），否则排序结果不稳定、来回跳动。
3. 排序开关频繁切换时，`order` 用 `ref` 传入并让 composable 追踪它，否则切换不生效。
4. 中文排序需要 `localeCompare`，直接用 `<` 比较会得到拼音/编码顺序的意外结果。
5. 排序键可能是 `null` / `undefined` 时先兜底，否则比较函数会得到 `NaN` 并打乱顺序。
6. 排序结果用于 `v-for` 时 `key` 必须用稳定 id，不要用下标，否则重排时组件状态错位。
7. SSR 安全：纯计算，可放心在 `setup` 顶层调用，但首屏排序结果需与服务端一致避免水合差异。
8. 与 `useArrayFilter` 串联时顺序很关键：先过滤再排序，避免对不可见数据做无效排序。

## 反例

```ts
// 错误：直接 sort 源数组，其他视图的顺序也被改掉
const sorted = useSorted(rows)
rows.value.sort((a, b) => a.price - b.price)

// 错误：用下标做 key，升降序切换后行内输入框的值串位
// <tr v-for="(row, i) in sorted" :key="i">
```

## 示例

```vue
<script setup lang="ts">
import { useSorted } from '@vueuse/core';
import { computed, ref } from 'vue';

interface Row { id: number; name: string; price: number; sold: number }

const rows = ref<Row[]>([...]);
const sortKey = ref<'name' | 'price' | 'sold'>('sold');
const order = ref<'asc' | 'desc'>('desc');

// 比较器随排序字段切换，order 决定正负
const compare = computed(() => {
  const key = sortKey.value;
  return (a: Row, b: Row) => {
    if (key === 'name') return a.name.localeCompare(b.name, 'zh-CN');
    return (a[key] ?? 0) - (b[key] ?? 0);
  };
});

// 传 ref/computed 才能跟随排序条件变化
const sorted = useSorted(rows, compare);
const view = computed(() => (order.value === 'asc' ? sorted.value : [...sorted.value].reverse()));

function toggle(key: typeof sortKey.value) {
  if (sortKey.value === key) {
    order.value = order.value === 'asc' ? 'desc' : 'asc';
  } else {
    sortKey.value = key;
    order.value = 'asc';
  }
}
</script>

<template>
  <table>
    <thead>
      <tr>
        <th @click="toggle('name')">名称</th>
        <th @click="toggle('price')">价格</th>
        <th @click="toggle('sold')">销量</th>
      </tr>
    </thead>
    <tbody>
      <tr v-for="row in view" :key="row.id">
        <td>{{ row.name }}</td>
        <td>{{ row.price }}</td>
        <td>{{ row.sold }}</td>
      </tr>
    </tbody>
  </table>
</template>
```
