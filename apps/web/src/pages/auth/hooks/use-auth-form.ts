import { computed, reactive, ref } from 'vue'
import type { Ref } from 'vue'
import type { FormInstance } from 'element-plus'
import { useAuthStore } from '@/stores/use-auth-store'
import type { AuthFormMode } from '@/types'
import {
  AUTH_SUBMIT_LOGIN,
  AUTH_SUBMIT_REGISTER,
  AUTH_TITLE_LOGIN,
  AUTH_TITLE_REGISTER,
} from '@/pages/auth/constant'
import type { AuthFormApi } from '@/pages/auth/types'

/**
 * 登录页表单钩子：负责模式切换、校验与提交。
 * 组件只负责模板绑定，不直接调用 store 的认证动作。
 */
export function useAuthForm(formRef: Ref<FormInstance | undefined>): AuthFormApi {
  const auth = useAuthStore()
  const mode = ref<AuthFormMode>('login')
  const form = reactive({ email: '', password: '' })

  const isRegistering = computed(() => mode.value === 'register')
  const title = computed(() => (isRegistering.value ? AUTH_TITLE_REGISTER : AUTH_TITLE_LOGIN))
  const submitText = computed(() =>
    isRegistering.value ? AUTH_SUBMIT_REGISTER : AUTH_SUBMIT_LOGIN,
  )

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

  return { form, mode, isRegistering, title, submitText, submit, toggleMode }
}
