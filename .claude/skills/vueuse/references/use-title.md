---
skill: vueuse
title: useTitle
category: Browser 浏览器
names: [useTitle, useFavicon]
summary: 响应式设置文档标题与站点图标，用于路由级标题和动态角标提示
---

# `useTitle` / `useFavicon`

> VueUse（vueuse）· 分类：Browser 浏览器
> 返回目录：[index.md](../index.md)

## 用途

`useTitle` 把 `document.title` 变成可写 ref，`useFavicon` 设置 `<link rel="icon">`。用于按路由切换页面标题、按未读数显示 `(3) 消息` 前缀、按状态切换图标（在线/离线、有未读/无未读）。

## 何时使用 / 何时不用

- 用：SPA 路由切换需要同步更新 `title`。
- 用：需要未读数、在线状态体现在标题或图标上。
- 用：多标签页应用需要区分标题。
- 不用：需要完整的 SEO 元信息管理，用 `@unhead/vue` / `vue-meta` 统一处理。
- 不用：需要动态生成 PNG 角标图标，需自己用 Canvas 生成再把 dataURL 传给 `useFavicon`。
- 不用：只需要一次性设置标题，路由的 `meta.title` 由路由守卫统一写入即可。

## 签名与返回值

```ts
const title = useTitle(initialValue?, options?)
const favicon = useFavicon(newIcon?, options?)
```

| 参数 / 选项       | 类型                                    | 说明与默认值                                     |
| ----------------- | --------------------------------------- | ------------------------------------------------ |
| `initialValue`    | `MaybeRef<string \| null \| undefined>` | 初始标题，`null` 表示不立即修改                  |
| `options.observe` | `boolean`                               | 是否监听 DOM 上 `title` 的外部变化，默认 `false` |
| `newIcon`         | `MaybeRef<string \| null>`              | 图标 URL 或 dataURL，`null` 表示不修改           |
| `options.baseUrl` | `string`                                | 相对图标的基准地址                               |
| `options.rel`     | `string`                                | link 的 `rel`，默认 `'icon'`                     |

`useTitle` 返回可写 `Ref<string>`；`useFavicon` 返回 `Ref<string | null>`。写入即同步到 DOM，卸载时不会自动还原。

## 使用规范

1. 不传 `initialValue`（或传 `null`）时不会覆盖现有标题，避免组件加载瞬间把标题清空。
2. 卸载时标题不会自动恢复：页面级标题应在路由守卫或根组件统一管理，而不是每个子组件各自设置。
3. 多个组件同时设置标题会互相覆盖，只保留最后一个写入者，需要合并信息时用共享状态统一计算。
4. `observe: true` 适合需要感知外部脚本改标题的场景，但会引入额外监听，默认关闭即可。
5. SSR 安全：服务端没有 `document`，标题需由服务端模板或框架 head 管理输出，客户端再订阅会闪一下。
6. `useFavicon` 换图标浏览器会重新请求，频繁切换（如动画角标）应节流或用 CSS 动画方案。
7. 图标 URL 变更后要配合 `link.remove()` 或直接改 `href`，本 composable 已处理复用同一 link 元素。
8. 未读数变化频繁时，标题更新也会触发标签栏重绘，按秒级节流即可，不必逐条更新。

## 反例

```ts
// 错误：多个子组件各自设置标题，最后渲染的覆盖全部
useTitle('订单详情')
// 另一个 tab 组件里 useTitle('客户信息');

// 错误：卸载后不还原，离开页面标题仍是旧值
useTitle('临时页面')
```

## 示例

```ts
// 根组件统一管理标题，避免多处覆盖
import { useFavicon, useTitle } from '@vueuse/core'

const unread = useUnreadCount() // 假设来自 store
const baseTitle = '工作台'

// 未读数变化时自动更新，离开时还原
useTitle(computed(() => (unread.value > 0 ? `(${unread.value}) ${baseTitle}` : baseTitle)))

// 有未读时切换图标（静态资源即可，避免高频生成）
const normalIcon = '/favicon.svg'
const unreadIcon = '/favicon-unread.svg'
useFavicon(computed(() => (unread.value > 0 ? unreadIcon : normalIcon)))
```

```ts
// 路由守卫里写静态标题，比在每个页面组件里调用更可靠
router.afterEach((to) => {
  useTitle((to.meta.title as string) ?? '工作台')
})
```
