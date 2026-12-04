<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import type { FormInstance, FormRules } from 'element-plus'
import { Lock, User } from '@element-plus/icons-vue'
import { APP_SUBTITLE, APP_TITLE } from '@/constant'
import { useAuthStore } from '@/stores/use-auth-store'

const auth = useAuthStore()
const formRef = ref<FormInstance>()
const mode = ref<'login' | 'register'>('login')
const form = reactive({ email: '', password: '' })
const isRegistering = computed(() => mode.value === 'register')
const title = computed(() => (isRegistering.value ? '创建本地账户' : '登录到 3D Studio'))
const submitText = computed(() => (isRegistering.value ? '创建账户' : '登录'))

const rules: FormRules = {
  email: [
    { required: true, message: '请输入邮箱', trigger: 'blur' },
    { type: 'email', message: '请输入有效邮箱', trigger: 'blur' },
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 12, message: '密码至少需要 12 个字符', trigger: 'blur' },
    { max: 72, message: '密码不能超过 72 个字符', trigger: 'blur' },
  ],
}

async function submit(): Promise<void> {
  if (!formRef.value) {
    return
  }
  try {
    await formRef.value.validate()
  } catch {
    return
  }

  const credentials = { email: form.email.trim(), password: form.password }
  if (isRegistering.value) {
    await auth.signUp(credentials)
  } else {
    await auth.signIn(credentials)
  }
}

function toggleMode(): void {
  mode.value = isRegistering.value ? 'login' : 'register'
  auth.errorMessage = ''
}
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
        :rules="rules"
        label-position="top"
        @submit.prevent="submit"
      >
        <el-form-item label="邮箱" prop="email">
          <el-input
            v-model="form.email"
            :prefix-icon="User"
            type="email"
            autocomplete="email"
            placeholder="name@example.com"
            maxlength="254"
            :disabled="auth.isSubmitting"
          />
        </el-form-item>
        <el-form-item label="密码" prop="password">
          <el-input
            v-model="form.password"
            :prefix-icon="Lock"
            type="password"
            :autocomplete="isRegistering ? 'new-password' : 'current-password'"
            placeholder="至少 12 个字符"
            maxlength="72"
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
      <p class="auth-card__privacy">账户与项目数据仅保存在此应用配置的本地数据库中。</p>
    </section>
  </main>
</template>

<style scoped>
.auth-page {
  display: grid;
  min-height: 100%;
  place-items: center;
  padding: 28px 16px;
  background:
    radial-gradient(
      circle at 15% 15%,
      color-mix(in srgb, var(--primary-color) 8%, transparent),
      transparent 34%
    ),
    var(--bg-color);
}

.auth-card {
  width: min(100%, 420px);
  padding: 32px;
  border: 1px solid var(--border-color);
  border-radius: 14px;
  background: var(--bg-color-container);
  box-shadow: 0 18px 48px rgb(22 42 35 / 8%);
}

.auth-card__brand {
  display: flex;
  align-items: center;
  gap: 12px;
}

.auth-card__logo {
  display: grid;
  width: 42px;
  height: 42px;
  place-items: center;
  border-radius: 12px;
  background: var(--primary-color);
  color: #fff;
  font-size: 15px;
  font-weight: 700;
}

.auth-card__brand-name {
  color: var(--text-color);
  font-size: 15px;
  font-weight: 650;
}

.auth-card__subtitle,
.auth-card__heading p,
.auth-card__privacy {
  color: var(--text-color-secondary);
  font-size: 12px;
}

.auth-card__heading {
  margin: 30px 0 22px;
}

.auth-card__heading h1 {
  margin: 0 0 8px;
  color: var(--text-color);
  font-size: 22px;
}

.auth-card__alert,
.auth-card__retry {
  margin-bottom: 16px;
}

.auth-card__submit {
  width: 100%;
  margin-top: 8px;
}

.auth-card__toggle {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  margin: 18px 0;
  color: var(--text-color-secondary);
}

.auth-card__privacy {
  padding-top: 16px;
  border-top: 1px solid var(--border-color);
  text-align: center;
  line-height: 1.6;
}

@media (max-width: 480px) {
  .auth-card {
    padding: 24px 20px;
  }
}
</style>
