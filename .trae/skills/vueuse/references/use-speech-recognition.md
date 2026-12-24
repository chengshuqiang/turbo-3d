---
skill: vueuse
title: useSpeechRecognition
category: Sensors 传感器 / 输入
names: [useSpeechRecognition, useSpeechSynthesis, useTextareaAutosize]
summary: 封装语音识别、文本朗读与文本域自适应高度，处理能力检测与权限失败
---

# `useSpeechRecognition` / `useSpeechSynthesis` / `useTextareaAutosize`

> VueUse（vueuse）· 分类：Sensors 传感器 / 输入
> 返回目录：[index.md](../index.md)

## 用途

`useSpeechRecognition` 调 Web Speech Recognition 把语音转文字（语音输入、语音搜索），`useSpeechSynthesis` 把文本读出来（无障碍朗读、提示播报），`useTextareaAutosize` 让 `textarea` 高度随内容自动增长（聊天输入框）。

## 何时使用 / 何时不用

- 用：需要语音输入替代键盘（移动端搜索、备注）。
- 用：需要朗读通知内容或无障碍支持。
- 用：多行输入框要随内容撑高而不出现滚动条。
- 不用：需要高准确率与多语种（尤其方言），改用云端语音服务。
- 不用：需要合成 mp3 或控制音色细节，用专门的 TTS 服务。
- 不用：只是单行输入，`<input>` 本身就会横向滚动。

## 签名与返回值

```ts
const { isSupported, isListening, result, start, stop } = useSpeechRecognition(options?)
const { isSupported: canSpeak, speak, cancel } = useSpeechSynthesis()
const { textarea, input } = useTextareaAutosize(options?)
```

| 参数 / 选项                                  | 类型                              | 说明与默认值                                        |
| -------------------------------------------- | --------------------------------- | --------------------------------------------------- |
| `options.lang`                               | `string`                          | 识别/朗读语言，默认跟随浏览器，建议显式写 `'zh-CN'` |
| `options.continuous` / `interimResults`      | `boolean`                         | 是否持续识别、是否返回中间结果                      |
| `useTextareaAutosize` 的 `element` / `input` | `MaybeElementRef` / `Ref<string>` | 目标文本域与绑定内容                                |
| `options.styleTarget`                        | `MaybeElementRef`                 | 需要联动高度的外层元素                              |

`useSpeechRecognition` 返回 `isSupported` / `isListening` / `result` / `isFinal` / `start()` / `stop()`；`useSpeechSynthesis` 返回 `speak()` / `cancel()` / `voices`；`useTextareaAutosize` 返回 `textarea` / `input`（`Ref`）。

## 使用规范

1. 三者能力差异极大，必须先判断 `isSupported` 再渲染入口，不要让用户点了才发现不可用。
2. 语音识别需要麦克风权限，且多数浏览器强制 HTTPS；失败要区分"权限拒绝"与"无可用设备"。
3. 识别结果分中间态与最终态，未判 `isFinal` 就拿去提交会重复或残缺。
4. 识别结束可能因静音自动停止，`continuous: true` 也需要在 `onEnd` 里重新 `start()` 才能持续。
5. `useSpeechSynthesis` 的可用音色依赖系统，`voices` 需监听 `voiceschanged` 才能拿到完整列表。
6. `useTextareaAutosize` 通过读写 `scrollHeight` 计算高度，样式里不能再写死 `height` 或用 `box-sizing: content-box`。
7. SSR 安全：三者都依赖浏览器 API，只在客户端使用；`textarea` 高度也是 0，不要用来算首屏布局。
8. 朗读与识别同时开启会互相干扰（麦克风收到自己的声音），需要互斥控制。

## 反例

```ts
// 错误：把中间结果当作最终文本提交
watch(result, (text) => submit(text)) // 缺少 isFinal 判断

// 错误：CSS 里给 textarea 写死 height，自动高度失效
```

## 示例

```vue
<script setup lang="ts">
import { useSpeechRecognition, useTextareaAutosize } from '@vueuse/core'
import { ref, watch } from 'vue'

// 语音输入：显式指定语言，只取最终结果
const { isSupported, isListening, result, isFinal, start, stop } = useSpeechRecognition({
  lang: 'zh-CN',
  continuous: true,
  interimResults: true,
})

const draft = ref('')
watch([result, isFinal], ([text, final]) => {
  if (final && text) draft.value = text // 只落最终结果
})

// 自适应高度输入框
const { textarea, input } = useTextareaAutosize({ input: draft })

function toggleMic() {
  isListening.value ? stop() : start()
}
</script>

<template>
  <textarea ref="textarea" v-model="input" rows="1" placeholder="说点什么…" />
  <button v-if="isSupported" @click="toggleMic">
    {{ isListening ? '停止' : '语音输入' }}
  </button>
  <p v-else>当前浏览器不支持语音输入</p>
</template>

<style scoped>
/* 不要写死 height，否则自适应失效 */
textarea {
  resize: none;
  box-sizing: border-box;
  width: 100%;
}
</style>
```
