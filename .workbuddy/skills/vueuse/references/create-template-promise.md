---
skill: vueuse
title: createTemplatePromise
category: Component 组件
names: [createTemplatePromise]
summary: 用模板渲染弹窗并以 Promise 方式等待用户确认或取消结果
---

# `createTemplatePromise`

> VueUse（vueuse）· 分类：Component 组件
> 返回目录：[index.md](../index.md)

## 用途

返回一个"可当组件用的 Promise"：模板里渲染它并用插槽拿到 `resolve` / `reject`，业务代码里 `await dialog.start(params)` 就能拿到用户选择的结果。用于自定义确认框、表单弹窗、选人/选品等"必须等用户操作完成"的交互，让调用处保持线性的 `async` 写法。

## 何时使用 / 何时不用

- 用：需要 `const ok = await confirm('确定删除？')` 这类语义。
- 用：弹窗内容复杂、需要模板与作用域，不想用命令式弹层 API。
- 用：同一弹窗被多处以不同参数调用。
- 不用：弹窗由路由或全局状态管理（如侧边抽屉常驻），用 `v-model` + `useToggle` 即可。
- 不用：需要同时存在多个实例并分别等待，改用队列化弹窗管理器。
- 不用：简单的原生确认，`window.confirm()` 已经够用。

## 签名与返回值

```ts
const dialog = createTemplatePromise<Result, Params>(options?)
const result = await dialog.start(params)
```

| 参数 / 选项                              | 类型                               | 说明与默认值                   |
| ---------------------------------------- | ---------------------------------- | ------------------------------ |
| 泛型 `Result`                            | —                                  | `resolve` 时的结果类型         |
| 泛型 `Params`                            | —                                  | `start(params)` 传入的参数类型 |
| `options.onResolve` / `options.onReject` | `(v) => void`                      | 结果回调，便于统一收尾         |
| 插槽参数                                 | `{ resolve, reject, isResolving }` | 模板内调用以结束等待           |

返回一个组件（模板里用 `<component :is="dialog">` 渲染）且带 `start()` 方法，返回 `Promise<Result>`。

## 使用规范

1. `start()` 返回的 Promise 必须处理 `reject` 分支，否则用户取消时调用方会一直挂起或抛未处理拒绝。
2. 组件必须渲染在模板中（通常放页面底部），只用 `start()` 不渲染组件会导致永远等不到结果。
3. 同一实例并发 `start()` 只会对应最后一次，需要并发就创建多个实例或做队列。
4. `resolve` 之后弹窗不会自动关闭，模板里要自己控制显隐（或用包一层 `v-if` 的封装组件）。
5. 页面卸载时未 resolve 的 Promise 不会自动结束，需要 `onScopeDispose` 里 `reject` 兜底。
6. 参数通过 `start(params)` 传入，插槽里如何读取由你的封装决定，不要把大对象塞进去当状态容器。
7. SSR 安全：只在客户端创建与调用，`await dialog.start()` 不能在服务端等待用户操作。
8. 与 `useFocusTrap` 配合，弹窗打开时把焦点限制在内，关闭后归还焦点。

## 反例

```ts
// 错误：只 await 不 catch，用户点取消时抛未处理拒绝
const ok = await dialog.start()

// 错误：创建了实例但模板里没渲染，start() 永远不 resolve
const dialog = createTemplatePromise()
const ok = await dialog.start({})
```

## 示例

```vue
<script setup lang="ts">
import { createTemplatePromise } from '@vueuse/core'

// 确认弹窗：Result 为 boolean，Params 为提示文案
const confirmDialog = createTemplatePromise<boolean, { title: string; desc?: string }>({
  onReject: () => console.log('用户取消'),
})

async function onDelete(id: number) {
  try {
    const ok = await confirmDialog.start({ title: '确认删除', desc: `记录 ${id} 删除后不可恢复` })
    if (!ok) return
    await api.remove(id)
    toast('已删除')
  } catch {
    // 用户取消也走这里，保持调用方不挂起
  }
}
</script>

<template>
  <button @click="onDelete(1)">删除</button>

  <!-- 必须渲染，插槽里拿 resolve / reject 结束等待 -->
  <component :is="confirmDialog" v-slot="{ resolve, reject, isResolving }">
    <dialog open class="confirm">
      <h3>确定要执行该操作吗？</h3>
      <button :disabled="isResolving" @click="resolve(true)">确定</button>
      <button @click="reject(new Error('cancelled'))">取消</button>
    </dialog>
  </component>
</template>
```
