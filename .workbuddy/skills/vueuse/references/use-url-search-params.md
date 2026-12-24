---
skill: vueuse
title: useUrlSearchParams
category: Browser 浏览器
names: [useUrlSearchParams]
summary: 把地址栏查询参数变成响应式对象，读写自动同步 URL，用于筛选条件可分享
---

# `useUrlSearchParams`

> VueUse（vueuse）· 分类：Browser 浏览器
> 返回目录：[index.md](../index.md)

## 用途

把 URL 的查询串解析成响应式对象，修改对象会写回地址栏，浏览器前进 / 后退时对象随之更新。它解决「筛选条件、分页、Tab 刷新后丢失」的问题：状态放进 URL，链接可分享、可回退、可刷新恢复。

## 何时使用 / 何时不用

- 用：列表页的筛选条件、分页、排序需要刷新后保留。
- 用：需要把当前视图状态复制成链接发给同事。
- 用：一个页面内多个 Tab，各自状态需要被浏览器历史记录跟踪。
- 不用：项目已用 Vue Router，优先用框架的 `useRoute().query` + `router.replace`（或用 `@vueuse/router` 的 `useRouteQuery`）。
- 不用：只是临时状态，不需要分享或恢复，用 `ref` 即可。
- 不用：参数里有对象 / 数组等复杂结构，需要自己序列化后存字符串，直接放对象会变成 `[object Object]`。

## 签名与返回值

```ts
const params = useUrlSearchParams<T>(mode?, options?)
```

| 参数 / 选项                   | 类型                                     | 说明与默认值                                                                |
| ----------------------------- | ---------------------------------------- | --------------------------------------------------------------------------- |
| `mode`                        | `'history'` / `'hash'` / `'hash-params'` | 解析位置：普通查询串、`#` 后的查询串、hash 模式路由的参数，默认 `'history'` |
| `options.initialValue`        | 对象                                     | 参数缺失时的默认值，用于给筛选框兜底                                        |
| `options.removeNullishValues` | `boolean`                                | 写入时是否剔除 `null` / `undefined`，默认 `false`                           |
| `options.removeFalsyValues`   | `boolean`                                | 写入时是否剔除假值，默认 `false`                                            |
| `options.write`               | `boolean`                                | 是否把变化写回 URL，默认 `true`；只读解析时设为 `false`                     |
| `options.writeMode`           | `'replace'` / `'push'`                   | 写回方式，默认 `'replace'`（不新增历史记录）                                |

返回值是 reactive 对象，属性即查询参数。

## 使用规范

1. 所有值都是字符串：数字分页要自己 `Number(params.page)`，布尔要显式与 `'true'` 比较，不要指望自动转型。
2. 写回用 `replace` 避免污染历史记录；只有「用户主动切换视图」这类需要可回退的操作才用 `push`。
3. 参数为空时用 `removeNullishValues: true` 自动清理，否则地址栏会残留 `?keyword=` 这类空值。
4. 读取后要监听变化并触发请求，注意首次进入也会触发一次，避免与 `onMounted` 里的首屏请求重复。
5. 数组参数在 URL 里没有统一标准，需要多选时用逗号拼接（`status=paid,shipped`）再自行 `split`，不要依赖自动序列化。
6. 敏感信息（token、手机号）不要放进 URL：会进入浏览器历史、日志与 Referer。
7. 与 Vue Router 共用时选 `mode: 'history'`，并确保路由已经接管地址栏，否则两套写入会互相覆盖。

## 反例

```ts
// 错误：把数字直接当数字用，URL 里永远是字符串
const total = params.page * 10 // '2' * 10 = 20，但比较与累加会出错

// 错误：空值不清理，地址栏长期残留 ?keyword=
params.keyword = ''
```

## 示例

```ts
import { useUrlSearchParams } from '@vueuse/core'
import { watch } from 'vue'

const params = useUrlSearchParams<{ keyword?: string; status?: string; page?: string }>('history', {
  initialValue: { page: '1' },
  removeNullishValues: true,
})

// 统一从 URL 读请求参数，字符串显式转型
function buildQuery() {
  return {
    keyword: params.keyword ?? '',
    status: params.status ?? '',
    page: Number(params.page ?? '1'),
  }
}

// URL 变化即重查（浏览器前进/后退也会触发）
watch(
  () => [params.keyword, params.status, params.page],
  () => fetchList(buildQuery()),
)
```
