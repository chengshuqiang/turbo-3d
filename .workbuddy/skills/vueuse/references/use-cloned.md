---
skill: vueuse
title: useCloned
category: State 状态
names: [useCloned]
summary: 为源对象生成深拷贝副本并支持回滚，用于「编辑中草稿」与「取消后还原」
---

# `useCloned`

> VueUse（vueuse）· 分类：State 状态
> 返回目录：[index.md](../index.md)

## 用途

给一个响应式源对象生成深拷贝 `cloned`，并返回 `isModified`（是否被改动）、`sync()`（把副本写回源）、`reset()`（副本回到源当前值）。典型用途是「编辑草稿」：弹窗里改副本，点确定才写回列表 / 详情，点取消直接丢弃。

## 何时使用 / 何时不用

- 用：表单要支持「取消」，且源数据在别处还被引用，不能直接改。
- 用：需要对比是否被修改以控制「保存」按钮可用态。
- 用：临时预览配置项（主题、布局）后再决定是否应用。
- 不用：只是提交给接口，用 `structuredClone` 或展开运算符即可，不需要额外状态。
- 不用：数据里含函数、DOM、类实例等不可序列化内容，`useCloned` 的默认策略会丢字段。
- 不用：需要撤销重做，用 `useRefHistory`。

## 签名与返回值

```ts
const { cloned, isModified, sync, reset } = useCloned(source, options?)
```

| 参数 / 选项         | 类型                   | 说明与默认值                               |
| ------------------- | ---------------------- | ------------------------------------------ |
| `source`            | `Ref<T>` / 响应式对象  | 源数据，副本以它为基准                     |
| `options.clone`     | `(source: T) => T`     | 自定义拷贝策略，默认走 JSON 序列化         |
| `options.manual`    | `boolean`              | 为 `true` 时不自动跟随源变化，默认 `false` |
| `options.immediate` | `boolean`              | 是否立即生成副本，默认 `true`              |
| 返回 `cloned`       | `Ref<T>`               | 可编辑副本                                 |
| 返回 `isModified`   | `ComputedRef<boolean>` | 副本与源是否不同                           |
| `sync()`            | `() => void`           | 把副本写回源                               |
| `reset()`           | `() => void`           | 副本回到源当前值                           |

默认拷贝策略只保留可 JSON 序列化的字段：`Date` 会变成字符串、`undefined` 与函数会丢失。

## 使用规范

1. 源对象里有 `Date`、`undefined`、大整数 id 时，必须传自定义 `options.clone`（如 `structuredClone`），否则回写后类型全变。
2. 弹窗「取消」时调 `reset()` 不够，还要关闭弹窗；只 reset 不关闭，下次打开仍是上次的编辑现场。
3. `manual: true` 适合「完全手工控制初始化时机」，此时要在打开弹窗时自己 `reset()`，否则副本不会被刷新。
4. `isModified` 是浅比较 + 深比较的结果，大对象（上千行）频繁计算会有开销，长列表场景改用「脏标记」手动维护。
5. 只用来做编辑草稿，不要把它当唯一数据源：真正的数据仍应在列表 / store 里，`sync()` 之后由请求结果刷新。
6. 提交成功后要 `reset()` 或重新赋值，否则 `isModified` 一直为 `true`，保存按钮永远可用。

## 反例

```ts
// 错误：默认拷贝把 Date 变成字符串，回写后接口拿到的是 '2026-01-01T00:00:00.000Z'
const { cloned, sync } = useCloned(detail) // detail 里有 createdAt: Date

// 错误：只 reset 不重新拉取，保存成功后 isModified 仍为 true
sync()
```

## 示例

```ts
import { useCloned } from '@vueuse/core'
import { ElMessage } from 'element-plus'
import { ref, watch } from 'vue'

const detail = ref<{ id: string; name: string; startAt: Date } | null>(null)
const visible = ref(false)

// 用 structuredClone 保留 Date 等类型
const { cloned, isModified, sync, reset } = useCloned(detail, {
  clone: (source) => structuredClone(source),
})

function open(row: { id: string; name: string; startAt: Date }) {
  detail.value = row
  reset() // 每次打开都以最新源数据为基准
  visible.value = true
}

async function submit() {
  if (!cloned.value) return
  await api.update(detail.value!.id, cloned.value)
  sync() // 写回源，isModified 归零
  visible.value = false
  ElMessage.success('已保存')
}

function cancel() {
  reset() // 丢弃草稿
  visible.value = false
}
```
