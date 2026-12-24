---
skill: ant-design-vue
title: ConfigProvider.config()
category: 组合式 API / Hooks
names: [ConfigProvider.config()]
summary: 在入口以函数方式预设全局 prefixCls、主题与图标前缀，适用于渲染根组件之前就要生效的配置。
---

# `ConfigProvider.config()`

> 返回目录：[index.md](../index.md)

## 用途

在应用挂载前以编程方式设置全局配置，解决「渲染树之外也要生效」的场景，例如统一类名前缀或主题变量。它不返回组件，只是写入全局默认值，后续 `ConfigProvider` 未显式传值时读取这些默认值。

## 何时使用 / 何时不用

- 用：微前端子应用需要独立 `prefixCls` 且要在挂载前生效。
- 用：多个独立 Vue 应用共享同一套主题配置。
- 用：需要在静态方法（非组件环境）中读取统一主题前缀。
- 不用：普通单应用，直接在模板里用 `<a-config-provider>` 更直观且可响应式切换。
- 不用：需要动态切换主题（明暗切换），必须用组件形式才能触发更新。

## 关键 API

| 属性 / 事件 / 插槽 | 说明与取值                        | 默认值或注意事项                     |
| ------------------ | --------------------------------- | ------------------------------------ |
| `prefixCls`        | 全局类名前缀                      | 影响所有组件选择器                   |
| `theme`            | 主题 token 与算法                 | 传对象，切换需重新调用               |
| `iconPrefixCls`    | 图标类名前缀                      | 与图标包版本配合，键名以安装版本为准 |
| 调用时机           | 必须在 `createApp().mount()` 之前 | 挂载后再调用不保证生效               |
| 返回值             | 无（写入全局默认）                | 不要当作组件使用                     |

## 使用规范

1. 只在入口 `main.ts` 调用一次，业务组件内不要调用，否则覆盖顺序难以排查。
2. 必须在 `mount()` 之前调用；调用后需要重新挂载才能确保全部组件读取到新值。
3. 该函数不具响应性：需要主题动态切换时改用 `<a-config-provider>` 组件。
4. 与组件形式同时使用时，组件上显式传入的属性优先级更高，需明确单一配置来源。
5. `prefixCls` 改动后所有自定义样式与测试选择器都要同步，务必全局搜索旧前缀。
6. 可配置的键随版本变化，具体字段以安装版本的类型定义为准。

## 反例

```ts
// 错误：挂载之后再调用，此前的组件已按默认前缀渲染
const app = createApp(App)
app.mount('#app')
ConfigProvider.config({ prefixCls: 'my' })
```

## 示例

```ts
// main.ts：入口统一配置，先调用再挂载
import { createApp } from 'vue'
import { ConfigProvider } from 'ant-design-vue'
import App from './App.vue'

ConfigProvider.config({
  prefixCls: 'my',
  theme: { token: { colorPrimary: '#1677ff' } },
})

createApp(App).mount('#app')
```
