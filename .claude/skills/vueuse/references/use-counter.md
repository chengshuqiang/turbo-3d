---
skill: vueuse
title: useCounter
category: State 状态
names: [useCounter]
summary: 带上下限的响应式计数器，提供 inc/dec/set/reset，避免手写边界判断
---

# `useCounter`

> VueUse（vueuse）· 分类：State 状态
> 返回目录：[index.md](../index.md)

## 用途

返回一个受 `min` / `max` 约束的计数器 ref 及一组操作方法，替代「自己写 `ref(0)` + 到处判断边界」的重复代码。用于数量选择、步进器、分页页码（不接组件库分页时）、库存 / 名额类的可增减数值。

## 何时使用 / 何时不用

- 用：数值需要在固定区间内增减（1~99 件、最多 100 条）。
- 用：需要统一处理「减到 0 就不再减」这类边界。
- 用：多个入口（按钮、滚轮、键盘）都要改同一个数值时，集中用返回的方法。
- 不用：数值受后端校验或业务规则约束且规则复杂，直接在提交前校验更清晰。
- 不用：输入框直接编辑且允许空值，用 `InputNumber` 的 `:min` / `:max` 更合适。
- 不用：需要表单校验提示，放进表单 `rules` 里统一处理。

## 签名与返回值

```ts
const [count, { inc, dec, set, reset }] = useCounter(initialValue?, options?)
```

| 参数 / 选项    | 类型                       | 说明与默认值                          |
| -------------- | -------------------------- | ------------------------------------- |
| `initialValue` | `number`                   | 初始值，默认 `0`                      |
| `options.max`  | `number`                   | 上限，默认无上限                      |
| `options.min`  | `number`                   | 下限，默认无下限                      |
| 返回 `count`   | `Ref<number>`              | 当前值，可直接绑定 `v-model`          |
| `inc(delta?)`  | `(delta?: number) => void` | 递增，默认 +1，超过上限时停在 `max`   |
| `dec(delta?)`  | `(delta?: number) => void` | 递减，默认 -1，低于下限时停在 `min`   |
| `set(value)`   | `(value: number) => void`  | 直接赋值，同样会被 `min` / `max` 截断 |
| `reset()`      | `() => void`               | 回到初始值                            |

如安装版本还提供其他方法，以该版本的类型声明为准。

## 使用规范

1. 区间必须显式给：不传 `min` 时下限是负无穷，点几次「减」会变成负数，而这通常不是业务预期。
2. 用 `set` 而不是直接改 `count.value`，否则绕过边界截断。
3. `count` 要绑 `v-model` 时用组件库的 `InputNumber` 并同样配 `:min` / `:max`，两处约束保持一致，否则输入框能输入越界值而计数器不自知。
4. 需要「数量变化就发请求」的场景不要在每个按钮里各自发请求，`watch(count)` 统一触发并加防抖。
5. 数值要提交给后端时按后端契约处理：接口里的数字字段按项目约定透传（部分项目要求字符串），不要在计数阶段提前转成字符串导致后续比较出错。
6. `reset()` 只回到初始值，不清空与之关联的其他表单字段，重置表单请用表单实例的 `resetFields()`。

## 反例

```ts
// 错误：没给 min，减到负数
const [count, { dec }] = useCounter(3)
dec(5) // count 变成 -2

// 错误：直接改 ref 绕过边界
count.value = 999 // 有 max 时不会被截断

// 错误：把 count 当字符串用，加减后类型混乱
const total = count.value + '1'
```

## 示例

```ts
import { useCounter } from '@vueuse/core'
import { watch } from 'vue'

// 购买数量限制在 1~99
const [quantity, { inc, dec, set, reset }] = useCounter(1, { min: 1, max: 99 })

// 数量变化统一处理（如联动小计、打点），避免每个入口各写一遍
watch(quantity, (value) => {
  console.log('当前数量', value)
})

// 提交前拿快照；数字字段按后端契约处理
function submit() {
  return api.createOrder({ quantity: String(quantity.value) })
}

reset() // 关闭弹窗时回到初始值
```
