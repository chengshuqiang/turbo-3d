import { z } from 'zod'
import {
  AUTH_EMAIL_MAX_LENGTH,
  AUTH_PASSWORD_MAX_BYTES,
  AUTH_PASSWORD_MIN_LENGTH,
} from '@3d-studio/shared'

export const authCredentialsSchema = z.strictObject({
  email: z
    .string({ message: '邮箱必须是字符串' })
    .trim()
    .min(1, '邮箱不能为空')
    .max(AUTH_EMAIL_MAX_LENGTH, `邮箱长度不能超过 ${AUTH_EMAIL_MAX_LENGTH} 个字符`)
    .email('请输入有效邮箱')
    .toLowerCase(),
  password: z
    .string({ message: '密码必须是字符串' })
    .min(AUTH_PASSWORD_MIN_LENGTH, `密码至少需要 ${AUTH_PASSWORD_MIN_LENGTH} 个字符`)
    .max(AUTH_PASSWORD_MAX_BYTES, `密码不能超过 ${AUTH_PASSWORD_MAX_BYTES} 个字符`)
    .refine((value) => Buffer.byteLength(value, 'utf8') <= AUTH_PASSWORD_MAX_BYTES, {
      message: `密码 UTF-8 字节长度不能超过 ${AUTH_PASSWORD_MAX_BYTES}`,
    }),
})

export type AuthCredentialsDto = z.infer<typeof authCredentialsSchema>
