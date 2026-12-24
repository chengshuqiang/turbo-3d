---
skill: vue3
title: reactive
category: 响应式：核心
names: [reactive]
summary: 把对象转为深层响应式代理，适合表单聚合与局部状态
---

# `reactive`

> 返回目录：[index.md](../index.md)

## 用途

把普通对象、数组、`Map`、`Set` 转为深层响应式代理，任意层级属性变化都能触发视图更新。
属于响应式核心 API，与 `ref` 并列，取值无需 `.value`，适合字段多且整体不会被替换的状态对象。

## 何时使用 / 何时不用

- 用：表单聚合对象，字段多且逐个读写，不想处处写 `.value`。
- 用：与 `v-model` 配合的表单模型，模板直接写 `form.name`。
- 用：局部状态集合，如筛选条件、分页参数。
- 不用：基本类型或需要整体替换的状态，用 `ref`。
- 不用：第三方实例、组件定义、DOM 节点，用 `shallowRef` 或 `markRaw`。

## 签名与返回值

```ts
reactive<T extends object>(target: T): UnwrapNestedRefs<T>
```

返回目标的代理对象；同一原始对象多次调用返回同一代理，`reactive(obj) !== obj`。

| 参数 / 选项 | 类型                  | 说明与默认值                                   |
| ----------- | --------------------- | ---------------------------------------------- |
| `target`    | `object`              | 支持对象、数组、`Map`、`Set`；原始类型告警无效 |
| 返回值      | `UnwrapNestedRefs<T>` | 深层代理，嵌套的 `ref` 会自动解包              |
| 代理深度    | 深层                  | 嵌套对象与数组元素都会被代理                   |

## 使用规范

1. 不要整体替换 `reactive` 变量，替换后模板仍持有旧代理，视图不再更新，用 `Object.assign` 合并。
2. 直接解构会丢失响应性，需要解构时先 `toRefs(state)`。
3. 只接收对象类型，`reactive(0)` 无效，基础类型一律用 `ref`。
4. 深层代理开销随规模增长，大配置对象用 `shallowReactive`，实例用 `markRaw`。
5. 不要塞组件定义、图表实例、类实例，代理会破坏其内部逻辑。
6. 模块级 `reactive` 会成为全局单例，SSR 下跨请求污染，必须放在 `setup` 或工厂函数内。

## 反例

```ts
// 错误：整体替换，模板仍引用旧代理，视图不会更新
let state = reactive({ count: 0 })
state = reactive({ count: 1 })

// 错误：直接解构，count 变成普通值，不再响应
const { count } = reactive({ count: 0 })
```

## 示例

```ts
import { reactive, toRefs } from 'vue'

interface FilterForm {
  keyword: string
  status: 'all' | 'open' | 'closed'
  page: number
}

const filter = reactive<FilterForm>({ keyword: '', status: 'all', page: 1 })

// 重置用 Object.assign 合并，保持代理引用不变
const reset = () => Object.assign(filter, { keyword: '', status: 'all', page: 1 })

// 需要解构给子函数用时，先转成 ref 集合
const { keyword, page } = toRefs(filter)
```
