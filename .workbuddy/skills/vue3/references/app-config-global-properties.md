---
skill: vue3
title: app.config.globalProperties
category: 全局 API
names: [app.config.globalProperties]
summary: 挂载全局可访问的实例属性，仅用于模板中直接调用的工具方法
---

# `app.config.globalProperties`

> 返回目录：[index.md](../index.md)

## 用途

在应用实例上挂载一组所有组件都能访问的属性或方法，模板中可直接书写，无需层层传递。
属于全局 API 中的应用级配置，是 Vue 2 `Vue.prototype.$xxx` 的替代写法。

## 何时使用 / 何时不用

- 用：模板中需要调用轻量格式化工具，如 `$formatDate(row.time)`。
- 用：迁移 Vue 2 项目时保留 `$http`、`$t` 这类既有约定。
- 不用：跨层级共享状态或服务，改用 `provide/inject` 或 Pinia。
- 不用：`<script setup>` 内部逻辑，直接 `import` 更利于摇树与类型推导。
- 不用：需要响应式变化的数据，普通值不会触发更新。

## 签名与返回值

```ts
app.config.globalProperties.$name = value
```

可读写的普通对象，无返回值；挂上的键会出现在每个组件实例的 `this` 与模板作用域上。

| 参数 / 选项 | 类型     | 说明与默认值                               |
| ----------- | -------- | ------------------------------------------ |
| 键名        | `string` | 建议加 `$` 前缀，避免与组件自身属性重名    |
| 值          | `any`    | 函数或常量；传 `reactive` 对象才保留响应性 |
| 默认值      | `{}`     | 未挂载时不注入任何属性                     |

## 使用规范

1. 在 `app.mount()` 之前赋值，挂载后新增属性不会出现在已创建实例上。
2. 只挂无状态工具函数，不要挂 axios、图表实例等有状态对象。
3. TypeScript 必须扩展 `ComponentCustomProperties`，否则 `this.$xxx` 报错。
4. 插件对外声明时同时扩展 `ComponentCustomOptions`，让安装配置项也有类型。
5. 命名统一 `$` 前缀并登记，避免多人重复挂载造成覆盖。
6. 在 `<script setup>` 中读取需 `getCurrentInstance()`，属反模式，应改为显式导入。

## 反例

```ts
// 错误：挂有状态实例且无类型声明，所有组件共享同一份状态
app.config.globalProperties.$echarts = echarts

// 错误：在 setup 里绕路取全局属性
const { proxy } = getCurrentInstance()!
proxy.$formatDate(new Date()) // 应直接 import { formatDate }
```

## 示例

```ts
import { createApp } from 'vue'
import App from './App.vue'
import { formatDate } from './utils/date'

const app = createApp(App)
app.config.globalProperties.$formatDate = formatDate

// 补齐类型声明，模板与 this 上才有提示
declare module 'vue' {
  export interface ComponentCustomProperties {
    $formatDate: typeof formatDate
  }
}

app.mount('#app')
```
