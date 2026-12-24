---
skill: vue3
title: app.component
category: 全局 API
names: [app.component]
summary: 在应用实例上全局注册组件，供所有模板免导入直接使用
---

# `app.component`

> 返回目录：[index.md](../index.md)

## 用途

把组件注册到当前应用实例，注册后任何模板都能按名字直接使用，无需逐个文件导入。
属于全局 API 中的应用实例方法，只作用于 `createApp` 创建出的那个 app。

## 何时使用 / 何时不用

- 用：图标、骨架屏、空状态这类跨页面高频基础组件。
- 用：组件库需要一次性挂载到所有业务模板。
- 不用：普通业务组件，直接 `import` 更利于摇树与依赖追踪。
- 不用：仅少数页面使用的组件，改用局部导入或 `defineAsyncComponent`。
- 不用：需要按条件替换实现，改用 `<component :is>`。

## 签名与返回值

```ts
app.component(name: string, component: Component): this
app.component(name: string): Component | undefined
```

注册返回 app 可链式调用；只传名字为查询模式，未注册返回 `undefined`。

| 参数 / 选项 | 类型        | 说明与默认值                                     |
| ----------- | ----------- | ------------------------------------------------ |
| `name`      | `string`    | 注册名，建议 PascalCase，模板中也可写 kebab-case |
| `component` | `Component` | 选项对象、`defineComponent` 结果或异步组件       |
| 返回值      | `this`      | 注册模式下返回 app                               |

## 使用规范

1. 只在入口注册，禁止在组件 `setup` 内调用，否则注册时机不可控。
2. 注册名与组件 `name` 保持一致，否则 `KeepAlive include` 与 devtools 名称错乱。
3. 全局注册会打进主包，不要批量注册几十个业务组件。
4. 同名重复注册会覆盖并告警，插件注册前先判断是否已存在。
5. SSR 必须为每个请求新建 app 再注册，不能把 app 放模块级单例。
6. 需要模板类型提示时扩展 `GlobalComponents` 接口声明标签类型。

## 反例

```ts
// 错误：在组件内做全局注册，取决于该组件是否被渲染
setup() {
  const app = getCurrentInstance()!.appContext.app;
  app.component('BaseIcon', BaseIcon);
}
```

## 示例

```ts
// main.ts：集中在入口注册，并补齐模板类型
import { createApp } from 'vue'
import App from './App.vue'
import BaseIcon from './components/BaseIcon.vue'

const app = createApp(App)
app.component('BaseIcon', BaseIcon)
app.mount('#app')

declare module 'vue' {
  export interface GlobalComponents {
    BaseIcon: typeof BaseIcon // 模板中才有类型提示
  }
}
```
