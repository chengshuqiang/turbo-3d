---
skill: vue3
title: shallowReactive
category: 响应式：核心
names: [shallowReactive]
summary: 只代理第一层属性的响应式包装，用于减少深层代理开销
---

# `shallowReactive`

> 返回目录：[index.md](../index.md)

## 用途

创建只有第一层属性具备响应性的代理，嵌套对象保持原样，不会被递归代理。
属于响应式核心 API，用于「顶层字段变化即可驱动视图」的大对象场景。

## 何时使用 / 何时不用

- 用：顶层字段驱动渲染的大配置对象，如表格列定义、字典映射。
- 用：需要减少深层代理开销的性能敏感场景。
- 用：嵌套值本身是第三方实例或不希望被代理的结构。
- 不用：需要修改嵌套字段并触发更新的表单数据，用 `reactive`。
- 不用：只是要跳过代理某个实例，用 `markRaw` 更精准。

## 签名与返回值

```ts
shallowReactive<T extends object>(target: T): ShallowReactive<T>
```

返回只代理第一层的对象；第二层及更深的属性变更不会触发任何更新。

| 参数 / 选项 | 类型                 | 说明与默认值                 |
| ----------- | -------------------- | ---------------------------- |
| `target`    | `object`             | 对象、数组均可，原始类型无效 |
| 返回值      | `ShallowReactive<T>` | 仅根级属性可追踪             |
| 代理深度    | 1 层                 | 嵌套值不代理，保持原始引用   |

## 使用规范

1. 只有根级属性的新增、修改、删除会被追踪，改 `state.nested.a` 不会更新。
2. 需要更新嵌套数据时整体替换根级属性：`state.nested = { ...next }`。
3. 不要整体替换 `shallowReactive` 变量本身，替换会丢失代理。
4. 解构同样会丢失响应性，需要解构时先用 `toRefs`。
5. 与 `markRaw` 分工不同：它控制代理深度，`markRaw` 让某值永不被代理。
6. 类型仍是浅层包装，嵌套字段可写但不响应，需在注释中写清这一限制。

## 反例

```ts
// 错误：修改嵌套字段，视图不会更新
const state = shallowReactive({ form: { name: '' } })
state.form.name = '张三'

// 错误：期望数组内部元素变化能驱动渲染
const list = shallowReactive<string[]>([])
list.push('a') // 需整体替换数组
```

## 示例

```ts
import { shallowReactive } from 'vue'

interface Column {
  key: string
  title: string
  width: number
}

// 顶层字段需要驱动渲染，内部元素无需逐项追踪
const tableMeta = shallowReactive({
  columns: [] as Column[],
  loading: false,
})

// 更新嵌套数据时整体替换该根级属性
function setColumns(next: Column[]) {
  tableMeta.columns = next // 顶层属性赋值，触发更新
}

function toggleLoading(value: boolean) {
  tableMeta.loading = value // 根级字段，正常响应
}
```
