---
skill: vueuse
title: createEventHook
category: Utilities 工具
names: [createEventHook, get, set, isDefined, noop, rand]
summary: 创建带类型的自定义事件钩子，并提供按路径取值赋值、判空与随机数等小工具
---

# `createEventHook` / `get` / `set` / `isDefined` / `noop` / `rand`

> VueUse（vueuse）· 分类：Utilities 工具
> 返回目录：[index.md](../index.md)

## 用途

`createEventHook` 生成一个轻量的"可订阅事件"对象：`on` 注册、`trigger` 触发、`off` 取消，适合给自研库/composable 暴露事件回调（如"上传完成""拖拽结束"）。`get` / `set` 按路径字符串读写嵌套对象；`isDefined` 判断非 `null` / `undefined`；`noop` 空函数；`rand` 生成范围内随机整数。

## 何时使用 / 何时不用

- 用：自研 composable 需要向外抛事件，又不想引入 emitter 或全局总线。
- 用：需要多个订阅者按注册顺序被通知。
- 用：需要按 `'a.b[0].c'` 这样的路径安全读写配置。
- 不用：跨组件广泛通信，用 Pinia 或 `useEventBus`。
- 不用：父子组件通信，用 `emit`。
- 不用：需要异步串行与错误隔离，用 Promise 或专门的 emitter 库。

## 签名与返回值

```ts
const hook = createEventHook<Payload>()
const off = hook.on((payload) => {})
hook.trigger(payload)
const value = get(obj, 'a.b[0].c')
set(obj, 'a.b', 1)
```

| 参数 / 选项             | 类型                   | 说明与默认值                 |
| ----------------------- | ---------------------- | ---------------------------- |
| `hook.on(fn)`           | `(payload: T) => void` | 订阅，返回取消订阅函数       |
| `hook.trigger(payload)` | `(payload: T) => void` | 同步通知所有订阅者           |
| `hook.off(fn)`          | 同上                   | 按引用取消订阅               |
| `hook.clear()`          | —                      | 清空全部订阅者               |
| `get(source, path)`     | `object, string`       | 路径不存在时返回 `undefined` |

`createEventHook` 返回 `{ on, off, trigger, clear }`；`on` 返回 `off` 函数并在 `effectScope` 内自动解绑。

## 使用规范

1. `on` 返回的 `off` 必须在适当位置调用（组件外创建时尤其重要），否则订阅者越积越多。
2. `trigger` 是同步调用，回调里抛异常会中断后续订阅者的执行，关键回调需自己 `try/catch`。
3. 订阅顺序即触发顺序，不要依赖某个订阅者"先执行"来初始化数据。
4. `get` / `set` 的路径是字符串，重构字段名不会报错，只能靠测试兜底，尽量集中定义路径常量。
5. `get` 在中间路径不存在时返回 `undefined` 而不是抛错，判空逻辑要写全。
6. `set` 不会自动创建中间层级（以安装版本行为为准），写入深层路径前确认父级存在。
7. `isDefined` 只排除 `null` 与 `undefined`，`0`、`''`、`false` 都算"有值"，别当空值判断。
8. SSR 安全：这些工具都不依赖浏览器，`rand` 在服务端会生成不同值，用于 SSR 渲染内容会造成水合不一致。

## 反例

```ts
// 错误：订阅后不取消，重复挂载产生多份通知
const hook = createEventHook<void>()
hook.on(() => refresh()) // 每次都新增，永不释放

// 错误：用 isDefined 当作"非空字符串"判断
if (isDefined(input.value)) submit() // '' 也会通过
```

## 示例

```ts
// composables/useUploader.ts
import { createEventHook } from '@vueuse/core'
import { ref } from 'vue'

export function useUploader() {
  const progress = ref(0)
  // 对外暴露的事件钩子
  const onSuccess = createEventHook<{ id: string }>()
  const onError = createEventHook<Error>()

  async function upload(file: File) {
    try {
      const res = await api.upload(file, (p) => {
        progress.value = p
      })
      onSuccess.trigger({ id: res.id })
    } catch (e) {
      onError.trigger(e as Error)
    }
  }

  return { progress, upload, onSuccess, onError }
}
```

```vue
<script setup lang="ts">
import { useUploader } from '@/composables/useUploader'

const { upload, onSuccess } = useUploader()

// 保存 off，卸载时释放订阅
const off = onSuccess.on(({ id }) => {
  refreshList(id)
})
onScopeDispose(off)
</script>
```
