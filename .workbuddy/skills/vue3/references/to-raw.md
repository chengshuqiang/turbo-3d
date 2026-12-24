---
skill: vue3
title: toRaw
category: 响应式：工具
summary: 取回响应式代理背后的原始对象，用于提交给外部库或与引用比较
names: [toRaw]
---

# `toRaw`

> 返回目录：[index.md](../index.md)

## 用途

传入 `reactive` / `ref` 包装过的对象，返回其未被代理的原始对象。用途集中在边界处：把数据交给只认普通对象的第三方库（图表、表格、编辑器）、做结构化克隆、按引用比较对象、打印日志时不带 Proxy 包装。

## 何时使用 / 何时不用

- 用：第三方库内部用 `===` 比较对象引用，传代理会永远不相等。
- 用：需要 `structuredClone` 或 `JSON.stringify` 的对象里含响应式代理（部分环境对 Proxy 处理异常）。
- 用：把数据提交给只读原始对象的 API，避免库内部误改触发视图更新。
- 不用：想阻止某个对象被代理，用 `markRaw`。
- 不用：想把响应式数据转成普通快照，用 `JSON.parse(JSON.stringify(x))` 或 `structuredClone(toRaw(x))` 更明确。
- 不用：日常取值，直接读响应式对象即可，`toRaw` 会让你失去响应式追踪。

## 签名与返回值

```ts
toRaw<T>(observed: T): T
```

| 参数       | 类型 | 说明与默认值                       |
| ---------- | ---- | ---------------------------------- |
| `observed` | `T`  | 可以是响应式代理，也可以是普通对象 |
| 返回值     | `T`  | 原始对象；入参不是代理时原样返回   |

不会深度解包：只解一层，嵌套对象如果也被代理，需要自行处理。

## 使用规范

1. 修改 `toRaw` 拿到的对象仍然会改变源数据，但**不会触发视图更新**，因此它只适合读取与传递，不要拿它做业务写入。
2. 只在边界处调用（传给第三方库、序列化、比较引用），不要把它存进状态再长期使用，后续无法追踪变化。
3. 与 `markRaw` 的分工：`toRaw` 是「从代理取出原始对象」，`markRaw` 是「标记对象永不代理」，两者常配合使用。
4. 只解一层代理：`reactive({ a: { b: 1 } })` 里取出的 `a` 仍是对象但不是代理（reactive 是深度代理，实际子对象在访问时被代理），需要深拷贝时用 `structuredClone`。
5. `ref` 包装对象时先 `.value` 再 `toRaw`，直接对 ref 调用只会拿到 ref 本身。
6. 不要用 `toRaw` 绕过不可变性约束：拿原始对象偷改数据会绕过 `readonly` 的告警，属于难以排查的隐式修改。

## 反例

```ts
const form = reactive({ name: 'A' })

// 错误：改原始对象不触发视图更新，页面上看不到变化
toRaw(form).name = 'B'

// 错误：对 ref 直接调用，拿到的是 ref 对象而不是内部值
const state = ref({ count: 0 })
toRaw(state) // 无效，应为 toRaw(state.value)
```

## 示例

```ts
import { reactive, toRaw, markRaw, ref } from 'vue'

const form = reactive({ name: 'A', tags: [] as string[] })

// 传给只认普通对象的第三方库，避免其内部 === 比较失败
submitToLegacyApi(toRaw(form))

// 结构化为普通快照后打印，日志里不会出现 Proxy
console.log(structuredClone(toRaw(form)))

// 需要长期持有且不希望被代理的对象，用 markRaw
const chartInstance = markRaw(createChart(document.getElementById('chart')!))

// ref 包装的对象先取 .value
const detail = ref({ id: '1' })
const rawDetail = toRaw(detail.value)
```
