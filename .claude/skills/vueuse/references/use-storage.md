---
skill: vueuse
title: useStorage
category: State 状态
names: [useStorage, useLocalStorage, useSessionStorage]
summary: 把响应式状态持久化到 localStorage 或 sessionStorage，并支持跨标签页同步
---

# `useStorage` / `useLocalStorage` / `useSessionStorage`

> VueUse（vueuse）· 分类：State 状态
> 返回目录：[index.md](../index.md)

## 用途

把一份响应式状态自动读写到 `localStorage` / `sessionStorage`，刷新页面后仍能恢复。返回的 ref 可以直接双向使用，写入即序列化落盘，其他标签页变更也会回写。适合主题、语言、列宽、筛选条件这类小体量配置。

## 何时使用 / 何时不用

- 用：需要跨刷新保留的小对象（主题、语言、分页大小）。
- 用：需要多个标签页共享同一份配置（`localStorage` 天然跨页）。
- 用：临时会话态想随标签页关闭而丢弃，改用 `useSessionStorage`。
- 不用：存上千条数据或文件内容，同步 JSON 序列化会阻塞主线程，改用 `useIDBKeyval`。
- 不用：敏感凭证（token、密码），明文可被脚本读取，改用 HttpOnly Cookie。
- 不用：仅组件内共享的临时状态，`ref` / `reactive` 即可。

## 签名与返回值

```ts
const state = useStorage(key, defaults, storage?, options?)
```

| 参数 / 选项                      | 类型          | 说明与默认值                                                       |
| -------------------------------- | ------------- | ------------------------------------------------------------------ |
| `key`                            | `string`      | 存储键名，建议加业务前缀避免冲突                                   |
| `defaults`                       | `T`           | 默认值，键不存在或解析失败时使用                                   |
| `storage`                        | `StorageLike` | 默认为 `localStorage`；`useSessionStorage` 固定为 `sessionStorage` |
| `options.mergeDefaults`          | `boolean`     | 默认 `false`；为 `true` 时与对象默认值浅合并                       |
| `options.listenToStorageChanges` | `boolean`     | 默认 `true`；监听其他标签页写入                                    |
| `options.writeDefaults`          | `boolean`     | 默认 `true`；首次调用即把默认值写回存储                            |

返回值是 `RemovableRef<T>`（即 `Ref<T>` 加 `delete` 方法），在 `setup` 内无需手动清理；`useStorageAsync` 才是异步版本。

## 使用规范

1. SSR 安全：服务端没有 `localStorage`，首帧读到的是 `defaults`，不要用它决定首屏 HTML 结构，否则会水合不一致。
2. 只存小对象：单键值控制在几十 KB 内，超过就换 `useIDBKeyval`，避免每次写入同步序列化卡顿。
3. 泛型显式声明：`useStorage<Settings>('app:settings', {...})`，否则从默认值推断出过窄的字面量类型。
4. 跨页同步只在 `localStorage` 生效，`useSessionStorage` 不跨标签页，别指望它同步多窗口。
5. 默认值不能依赖运行时数据（如当前时间、用户 id），否则两标签页默认值不同会互相覆盖。
6. 需要"删除持久化数据"用返回值的 `delete()`，不要写 `state.value = undefined`。
7. 结构升级时改 key 版本号（`app:settings:v2`）或配 `mergeDefaults: true`，避免旧数据缺字段。
8. 组件外调用（Pinia action、工具函数）需用 `effectScope()` 包裹，否则监听器不会释放。

## 反例

```ts
// 错误：把接口返回的大列表整个塞进 localStorage
const list = useStorage('list', [] as Item[])
list.value = await api.fetchAll() // 5000 条，写入时主线程明显卡顿

// 错误：默认值依赖运行时数据，两个标签页会互相覆盖
const tab = useStorage('tab', Date.now().toString())
```

## 示例

```vue
<script setup lang="ts">
import { useSessionStorage, useStorage } from '@vueuse/core'

interface Settings {
  theme: 'light' | 'dark'
  pageSize: number
  columns: string[]
}

// 显式泛型 + mergeDefaults，旧版本数据缺字段时自动补默认值
const settings = useStorage<Settings>(
  'app:settings:v2',
  { theme: 'light', pageSize: 20, columns: ['name', 'status'] },
  localStorage,
  { mergeDefaults: true },
)

function reset() {
  settings.value = { theme: 'light', pageSize: 20, columns: ['name', 'status'] }
}

// 会话级草稿：关闭标签页即丢弃
const draft = useSessionStorage('app:draft', '')
</script>

<template>
  <select v-model="settings.theme">
    <option value="light">浅色</option>
    <option value="dark">深色</option>
  </select>
  <input v-model="draft" placeholder="未提交的草稿" />
  <button @click="reset">恢复默认</button>
</template>
```
