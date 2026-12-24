---
skill: vue3
title: onRenderTracked
category: 生命周期
names: [onRenderTracked]
summary: 开发期调试钩子，渲染时收集到新依赖会触发，用于排查意外依赖
---

# `onRenderTracked`

> 返回目录：[index.md](../index.md)

## 用途

在渲染过程中追踪到新的响应式依赖时执行，输出依赖的目标对象与键名。
属于生命周期钩子中的调试能力，仅在开发环境生效，用于定位「为什么这个组件会因为这个数据而重渲染」。

## 何时使用 / 何时不用

- 用：排查组件渲染时意外读取了哪些响应式数据。
- 用：确认 `computed` 是否收集到了预期依赖。
- 用：学习与验证响应式原理。
- 不用：生产环境性能分析，该钩子在构建时被剔除。
- 不用：想监听数据变化，用 `watch`。

## 签名与返回值

```ts
onRenderTracked(hook: (e: DebuggerEvent) => void): void
```

无返回值；`DebuggerEvent` 含 `target`、`key`、`type`、`effect` 等字段。

| 参数 / 选项 | 类型                          | 说明与默认值                   |
| ----------- | ----------------------------- | ------------------------------ |
| `hook`      | `(e: DebuggerEvent) => void`  | 依赖被收集时执行               |
| `e.type`    | `'get' \| 'has' \| 'iterate'` | 读取方式，`iterate` 常见于遍历 |
| `e.key`     | `string \| symbol`            | 被读取的属性名                 |
| 生效环境    | 开发环境                      | 生产构建中不生效               |

## 使用规范

1. 只在开发环境有效，不要把它写进需要长期运行的业务逻辑。
2. 回调内不要修改状态，调试钩子触发频繁，改状态会引起连锁渲染。
3. 输出内容要精简，用 `console.debug` 并配合条件过滤，避免刷屏。
4. 排查完成后及时删除，避免遗留调试代码污染日志。
5. 它只反映渲染阶段的依赖收集，`watch` 等其他副作用的依赖不在这里显示。
6. 需要断点调试时在回调内加 `debugger`，结合调用栈定位读取位置。

## 反例

```ts
// 错误：在调试钩子里修改状态，引发额外渲染与死循环风险
onRenderTracked((e) => {
  log.push(String(e.key))
})

// 错误：把调试钩子留在生产代码里，期望能用于监控
onRenderTracked((e) => report(e))
```

## 示例

```ts
import { onRenderTracked, ref } from 'vue'

const keyword = ref('')
const page = ref(1)
const rows = ref<Row[]>([])

// 开发期确认渲染时到底依赖了哪些字段
if (import.meta.env.DEV) {
  onRenderTracked((e) => {
    // 只打印对象类型与键名，避免循环引用
    console.debug('[track]', e.type, String(e.key), Array.isArray(e.target))
  })
}
```
