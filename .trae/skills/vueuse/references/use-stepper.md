---
skill: vueuse
title: useStepper
category: Utilities 工具
names: [useStepper]
summary: 多步骤状态机，返回当前步骤、前后步骤与跳转方法，用于分步表单与引导
---

# `useStepper`

> VueUse（vueuse）· 分类：Utilities 工具
> 返回目录：[index.md](../index.md)

## 用途

把一个有序的步骤数组变成可导航的状态：当前步骤索引、当前步骤值、下一步 / 上一步、是否首步 / 末步、跳转到指定步。用于分步表单、开通引导、审批流程展示，省掉手写 `currentIndex` 与边界判断。

## 何时使用 / 何时不用

- 用：分步表单（填写 → 确认 → 完成）需要前进、后退、跳到已完成的步骤。
- 用：新手引导需要按顺序推进并判断是否完成。
- 用：步骤内容固定且顺序稳定，只需索引驱动的场景。
- 不用：步骤本身是后端返回的流程节点，且允许乱序 / 并行，用后端状态驱动渲染更可靠。
- 不用：只需要展示进度，用 `Steps` 组件配合一个 `active` 数字即可。
- 不用：步骤间有强依赖且需要校验拦截，手写 `goTo` 并在跳转前 `await validate()` 更可控。

## 签名与返回值

```ts
const { current, index, next, prev, isFirst, isLast, goTo, goToNext, goToPrevious } = useStepper(steps, initialStep?)
```

| 成员                            | 类型                       | 说明                                      |
| ------------------------------- | -------------------------- | ----------------------------------------- |
| `steps`                         | 数组                       | 步骤定义，元素可以是字符串或对象          |
| `initialStep`                   | 索引或步骤值               | 初始位置，默认第一步                      |
| `index`                         | `Ref<number>`              | 当前索引，可直接驱动 `Steps` 的 `:active` |
| `current`                       | `ComputedRef`              | 当前步骤的值                              |
| `next` / `prev`                 | `ComputedRef`              | 相邻步骤的值，越界时为 `undefined`        |
| `isFirst` / `isLast`            | `ComputedRef<boolean>`     | 是否首步 / 末步，用于按钮禁用             |
| `goTo(target)`                  | `(target: number) => void` | 跳到指定索引                              |
| `goToNext()` / `goToPrevious()` | `() => void`               | 前进 / 后退一步                           |

不同版本对返回成员的命名可能有差异，以安装版本的类型声明为准。

## 使用规范

1. 「下一步」按钮的禁用用 `isLast`，但提交前仍要重新校验当前步表单，不能只靠末步判断。
2. 跳转到前面已完成的步骤前，要保存当前步数据；`useStepper` 只管理索引，不保存内容。
3. `goTo` 不做校验拦截，需要「未填完不许进下一步」时自己包一层：先 `await formRef.validate()`，通过后再 `goToNext()`。
4. 索引从 0 开始，与 `Steps` 组件的 `:active` 语义一致，直接绑 `index`，不要再加一。
5. 刷新页面后要恢复进度时，把 `index` 持久化到 `sessionStorage`，并在步骤数据变化后校验收敛（后端可能减少了步骤）。
6. 末步提交成功后不要停在末步，应把索引复位或直接跳转到结果页，否则用户返回时会看到「已提交但还停在表单」的错乱状态。

## 反例

```ts
// 错误：不做校验直接前进，用户可以跳过必填步骤
function handleNext() {
  goToNext()
}

// 错误：索引加一后绑到 Steps，进度条永远多亮一格
const active = computed(() => index.value + 1)
```

## 示例

```ts
import { useStepper } from '@vueuse/core'
import { ElMessage } from 'element-plus'
import { ref } from 'vue'
import type { FormInstance } from 'element-plus'

const steps = ['基本信息', '权限配置', '确认提交'] as const

const { index, current, isFirst, isLast, goTo, goToNext, goToPrevious } = useStepper(steps)
const formRef = ref<FormInstance>()

async function handleNext() {
  try {
    await formRef.value?.validate() // 先校验再前进
  } catch {
    ElMessage.warning('请先补全当前步骤')
    return
  }
  goToNext()
}

async function handleSubmit() {
  await api.submit()
  ElMessage.success('提交成功')
  goTo(0) // 提交后复位，避免停留在末步
}
```

```vue
<template>
  <el-steps :active="index" finish-status="success">
    <el-step v-for="step in steps" :key="step" :title="step" />
  </el-steps>

  <el-button :disabled="isFirst" @click="goToPrevious()">上一步</el-button>
  <el-button v-if="!isLast" type="primary" @click="handleNext()">下一步</el-button>
  <el-button v-else type="primary" @click="handleSubmit()">提交</el-button>
</template>
```
