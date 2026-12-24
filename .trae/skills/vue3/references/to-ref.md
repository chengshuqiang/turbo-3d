---
skill: vue3
title: toRef
category: 响应式：工具
names: [toRef]
summary: 从响应式对象或 props 中取出单个属性，保持与源的双向响应连接
---

# `toRef`

> 返回目录：[index.md](../index.md)

## 用途

把响应式对象的某个属性包装成独立的 `ref`，读写会同步到源对象，解构后仍保持响应性。
属于响应式工具 API，常用于 `props` 单字段取出与参数传递，避免丢失响应性。

## 何时使用 / 何时不用

- 用：需要把 `props` 的单个字段传给 composable 作为 `ref`。
- 用：需要把 `reactive` 对象的某个属性单独暴露出去。
- 用：属性名在运行时才确定，无法用解构语法时。
- 不用：需要解构多个字段，用 `toRefs`。
- 不用：只是读取一次值，直接访问属性即可，无需创建 ref。

## 签名与返回值

```ts
toRef<T extends object, K extends keyof T>(object: T, key: K): Ref<T[K]>
toRef<T>(value: T): Ref<T>   // 3.3+ 归一化形式，以安装版本为准
```

返回 `Ref`，与源属性双向同步；源属性不存在时返回可写 ref，值初始为 `undefined`。

| 参数 / 选项 | 类型        | 说明与默认值                             |
| ----------- | ----------- | ---------------------------------------- |
| `object`    | `object`    | `reactive` 对象或 `props` 对象           |
| `key`       | `keyof T`   | 需要取出的属性名                         |
| 返回值      | `Ref<T[K]>` | 读写同步到源；源新增该属性前写的是本地值 |

## 使用规范

1. `props` 取出的 ref 是只读的，赋值会告警，需要写入时通过事件回传。
2. 源对象整体被替换时，`toRef` 仍指向旧对象，替换 `reactive` 变量本身就是反模式。
3. 属性名必须是字符串键，数组下标可以但可读性差，优先换成对象结构。
4. 单个字段就用 `toRef`，多个字段用 `toRefs`，不要为每个字段写一次。
5. 返回的 ref 可直接交给 composable 或 `v-model`，无需再包一层。
6. 它不创建响应式代理，只做连接，开销很小可以放心使用。

## 反例

```ts
// 错误：直接解构 props 的字段，得到普通值，后续变化不会反映
const { id } = props

// 错误：对 props 的 ref 赋值，props 只读，会触发警告且不生效
const idRef = toRef(props, 'id')
idRef.value = 'x'
```

## 示例

```ts
import { toRef, watch } from 'vue'

const props = defineProps<{ userId: string; visible: boolean }>()

// 取单个字段并保持响应，传给 composable 后仍能感知变化
const userId = toRef(props, 'userId')

watch(userId, (id) => {
  if (id) loadDetail(id)
})

// 组合式函数内部收到的也是 ref，无需再包一层
useDetail(userId)
```
