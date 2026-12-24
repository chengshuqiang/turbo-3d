---
skill: vueuse
title: "@vueuse/integrations"
category: 扩展包
names: [@vueuse/integrations, useAxios, useCookies, useJwt, useFuse, useSortable, useQRCode, useFocusTrap, useNProgress, useDrauu, useSound]
summary: 把 axios、fuse、sortable、QRCode 等第三方库包成 composable，复用其已有实例
---

# `@vueuse/integrations` / `useAxios` / `useCookies` / `useJwt` / `useFuse` / `useSortable` / `useQRCode` / `useFocusTrap` / `useNProgress` / `useDrauu` / `useSound`

> VueUse（vueuse）· 分类：扩展包
> 返回目录：[index.md](../index.md)

## 用途

把常用的第三方库包装成响应式 composable：`useAxios` 复用你已配置好的 axios 实例（拦截器、baseURL 保持一致），`useCookies` 双向绑定 cookie，`useJwt` 解析 token，`useFuse` 提供模糊搜索，`useSortable` 接 SortableJS 做拖拽排序，`useQRCode` 生成二维码，`useFocusTrap` 做焦点陷阱，`useNProgress` 驱动顶部进度条，`useDrauu` 做画板，`useSound` 播放音效。

## 何时使用 / 何时不用

- 用：项目已经在用某个库，只想要一个响应式外壳。
- 用：需要 `useAxios(instance)` 保持鉴权与拦截器一致，而不是另起一个 fetch。
- 用：需要 `useFocusTrap` 给模态框做键盘可访问性。
- 不用：库还没装，为了一个功能引入整包依赖不值得，先评估体积。
- 不用：简单的请求，`useFetch` 或项目自己的请求封装更轻。
- 不用：需要缓存、重试、失效刷新，改用 TanStack Query（可与 axios 实例配合）。

## 签名与返回值

```ts
const { data, isLoading, error, execute, abort } = useAxios(url, config?, options?)
const cookies = useCookies(['token', 'lang'])
const jwt = useJwt(token)
const { results } = useFuse(keyword, list, options?)
const { option } = useSortable(el, options?)
const qr = useQRCode(text)
```

| 参数 / 选项                           | 类型                                           | 说明与默认值                                  |
| ------------------------------------- | ---------------------------------------------- | --------------------------------------------- |
| `useAxios` 的 `url` / `config`        | `string \| Ref<string>` / `AxiosRequestConfig` | 第一个参数也可直接传 axios 实例以复用全局配置 |
| `options.immediate` / `abortPrevious` | `boolean`                                      | 是否立即请求 / 新请求是否中断旧请求           |
| `useCookies(names)`                   | `string[]`                                     | 需要双向绑定的 cookie 名                      |
| `useSortable` 的 `options`            | `SortableOptions`                              | 透传给 SortableJS                             |
| `useQRCode` 的 `options`              | `QRCodeOptions`                                | 尺寸、容错等级等                              |

`useAxios` 返回 axios 响应对象（带 `data` / `isLoading` / `isFinished` / `error` / `abort`，可直接 `await`）；`useCookies` 返回 `Ref<Record<string, string>>`；`useJwt` 返回解析后的 `computed`；`useSortable` 返回含 `option` 等字段的对象；`useQRCode` 返回 `Ref<string>`。具体导出字段以安装版本为准。

## 使用规范

1. 这些 composable **不会**自动安装底层库：`axios`、`fuse.js`、`sortablejs` 等必须自己装为项目依赖，否则启动即报模块缺失。
2. 只从 `@vueuse/integrations` 具名导入，不要从 `@vueuse/core` 猜路径。
3. `useAxios` 想复用拦截器就传已有实例（`useAxios(instance)`），传 url 时用的是内部默认实例，鉴权会丢。
4. `useCookies` 直接读写浏览器 cookie，`HttpOnly` 的 cookie 读不到；别用它存敏感凭证。
5. `useJwt` 只做 Base64 解码，**不校验签名**，绝不能用于鉴权判断，仅用于展示过期时间等非安全信息。
6. `useFocusTrap` 启用期间必须保证容器内有可聚焦元素，并在关闭时 `deactivate()`，否则焦点被困住无法操作页面。
7. `useSortable` 销毁时要调用返回的 `stop()` 或让 Sortable 实例销毁，否则拖拽监听残留。
8. SSR 安全：这些集成大多直接操作 DOM 或依赖浏览器 API，只在客户端调用；`useCookies` 在服务端需改用请求头解析。

## 反例

```ts
// 错误：没装 axios 就从 integrations 导入，运行时报模块缺失
import { useAxios } from '@vueuse/integrations/useAxios'

// 错误：用 useJwt 的解析结果判断"是否管理员"，签名未校验可被伪造
const { payload } = useJwt(token)
const isAdmin = computed(() => payload.value?.role === 'admin')
```

## 示例

```ts
// 1. 复用项目已配置的 axios 实例，拦截器与鉴权保持一致
import axios from 'axios'
import { useAxios } from '@vueuse/integrations/useAxios'

export const http = axios.create({
  baseURL: '/api',
  timeout: 10_000,
})
http.interceptors.response.use((res) => res.data)

export function useUserDetail(id: Ref<number>) {
  return useAxios(
    computed(() => `/users/${id.value}`),
    { method: 'GET' },
    { immediate: true, abortPrevious: true }, // 切 id 时中断旧请求
  )
}

// 2. 模糊搜索包装 fuse.js
import { useFuse } from '@vueuse/integrations/useFuse'
const keyword = ref('')
const { results } = useFuse(keyword, list, {
  fuseOptions: { keys: ['name', 'desc'], threshold: 0.3 },
})
```

```vue
<script setup lang="ts">
import { useFocusTrap } from '@vueuse/integrations/useFocusTrap'

const modalEl = useTemplateRef<HTMLElement>('modal')
const visible = defineModel<boolean>({ default: false })
const { activate, deactivate } = useFocusTrap(modalEl, { immediate: false })

watch(visible, (v) => (v ? activate() : deactivate()))
</script>

<template>
  <div v-if="visible" ref="modal" role="dialog" aria-modal="true">
    <button>确定</button>
  </div>
</template>
```
