import { z } from 'zod'

export const createGenerationTaskSchema = z.strictObject({
  frontAssetId: z.uuid(),
  sideAssetId: z.uuid(),
  topAssetId: z.uuid(),
})
