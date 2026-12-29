import { z } from 'zod';
import { REMOTE_SOURCES } from '../constants';
import { settingsSchema } from './settings';

export const remoteJob = z.object({
  source: z.enum(REMOTE_SOURCES),
  title: z.string().trim().min(1).max(200),
  company: z.string().trim().min(1).max(120),
  link: z.string().max(2048).url(),
  published: z.number().int().positive(),
  expires: z.number().int().positive().nullable(),
}).strict().refine(({ link, source }) => {
  const host = source === 'Himalayas' ? 'https://himalayas.app/' : 'https://weworkremotely.com/';
  return link.startsWith(host);
});

export const remoteReport = z.object({
  terms: settingsSchema.shape.jobKeywords.unwrap(),
  checked: z.number().int().positive(),
  incomplete: z.array(z.enum(REMOTE_SOURCES)).max(2),
  jobs: z.array(remoteJob).max(20),
}).strict();

export type RemoteReport = z.infer<typeof remoteReport>;
export type RemoteJob = z.infer<typeof remoteJob>;
