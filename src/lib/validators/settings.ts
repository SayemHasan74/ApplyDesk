import { z } from 'zod';

import { MAX_JOB_KEYWORDS, MAX_KEYWORD_LENGTH } from '../constants';

const jobKeywords = z.array(z.string().trim().min(1).max(MAX_KEYWORD_LENGTH).regex(/^[^"\r\n]+$/)
  .transform((text) => text.replace(/\s+/g, ' '))).max(MAX_JOB_KEYWORDS)
  .refine((terms) => new Set(terms.map((term) => term.toLowerCase())).size === terms.length, 'Duplicate keyword');

export const settingsSchema = z.object({ jobKeywords: jobKeywords.optional(), groundingEnabled: z.boolean(), aiDailyLimit: z.number().int().min(1).max(100) }).strict();
export const settingsPatchSchema = settingsSchema.partial();
export type Settings = z.infer<typeof settingsSchema>;
export type SettingsPatch = z.infer<typeof settingsPatchSchema>;
