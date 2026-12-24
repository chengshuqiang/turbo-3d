---
skill: ant-design-vue
title: Result
category: 反馈 Feedback
names: [Result]
summary: 整页结果态用 status 配 title 与 extra 操作区，失败页必须给出重试或返回入口，不要只写一句错误。
---

# `Result`

> 返回目录：[index.md](../index.md)

## 用途

在页面级展示一个流程的最终结果（提交成功、审核失败、无权限、404），解决用户「接下来该做什么」的引导问题。视觉上是居中的图标加标题、描述与操作按钮。

## 何时使用 / 何时不用

- 用：表单提交或支付完成后的结果页。
- 用：无权限、404、500 等异常页。
- 用：流程中断需要说明原因与补救措施。
- 不用：局部区域的结果提示，改用 `Alert` 或 `message`。
- 不用：列表无数据，改用 `Empty`。

## 关键 API

| 属性 / 事件 / 插槽 | 说明与取值                                                       | 默认值或注意事项       |
| ------------------ | ---------------------------------------------------------------- | ---------------------- |
| `status`           | `success` / `error` / `info` / `warning` / `404` / `403` / `500` | 与真实结果一致         |
| `title`            | 主标题                                                           | 一句话说明结果         |
| `subTitle`         | 副标题，补充原因                                                 | 不要塞长段日志         |
| `#extra`           | 操作区                                                           | 放重试、返回、查看详情 |
| `#icon`            | 自定义图标                                                       | 品牌化场景使用         |
| `#default`         | 附加内容                                                         | 可放错误码或订单信息   |

## 使用规范

1. 按需引入 `import { Result } from 'ant-design-vue'`，或入口全量注册，二选一。
2. `status` 必须与真实结果一致，失败页不要用 `info` 弱化严重性。
3. `#extra` 至少给一个可执行操作（重试/返回列表），否则用户只能刷新页面。
4. 错误详情放折叠区或 `#default` 中，不要把所有堆栈写进 `subTitle`。
5. 结果页要能通过 URL 直接访问（如 404 路由），不要依赖前置状态。
6. 提交成功页可提供「查看详情」与「继续新建」两条路径，覆盖主要后续动作。
7. 移动端图标与文字注意间距，避免小屏文字换行过多。

## 反例

```vue
<!-- 错误：失败页没有操作入口，且把技术错误直接作为标题 -->
<a-result status="info" title="Error: Request failed with status code 500" />
```

## 示例

```vue
<script setup lang="ts">
import { Result } from 'ant-design-vue'
import { useRouter } from 'vue-router'

const router = useRouter()
// 失败结果页：说明原因并提供重试与返回到出口
const retry = () => router.go(0)
</script>

<template>
  <a-result status="error" title="提交失败" sub-title="网络异常，请检查后重新提交">
    <template #extra>
      <a-button type="primary" @click="retry">重新提交</a-button>
      <a-button @click="router.push('/list')">返回列表</a-button>
    </template>
  </a-result>
</template>
```
