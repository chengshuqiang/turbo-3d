---
skill: vueuse
title: useConfirmDialog
category: Component 组件
names: [useConfirmDialog]
summary: 把「确认 / 取消」流程抽成 Promise 友好的 hooks，避免每次手写显隐状态
---

# `useConfirmDialog`

> VueUse（vueuse）· 分类：Component 组件
> 返回目录：[index.md](../index.md)

## 用途

把确认框的「显示状态 + 确认回调 + 取消回调」打包成一组 API：`reveal()` 打开、`confirm()` / `cancel()` 结束并触发对应回调、`onConfirm()` / `onCancel()` 注册处理函数。它不提供 UI，只提供流程，所以能与任意弹窗组件（`Dialog`、`Drawer`、自绘遮罩）配合。

## 何时使用 / 何时不用

- 用：自定义确认弹窗，且希望调用方能 `await` 结果再继续流程。
- 用：同一个确认框被多个按钮复用（删除、批量删除、上下架），只是文案与处理逻辑不同。
- 用：需要「取消」也走统一清理逻辑（关闭动画、恢复焦点）。
- 不用：只需要系统级二次确认，用 `ElMessageBox.confirm` / `Modal.confirm`，它们已内置 UI 与 Promise。
- 不用：行内轻量确认，用 `Popconfirm`。
- 不用：需要一次管理多个独立弹窗，手工 `visible` 状态反而更直观。

## 签名与返回值

```ts
const { isRevealed, reveal, confirm, cancel, onConfirm, onCancel } = useConfirmDialog<T>()
```

| 成员                | 类型                                        | 说明                                      |
| ------------------- | ------------------------------------------- | ----------------------------------------- |
| `isRevealed`        | `Ref<boolean>`                              | 是否显示，直接绑弹窗的 `v-model`          |
| `reveal(payload?)`  | `(payload?: T) => void`                     | 打开弹窗，可携带本次要处理的数据          |
| `confirm(payload?)` | `(payload?: T) => void`                     | 确认：触发已注册的 `onConfirm` 回调并关闭 |
| `cancel(payload?)`  | `(payload?: T) => void`                     | 取消：触发 `onCancel` 回调并关闭          |
| `onConfirm(fn)`     | `(fn: (payload?: T) => void) => () => void` | 注册确认处理函数，返回注销函数            |
| `onCancel(fn)`      | `(fn: (payload?: T) => void) => () => void` | 注册取消处理函数，返回注销函数            |

`onConfirm` / `onCancel` 返回的注销函数应在组件卸载或逻辑不再需要时调用，避免同一事件被多次注册。

## 使用规范

1. `onConfirm` 注册在 setup 顶层或 `onMounted` 中，不要在模板事件里注册，否则每次点击都会叠加一个处理函数。
2. 需要「点击后拿到用户选择再继续」时，用 `new Promise` 包一层：在 `onConfirm` 里 `resolve(true)`、`onCancel` 里 `resolve(false)`，调用方 `await`。
3. 携带数据用 `reveal(payload)`，处理函数统一收 payload，不要在外部再用闭包变量记录「当前操作的是哪一行」，闭包容易拿到旧值。
4. 弹窗组件本身仍要处理关闭动画与焦点：`isRevealed` 只为 `false` 时不要立刻卸载 DOM，交给弹窗组件过渡。
5. 确认回调是异步请求时，`confirm()` 不会等待它结束，需要在处理函数内部自己 `loading` 与异常处理。
6. 处理函数里抛出的异常不会被吞掉，务必 `try/catch`，否则用户会看到弹窗关了但什么都没发生。

## 反例

```vue
<template>
  <!-- 错误：在模板事件里注册 onConfirm，每次点击都叠加一个处理函数 -->
  <el-button @click="onConfirm(handleDelete)">删除</el-button>
</template>
```

```ts
// 错误：confirm 后不做异常处理，请求失败时弹窗已关闭且无任何提示
onConfirm(async (id) => {
  await api.remove(id)
})
```

## 示例

```vue
<script setup lang="ts">
import { useConfirmDialog } from '@vueuse/core'
import { ElMessage } from 'element-plus'
import { onUnmounted, ref, watchEffect } from 'vue'

const emit = defineEmits<{ refreshed: [] }>()

const visible = ref(false)
const loading = ref(false)
const pendingId = ref('')

// 只注册一次，回调统一从 payload 取本次数据
const { isRevealed, reveal, confirm, cancel, onConfirm } = useConfirmDialog<string>()

const offConfirm = onConfirm(async (id) => {
  if (!id) return
  loading.value = true
  try {
    await api.remove(id)
    ElMessage.success('已删除')
    emit('refreshed')
  } catch (error) {
    ElMessage.error((error as Error).message) // 必须给出可见反馈
  } finally {
    loading.value = false
  }
})

onUnmounted(offConfirm) // 注销，避免重复注册

function handleDelete(id: string) {
  pendingId.value = id // 记录本次操作对象，confirm 时作为 payload 传入
  reveal(id)
}

// 把可见性同步到组件库弹窗
watchEffect(() => {
  visible.value = isRevealed.value
})
</script>

<template>
  <el-dialog v-model="visible" title="确认删除" width="420px" @closed="cancel()">
    <p>删除后不可恢复，确认继续？</p>
    <template #footer>
      <el-button @click="cancel()">取消</el-button>
      <el-button type="danger" :loading="loading" @click="confirm(pendingId)">确认删除</el-button>
    </template>
  </el-dialog>
</template>
```
