<script setup lang="ts">
import { ref } from 'vue'
import type { FormInstance } from 'element-plus'
import { Lock, User } from '@element-plus/icons-vue'
import { APP_SUBTITLE, APP_TITLE } from '@/constant'
import { useAuthStore } from '@/stores/use-auth-store'
import { AUTH_EMAIL_MAX_LENGTH } from '@3d-studio/shared'
import {
  AUTH_FORM_RULES,
  AUTH_PASSWORD_MAX_LENGTH,
  AUTH_PLACEHOLDER_EMAIL,
  AUTH_PLACEHOLDER_PASSWORD,
} from '@/pages/auth/constant'
import { useAuthForm } from '@/pages/auth/hooks/use-auth-form'

const auth = useAuthStore()
const formRef = ref<FormInstance>()
const { form, isRegistering, title, submitText, submit, toggleMode } = useAuthForm(formRef)
</script>

<template>
  <main class="auth-page">
    <section class="auth-card" aria-labelledby="auth-title">
      <div class="auth-card__brand">
        <span class="auth-card__logo" aria-hidden="true">3D</span>
        <div>
          <p class="auth-card__brand-name">{{ APP_TITLE }}</p>
          <p class="auth-card__subtitle">{{ APP_SUBTITLE }}</p>
        </div>
      </div>

      <div class="auth-card__heading">
        <h1 id="auth-title">{{ title }}</h1>
        <p>登录后即可创建并管理你的建模项目。</p>
      </div>

      <el-alert
        v-if="auth.errorMessage"
        :title="auth.errorMessage"
        type="error"
        :closable="false"
        show-icon
        class="auth-card__alert"
      />

      <el-button
        v-if="auth.status === 'error'"
        class="auth-card__retry"
        plain
        @click="auth.restoreSession"
      >
        重试连接
      </el-button>

      <el-form
        ref="formRef"
        :model="form"
        :rules="AUTH_FORM_RULES"
        label-position="top"
        @submit.prevent="submit"
      >
        <el-form-item label="邮箱" prop="email">
          <el-input
            v-model="form.email"
            :prefix-icon="User"
            type="email"
            autocomplete="email"
            :placeholder="AUTH_PLACEHOLDER_EMAIL"
            :maxlength="AUTH_EMAIL_MAX_LENGTH"
            :disabled="auth.isSubmitting"
          />
        </el-form-item>
        <el-form-item label="密码" prop="password">
          <el-input
            v-model="form.password"
            :prefix-icon="Lock"
            type="password"
            :autocomplete="isRegistering ? 'new-password' : 'current-password'"
            :placeholder="AUTH_PLACEHOLDER_PASSWORD"
            :maxlength="AUTH_PASSWORD_MAX_LENGTH"
            show-password
            :disabled="auth.isSubmitting"
            @keyup.enter="submit"
          />
        </el-form-item>
        <el-button
          class="auth-card__submit"
          type="primary"
          native-type="submit"
          :loading="auth.isSubmitting"
        >
          {{ submitText }}
        </el-button>
      </el-form>

      <p class="auth-card__toggle">
        {{ isRegistering ? '已有账户？' : '还没有账户？' }}
        <el-button text type="primary" :disabled="auth.isSubmitting" @click="toggleMode">
          {{ isRegistering ? '返回登录' : '立即注册' }}
        </el-button>
      </p>
      <p class="auth-card__privacy">账户与项目数据仅保存在此应用配置的本机 JSON 文件中。</p>
    </section>
  </main>
</template>

<style scoped>
.auth-page {
  display: grid;
  min-height: 100%;
  place-items: center;
  padding: var(--app-space-32) var(--app-space-lg);
  background: var(--app-bg);
}

.auth-card {
  width: min(100%, 420px);
  padding: var(--app-space-34);
  border: var(--app-hairline) solid var(--border-color);
  border-radius: var(--app-panel-radius);
  background: var(--bg-color-container);
  box-shadow: var(--app-panel-shadow);
}

.auth-card__brand {
  display: flex;
  align-items: center;
  gap: var(--app-space-md);
}

.auth-card__logo {
  display: grid;
  width: 42px;
  height: 42px;
  place-items: center;
  border-radius: var(--app-panel-radius);
  background: var(--primary-color);
  color: var(--app-on-primary);
  font-size: var(--app-font-lg);
  font-weight: 700;
}

.auth-card__brand-name {
  color: var(--text-color);
  font-size: var(--app-font-lg);
  font-weight: 650;
}

.auth-card__subtitle,
.auth-card__heading p,
.auth-card__privacy {
  color: var(--text-color-secondary);
  font-size: var(--app-font-sm);
}

.auth-card__heading {
  margin: var(--app-space-30) 0 var(--app-space-22);
}

.auth-card__heading h1 {
  margin: 0 0 var(--app-space-xs);
  color: var(--text-color);
  font-size: var(--app-font-title);
  letter-spacing: -0.02em;
}

.auth-card__alert,
.auth-card__retry {
  margin-bottom: var(--app-space-lg);
}

.auth-card__submit {
  width: 100%;
  margin-top: var(--app-space-xs);
}

.auth-card__toggle {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--app-space-2xs);
  margin: var(--app-space-18) 0;
  color: var(--text-color-secondary);
}

.auth-card__privacy {
  padding-top: var(--app-space-lg);
  border-top: var(--app-hairline) solid var(--border-color);
  text-align: center;
  line-height: 1.6;
}

@media (max-width: 480px) {
  .auth-card {
    padding: var(--app-space-xl) var(--app-space-20);
  }
}
</style>
