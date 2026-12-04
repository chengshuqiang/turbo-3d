import { z } from 'zod'

const PASSWORD_MAX_BYTES = 72

export const authCredentialsSchema = z.strictObject({
  email: z
    .string({ message: '邮箱必须是字符串' })
    .trim()
    .min(1, '邮箱不能为空')
    .max(254, '邮箱长度不能超过 254 个字符')
    .email('请输入有效邮箱')
    .toLowerCase(),
  password: z
    .string({ message: '密码必须是字符串' })
    .min(12, '密码至少需要 12 个字符')
    .max(PASSWORD_MAX_BYTES, '密码不能超过 72 个字符')
    .refine((value) => Buffer.byteLength(value, 'utf8') <= PASSWORD_MAX_BYTES, {
      message: '密码 UTF-8 字节长度不能超过 72',
    }),
})

export type AuthCredentialsDto = z.infer<typeof authCredentialsSchema>
