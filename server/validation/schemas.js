import { z } from 'zod'

const webUrl = z
  .string()
  .trim()
  .max(2048)
  .refine((value) => {
    try {
      return ['http:', 'https:'].includes(new URL(value).protocol)
    } catch {
      return false
    }
  }, 'Enter a valid http or https URL.')

export const registerSchema = z.object({
  username: z
    .string()
    .trim()
    .toLowerCase()
    .min(3)
    .max(20)
    .regex(/^[a-z0-9_]+$/, 'Use letters, numbers, or underscores.'),
  displayName: z.string().trim().min(1).max(50).optional(),
  email: z.string().trim().email().max(254).toLowerCase(),
  password: z
    .string()
    .min(8)
    .max(72)
    .refine((value) => Buffer.byteLength(value, 'utf8') <= 72, 'Password is too long.'),
})

export const loginSchema = z.object({
  email: z.string().trim().email().max(254).toLowerCase(),
  password: z.string().min(1).max(72),
})

export const createPostSchema = z
  .object({
    content: z.string().trim().max(280).default(''),
    imageUrl: z.union([z.literal(''), webUrl]).optional().default(''),
  })
  .refine((value) => value.content.length > 0 || value.imageUrl.length > 0, {
    message: 'A post needs text or an image.',
  })

export const commentSchema = z.object({
  content: z.string().trim().min(1).max(280),
})

export const updateProfileSchema = z.object({
  displayName: z.string().trim().min(1).max(50),
  bio: z.string().trim().max(160).default(''),
  avatarUrl: z.union([z.literal(''), webUrl]).default(''),
  coverImageUrl: z.union([z.literal(''), webUrl]).default(''),
})
