---
skill: vue3
title: defineCustomElement
category: 全局 API
names: [defineCustomElement]
summary: 把 Vue 组件转换为原生自定义元素类，供非 Vue 页面直接使用
---

# `defineCustomElement`

> 返回目录：[index.md](../index.md)

## 用途

把 Vue 组件定义包装成符合 Web Components 规范的自定义元素类，注册后可脱离 Vue 运行时使用。
属于全局 API 的跨框架桥接能力，props 映射为 attribute/property，事件以原生 `CustomEvent` 派发。

## 何时使用 / 何时不用

- 用：向非 Vue 宿主（老系统、其他框架）输出可复用业务组件。
- 用：设计系统需同时支持 Vue 与原生调用方式。
- 不用：纯 Vue 项目内部复用，普通组件更轻且能用完整 devtools。
- 不用：需要与 Vue 应用共享 `provide/inject`，自定义元素是边界，注入无法穿透。
- 不用：必须 SSR 直出的内容，自定义元素的服务端支持有限。

## 签名与返回值

```ts
defineCustomElement(options: Component, extraOptions?: object): CustomElementConstructor
```

返回自定义元素构造函数，需交给 `customElements.define(tag, ctor)` 注册后才能使用。

| 参数 / 选项    | 类型                       | 说明与默认值                                              |
| -------------- | -------------------------- | --------------------------------------------------------- |
| `options`      | `Component`                | 组件定义，`props` 会映射为元素 attribute 与 property      |
| `extraOptions` | `object`                   | 扩展配置（如 `shadowRoot`），低版本不支持，以安装版本为准 |
| 返回类         | `CustomElementConstructor` | 需注册，标签名必须含连字符                                |

## 使用规范

1. 标签名必须含连字符且全局唯一，重复注册抛错，注册前先 `customElements.get` 判断。
2. props 建议用字符串或可序列化值，对象/数组通过 property 赋值而非 attribute 传入。
3. 组件 `emit` 的事件在外部变成 `CustomEvent`，宿主用 `addEventListener` 监听。
4. 组件内部不要依赖宿主 Vue 应用的 `provide/inject`，需要参数就走 props。
5. 样式默认随组件注入，全局样式可能穿透，需要隔离时启用 shadow DOM。
6. 对宿主暴露的 API 通过 `defineExpose` 明确，不要暴露内部实现细节。

## 反例

```ts
// 错误：标签名没有连字符，customElements.define 直接抛错
customElements.define('usercard', defineCustomElement(UserCard))
// 错误：指望自定义元素内 inject 到宿主应用的依赖
```

## 示例

```ts
import { defineCustomElement } from 'vue'
import UserCard from './UserCard.ce.vue'

const UserCardElement = defineCustomElement(UserCard)

// 先判断再注册，避免热更新或重复引入时报错
if (!customElements.get('user-card')) {
  customElements.define('user-card', UserCardElement)
}

// 宿主页面：复杂数据走 property，事件走原生监听
const el = document.createElement('user-card') as HTMLElement & { user: unknown }
el.user = { id: '1', name: '张三' }
el.addEventListener('select', (e) => console.log((e as CustomEvent).detail))
document.body.appendChild(el)
```
