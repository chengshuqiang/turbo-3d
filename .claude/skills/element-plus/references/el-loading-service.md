---
skill: element-plus
title: ElLoading.service
category: 指令与服务式 API
names: [ElLoading.service]
summary: 服务式全屏或局部遮罩，返回实例必须在 finally 中 close，异常路径漏关即永久遮罩
---

# `ElLoading.service`

> Element Plus（element-plus）· 分类：指令与服务式 API · [返回目录](../index.md)

## 用途

以函数调用方式打开加载遮罩，不需要在模板里写指令，适合「在任意 JS 逻辑中临时锁住界面」：路由切换、批量提交、全局初始化。返回一个实例，通过 `close()` 控制关闭。

## 何时使用 / 何时不用

- 用：跨组件、跨函数的统一遮罩（如全局提交、批量导出）。
- 用：全屏遮罩（`fullscreen: true`），此时忽略 `target`。
- 用：需要精确控制开启与关闭时机，而不想引入响应式变量。
- 不用：单个区域的数据加载，用 `v-loading` 更直观、自动跟随组件生命周期。
- 不用：按钮提交，直接用 `Button` 的 `:loading`。

## 关键 API

| 属性 / 事件 / 插槽           | 说明与取值             | 默认值或注意事项                           |
| ---------------------------- | ---------------------- | ------------------------------------------ |
| `ElLoading.service(options)` | 打开遮罩，返回实例     | 必须保存返回值才能关闭                     |
| `target`                     | 遮罩覆盖的选择器或元素 | 默认 `body`；`fullscreen` 为 `true` 时无效 |
| `fullscreen`                 | 全屏遮罩               | 默认 `false`                               |
| `text`                       | 遮罩文案               | 写清具体动作，如「正在导出」               |
| `background`                 | 遮罩背景色             | 暗色主题需显式调整                         |
| `lock`                       | 锁定滚动               | 默认 `false`，全屏场景建议开启             |
| `instance.close()`           | 关闭遮罩               | 必须在 `finally` 中调用                    |
| `customClass`                | 自定义类名             | 用于单点覆写样式                           |

## 使用规范

1. 必须用 `try/finally` 包裹业务逻辑，在 `finally` 里 `close()`；异常路径漏关就是永久遮罩，只能刷新页面。
2. 只在需要跨组件统一遮罩时使用，能对应到具体容器就优先用 `v-loading`。
3. 禁止在多个地方用不同实例重复打开全屏遮罩，关闭时容易漏关其中一个。
4. `text` 要写具体动作，长时间任务还应提供进度或取消入口，避免无限转圈。
5. `lock: true` 会锁住页面滚动，短任务慎用，长任务要保证有明确的结束路径。
6. 路由切换 / 组件卸载前主动 `close()`，否则遮罩会残留在新页面上。

## 反例

```vue
<!-- 错误：没有 finally，请求失败后遮罩永久停留，只能刷新页面 -->
<script setup lang="ts">
async function exportAll() {
  const loading = ElLoading.service({ fullscreen: true, text: '导出中' })
  await api.export() // 抛错则下一行不执行
  loading.close()
}
</script>
```

## 示例

```vue
<script setup lang="ts">
import { ElLoading, ElMessage } from 'element-plus'

async function exportAll() {
  const loading = ElLoading.service({
    fullscreen: true,
    text: '正在生成导出文件，请稍候',
    background: 'rgba(0, 0, 0, 0.45)',
  })
  try {
    await api.export() // 真实请求
    ElMessage.success('导出已开始')
  } catch {
    ElMessage.error('导出失败，请重试')
  } finally {
    loading.close() // 任何路径都必须关闭
  }
}
</script>

<template>
  <el-button type="primary" @click="exportAll">批量导出</el-button>
</template>
```
