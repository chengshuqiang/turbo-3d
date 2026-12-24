---
skill: vue3
title: useModel
category: 组合式：组件实例
names: [useModel]
summary: 在自定义 composable 中读取并更新 v-model 绑定值
---

# `useModel`

> 返回目录：[index.md](../index.md)

## 用途

在独立 composable 文件中复用 `v-model` 的读写逻辑，前提是拿到组件的 `props` 对象与 prop 名。
属于组合式与 SFC 宏相关的 API（Vue 3.4+），是 `defineModel` 在组件外的对应能力。

## 何时使用 / 何时不用

- 用：多个组件共享同一套 `v-model` 处理逻辑，抽成 composable。
- 用：需要在 composable 内读取修饰符或做值转换。
- 用：封装输入类组件库，统一 model 行为。
- 不用：只在单个组件内使用，直接用 `defineModel` 更简洁。
- 不用：只是把值往外传，用 props + `defineEmits`。

## 签名与返回值

```ts
useModel<T, K extends keyof T>(props: T, key: K): Ref<T[K]>
```

返回可读写 `Ref`，写入会触发对应的 `update:` 事件。

| 参数 / 选项 | 类型        | 说明与默认值                              |
| ----------- | ----------- | ----------------------------------------- |
| `props`     | `object`    | 组件的 props 对象，必须整体传入且不能解构 |
| `key`       | `string`    | prop 名，如 `modelValue`                  |
| 返回值      | `Ref<T[K]>` | 读写同步到父级 v-model                    |
| 版本要求    | Vue 3.4+    | 低版本不存在，以安装版本为准              |

## 使用规范

1. 必须传完整的 `props` 对象，传解构后的值会丢失与父级的连接。
2. prop 名要与 `defineProps` 声明及父级 `v-model:xxx` 完全对应。
3. 同一组件里不要再手写同名 props 与 `update:` 事件，会重复声明。
4. composable 首次调用需在 `setup` 同步阶段，`await` 之后调用不可靠。
5. 需要类型提示时给泛型，避免返回 `Ref<unknown>`。
6. 父级未绑定 v-model 时写入只改本地值，不要假设父级一定收到更新。

## 反例

```ts
// 错误：传解构后的 props，丧失与父级 v-model 的连接
const { modelValue } = props
const model = useModel({ modelValue }, 'modelValue')

// 错误：key 与声明不一致，父级永远收不到更新
const model2 = useModel(props, 'value')
```

## 示例

```ts
// composables/usePriceModel.ts
import { computed } from 'vue'
import { useModel } from 'vue'

interface Props {
  modelValue: number // 以分为单位
}

export function usePriceModel(props: Props) {
  // 必须传完整 props 对象，key 与 v-model 对应
  const price = useModel(props, 'modelValue')

  // 展示用派生值，写入仍回到 modelValue
  const display = computed(() => (price.value / 100).toFixed(2))

  function updateFromInput(e: Event) {
    const yuan = Number((e.target as HTMLInputElement).value)
    price.value = Math.round(yuan * 100)
  }

  return { price, display, updateFromInput }
}
```
